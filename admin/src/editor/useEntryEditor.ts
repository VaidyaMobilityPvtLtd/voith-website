import { notifications } from "@mantine/notifications";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError, errorMessage } from "../api/client";
import { entryApi, keys, useInvalidateEntries } from "../api/hooks";
import type { EntryDetail, Json } from "../api/types";
import { issuesToErrors, sameContent, setIn, type ErrorMap } from "../lib/data";

export type Conflict = { updatedBy: string | null; updatedAt: string; version: number };
type Backup = { data: Json; savedAt: string; version: number };

const backupKey = (id: string) => `voith-admin:unsaved:${id}`;

function readBackup(id: string): Backup | null {
  try {
    const raw = localStorage.getItem(backupKey(id));
    return raw ? (JSON.parse(raw) as Backup) : null;
  } catch {
    return null;
  }
}

/**
 * Editing state for one entry: the working copy, dirty tracking against the
 * last saved draft, save / publish / discard / restore, version conflicts,
 * field errors from the server, and a local backup of unsaved work.
 */
export function useEntryEditor(initial: EntryDetail) {
  const qc = useQueryClient();
  const invalidate = useInvalidateEntries();
  const [entry, setEntry] = useState(initial);
  const [data, setData] = useState<Json>(initial.draft ?? {});
  const [baseline, setBaseline] = useState<Json>(initial.draft ?? {});
  const [errors, setErrors] = useState<ErrorMap>({});
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [backup, setBackup] = useState<Backup | null>(() => {
    const b = readBackup(initial.id);
    return b && !sameContent(b.data, initial.draft) ? b : null;
  });
  const versionRef = useRef(initial.version);
  const dataRef = useRef(data);
  dataRef.current = data;

  // A different entry was opened in the same editor instance.
  useEffect(() => {
    if (initial.id === entry.id) return;
    setEntry(initial);
    setData(initial.draft ?? {});
    setBaseline(initial.draft ?? {});
    setErrors({});
    versionRef.current = initial.version;
    const b = readBackup(initial.id);
    setBackup(b && !sameContent(b.data, initial.draft) ? b : null);
  }, [initial, entry.id]);

  const dirty = useMemo(() => !sameContent(data, baseline), [data, baseline]);

  // Keep a copy of unsaved work in this browser, in case the tab closes.
  useEffect(() => {
    const id = entry.id;
    if (!dirty) {
      // Keep a backup that's still waiting for "Restore" or "Dismiss".
      if (!backup) localStorage.removeItem(backupKey(id));
      return;
    }
    const t = setTimeout(() => {
      try {
        localStorage.setItem(
          backupKey(id),
          JSON.stringify({ data, savedAt: new Date().toISOString(), version: versionRef.current }),
        );
      } catch {
        /* storage full or blocked: nothing to do */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [data, dirty, entry.id, backup]);

  const setAt = useCallback((path: string, value: unknown) => {
    setData((d) => setIn(d, path, value));
    setErrors((e) => {
      if (!(path in e)) return e;
      const next = { ...e };
      delete next[path];
      return next;
    });
  }, []);

  const applySaved = useCallback(
    (detail: EntryDetail, opts: { replaceData?: boolean } = {}) => {
      setEntry(detail);
      setBaseline(detail.draft);
      versionRef.current = detail.version;
      if (opts.replaceData) setData(detail.draft);
      qc.setQueryData(keys.singleton(detail.type), detail);
      invalidate(detail);
    },
    [qc, invalidate],
  );

  function handleError(err: unknown, action: string) {
    if (err instanceof ApiError) {
      if (err.status === 409 && err.code === "version_conflict") {
        setConflict({
          updatedBy: (err.body.updatedBy as string | null) ?? null,
          updatedAt: String(err.body.updatedAt ?? ""),
          version: Number(err.body.version),
        });
        return;
      }
      if (err.status === 401) return; // the sign-in window takes over
      const issues = err.issues;
      if (issues.length > 0) {
        setErrors(issuesToErrors(issues));
        notifications.show({
          color: "red",
          title: action === "publish" ? "A few fields need attention before publishing" : "Some fields need attention",
          message: `${issues.length} ${issues.length === 1 ? "field is" : "fields are"} marked in red.`,
        });
        return;
      }
      if (typeof err.body.field === "string") {
        setErrors((e) => ({ ...e, [err.body.field as string]: err.message }));
      }
    }
    notifications.show({ color: "red", title: `Couldn't ${action}`, message: errorMessage(err) });
  }

  /** Save the working copy as the draft. Returns the saved entry, or null. */
  const save = useCallback(
    async (opts: { version?: number; quiet?: boolean } = {}): Promise<EntryDetail | null> => {
      setSaving(true);
      try {
        const sent = dataRef.current;
        const { entry: saved } = await entryApi.save(entry.id, sent, opts.version ?? versionRef.current);
        applySaved(saved);
        setErrors({});
        setConflict(null);
        if (!opts.quiet) notifications.show({ color: "green", message: "Draft saved" });
        return saved;
      } catch (err) {
        handleError(err, "save");
        return null;
      } finally {
        setSaving(false);
      }
    },
    [entry.id, applySaved],
  );

  async function publish() {
    setPublishing(true);
    try {
      let version = versionRef.current;
      if (dirty) {
        const saved = await save({ quiet: true });
        if (!saved) return;
        version = saved.version;
      }
      // Publish exactly the version on screen; the server refuses if someone saved since.
      const { entry: published } = await entryApi.publish(entry.id, version);
      applySaved(published);
      setErrors({});
      notifications.show({
        color: "green",
        title: "Published",
        message: "The website shows the new version within a few seconds.",
      });
    } catch (err) {
      handleError(err, "publish");
    } finally {
      setPublishing(false);
    }
  }

  async function discard() {
    try {
      const { entry: reverted } = await entryApi.discard(entry.id, versionRef.current);
      applySaved(reverted, { replaceData: true });
      setErrors({});
      notifications.show({ message: "Changes discarded. Back to the published version." });
    } catch (err) {
      handleError(err, "discard the changes");
    }
  }

  /** Throw away unsaved edits (no request). */
  function revertLocal() {
    setData(baseline);
    setErrors({});
  }

  async function restoreRevision(revId: string) {
    try {
      const { entry: restored } = await entryApi.restore(entry.id, revId, versionRef.current);
      applySaved(restored, { replaceData: true });
      setErrors({});
      notifications.show({ color: "green", message: "Version restored as a draft. Publish it to put it live." });
    } catch (err) {
      handleError(err, "restore this version");
    }
  }

  async function resolveConflict(choice: "overwrite" | "reload") {
    const c = conflict;
    setConflict(null);
    if (!c) return;
    if (choice === "overwrite") {
      await save({ version: c.version });
      return;
    }
    try {
      const fresh = await qc.fetchQuery({
        queryKey: keys.entry(entry.id),
        queryFn: () => api<{ entry: EntryDetail; children: Record<string, number> }>(`/api/admin/entries/${entry.id}`),
        staleTime: 0,
      });
      applySaved(fresh.entry, { replaceData: true });
      notifications.show({ message: "Loaded the latest version." });
    } catch (err) {
      handleError(err, "load the latest version");
    }
  }

  function restoreBackup() {
    if (backup) {
      setData(backup.data);
      // Save against the version the backup was made from, so changes others saved
      // since then raise a conflict instead of being silently overwritten.
      versionRef.current = backup.version;
    }
    setBackup(null);
  }
  function dismissBackup() {
    localStorage.removeItem(backupKey(entry.id));
    setBackup(null);
  }

  return {
    entry,
    data,
    setAt,
    errors,
    dirty,
    saving,
    publishing,
    save,
    publish,
    discard,
    revertLocal,
    restoreRevision,
    conflict,
    resolveConflict,
    dismissConflict: () => setConflict(null),
    backup,
    restoreBackup,
    dismissBackup,
  };
}

export type EntryEditorState = ReturnType<typeof useEntryEditor>;
