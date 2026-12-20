import { Router } from "express";
import { z } from "zod";
import { contentTypes, getType } from "../content/registry.js";
import { serializeType } from "../content/validate.js";
import {
  childCounts,
  createEntry,
  deleteEntry,
  discardDraft,
  duplicateEntry,
  entryDetail,
  getEntryRow,
  getOrCreateSingleton,
  getRevision,
  listEntries,
  listRevisions,
  publishEntry,
  reorderEntries,
  restoreRevision,
  saveDraft,
} from "../services/entries.js";

const CreateBody = z.object({
  type: z.string(),
  parentId: z.string().uuid().nullish(),
  data: z.record(z.string(), z.unknown()).optional(),
});
const SaveBody = z.object({
  data: z.record(z.string(), z.unknown()),
  version: z.number().int().optional(),
});
/** The version the editor is looking at (optional, for scripts and older clients). */
const VersionBody = z.object({ version: z.number().int().optional() });
const ReorderBody = z.object({ ids: z.array(z.string().uuid()).min(1).max(500) });

export function schemasRouter() {
  const router = Router();
  router.get("/", (_req, res) => {
    res.json({ types: contentTypes.map(serializeType) });
  });
  return router;
}

export function singletonsRouter() {
  const router = Router();
  router.get("/:type", async (req, res) => {
    const row = await getOrCreateSingleton(req.params.type, req.user!.id);
    res.json({ entry: await entryDetail(row) });
  });
  return router;
}

export function entriesRouter() {
  const router = Router();

  router.get("/", async (req, res) => {
    const type = typeof req.query.type === "string" ? req.query.type : undefined;
    const parent = typeof req.query.parent === "string" ? req.query.parent : undefined;
    if (type) getType(type);
    const items = await listEntries(type, parent === undefined ? undefined : parent === "null" ? null : parent);
    res.json({ entries: items });
  });

  router.post("/", async (req, res) => {
    const body = CreateBody.parse(req.body);
    const row = await createEntry({ type: body.type, parentId: body.parentId, data: body.data, userId: req.user!.id });
    res.status(201).json({ entry: await entryDetail(row) });
  });

  router.post("/reorder", async (req, res) => {
    const { ids } = ReorderBody.parse(req.body);
    await reorderEntries(ids);
    res.json({ ok: true });
  });

  router.get("/:id", async (req, res) => {
    const row = await getEntryRow(req.params.id);
    res.json({ entry: await entryDetail(row), children: await childCounts(row.id) });
  });

  router.put("/:id", async (req, res) => {
    const body = SaveBody.parse(req.body);
    const row = await saveDraft(req.params.id, body, req.user!.id);
    res.json({ entry: await entryDetail(row) });
  });

  router.post("/:id/publish", async (req, res) => {
    const row = await publishEntry(req.params.id, req.user!.id, VersionBody.parse(req.body ?? {}).version);
    res.json({ entry: await entryDetail(row) });
  });

  router.post("/:id/discard", async (req, res) => {
    const row = await discardDraft(req.params.id, req.user!.id, VersionBody.parse(req.body ?? {}).version);
    res.json({ entry: await entryDetail(row) });
  });

  router.post("/:id/duplicate", async (req, res) => {
    const row = await duplicateEntry(req.params.id, req.user!.id);
    res.status(201).json({ entry: await entryDetail(row) });
  });

  router.delete("/:id", async (req, res) => {
    const result = await deleteEntry(req.params.id);
    res.json(result);
  });

  router.get("/:id/revisions", async (req, res) => {
    res.json({ revisions: await listRevisions(req.params.id) });
  });

  router.get("/:id/revisions/:revId", async (req, res) => {
    const rev = await getRevision(req.params.id, req.params.revId);
    res.json({ revision: { id: rev.id, createdAt: rev.createdAt, data: rev.data } });
  });

  router.post("/:id/revisions/:revId/restore", async (req, res) => {
    const row = await restoreRevision(req.params.id, req.params.revId, req.user!.id, VersionBody.parse(req.body ?? {}).version);
    res.json({ entry: await entryDetail(row) });
  });

  return router;
}
