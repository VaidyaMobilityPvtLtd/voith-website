import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type {
  ContentType,
  Dashboard,
  EntryDetail,
  EntrySummary,
  Inquiry,
  InquiryStatus,
  Json,
  Media,
  MediaKind,
  Revision,
  Role,
  Usage,
  User,
} from "./types";

export const keys = {
  me: ["me"] as const,
  schemas: ["schemas"] as const,
  dashboard: ["dashboard"] as const,
  entries: (type?: string, parent?: string | null) => ["entries", type ?? "*", parent ?? "*"] as const,
  allEntries: ["entries"] as const,
  entry: (id: string) => ["entry", id] as const,
  singleton: (type: string) => ["singleton", type] as const,
  revisions: (id: string) => ["revisions", id] as const,
  media: ["media"] as const,
  inquiries: ["inquiries"] as const,
  users: ["users"] as const,
};

/* ─────────────── auth ─────────────── */

export function useMe() {
  return useQuery({
    queryKey: keys.me,
    queryFn: async () => {
      try {
        return (await api<{ user: User }>("/api/auth/me", { skipAuthHandler: true })).user;
      } catch (err) {
        if ((err as { status?: number }).status === 401) return null;
        throw err;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export async function login(email: string, password: string) {
  return (await api<{ user: User }>("/api/auth/login", {
    method: "POST",
    body: { email, password },
    skipAuthHandler: true,
  })).user;
}

export async function logout() {
  await api("/api/auth/logout", { method: "POST", skipAuthHandler: true });
}

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name?: string; currentPassword?: string; newPassword?: string }) =>
      api<{ user: User }>("/api/auth/me", { method: "PATCH", body }),
    onSuccess: (res) => qc.setQueryData(keys.me, res.user),
  });
}

/* ─────────────── content ─────────────── */

export function useSchemas() {
  return useQuery({
    queryKey: keys.schemas,
    queryFn: async () => (await api<{ types: ContentType[] }>("/api/admin/schemas")).types,
    staleTime: Infinity,
  });
}

export function useTypeMap() {
  const { data } = useSchemas();
  return new Map((data ?? []).map((t) => [t.name, t]));
}

export function useDashboard() {
  return useQuery({
    queryKey: keys.dashboard,
    queryFn: () => api<Dashboard>("/api/admin/dashboard"),
  });
}

export function useEntries(type: string | undefined, parent?: string | null, opts: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: keys.entries(type, parent),
    enabled: opts.enabled ?? true,
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (type) qs.set("type", type);
      if (parent !== undefined) qs.set("parent", parent === null ? "null" : parent);
      return (await api<{ entries: EntrySummary[] }>(`/api/admin/entries?${qs}`)).entries;
    },
  });
}

export function useEntry(id: string | undefined) {
  return useQuery({
    queryKey: keys.entry(id ?? ""),
    enabled: Boolean(id),
    queryFn: () => api<{ entry: EntryDetail; children: Record<string, number> }>(`/api/admin/entries/${id}`),
  });
}

export function useSingleton(type: string) {
  return useQuery({
    queryKey: keys.singleton(type),
    queryFn: async () => (await api<{ entry: EntryDetail }>(`/api/admin/singletons/${type}`)).entry,
  });
}

export function useRevisions(id: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.revisions(id),
    enabled,
    queryFn: async () => (await api<{ revisions: Revision[] }>(`/api/admin/entries/${id}/revisions`)).revisions,
  });
}

export async function fetchRevision(id: string, revId: string) {
  return (await api<{ revision: { id: string; createdAt: string; data: Json } }>(
    `/api/admin/entries/${id}/revisions/${revId}`,
  )).revision;
}

export const entryApi = {
  save: (id: string, data: Json, version?: number) =>
    api<{ entry: EntryDetail }>(`/api/admin/entries/${id}`, { method: "PUT", body: { data, version } }),
  /** `version` is the one on screen: the server refuses if the draft changed since. */
  publish: (id: string, version: number) =>
    api<{ entry: EntryDetail }>(`/api/admin/entries/${id}/publish`, { method: "POST", body: { version } }),
  discard: (id: string, version: number) =>
    api<{ entry: EntryDetail }>(`/api/admin/entries/${id}/discard`, { method: "POST", body: { version } }),
  duplicate: (id: string) => api<{ entry: EntryDetail }>(`/api/admin/entries/${id}/duplicate`, { method: "POST" }),
  remove: (id: string) => api<{ deleted: number }>(`/api/admin/entries/${id}`, { method: "DELETE" }),
  restore: (id: string, revId: string, version: number) =>
    api<{ entry: EntryDetail }>(`/api/admin/entries/${id}/revisions/${revId}/restore`, {
      method: "POST",
      body: { version },
    }),
  create: (type: string, data: Json, parentId?: string | null) =>
    api<{ entry: EntryDetail }>("/api/admin/entries", { method: "POST", body: { type, data, parentId } }),
  reorder: (ids: string[]) => api<{ ok: true }>("/api/admin/entries/reorder", { method: "POST", body: { ids } }),
  previewUrl: async (path: string) =>
    (await api<{ url: string }>(`/api/admin/preview-url?${new URLSearchParams({ path })}`)).url,
};

/** After any entry change: refresh lists, the dashboard and that entry. */
export function useInvalidateEntries() {
  const qc = useQueryClient();
  return (detail?: EntryDetail) => {
    qc.invalidateQueries({ queryKey: keys.allEntries });
    qc.invalidateQueries({ queryKey: keys.dashboard });
    if (detail) {
      qc.setQueryData(keys.entry(detail.id), (old: { entry: EntryDetail; children: Record<string, number> } | undefined) =>
        old ? { ...old, entry: detail } : old,
      );
      qc.invalidateQueries({ queryKey: keys.revisions(detail.id) });
    }
  };
}

/* ─────────────── media ─────────────── */

export type MediaQuery = { q?: string; kind?: MediaKind | ""; page?: number; pageSize?: number };

export function useMedia(params: MediaQuery) {
  return useQuery({
    queryKey: [...keys.media, params],
    placeholderData: keepPreviousData,
    queryFn: () => {
      const qs = new URLSearchParams();
      if (params.q) qs.set("q", params.q);
      if (params.kind) qs.set("kind", params.kind);
      qs.set("page", String(params.page ?? 1));
      qs.set("pageSize", String(params.pageSize ?? 40));
      return api<{ items: Media[]; total: number; page: number; pageSize: number }>(`/api/admin/media?${qs}`);
    },
  });
}

export function uploadMedia(file: File) {
  const form = new FormData();
  form.append("file", file);
  return api<{ media: Media }>("/api/admin/media", { method: "POST", body: form });
}

export const mediaApi = {
  update: (id: string, body: { name?: string; alt?: string }) =>
    api<{ media: Media }>(`/api/admin/media/${id}`, { method: "PATCH", body }),
  usages: async (id: string) => (await api<{ usages: Usage[] }>(`/api/admin/media/${id}/usages`)).usages,
  remove: (id: string, force = false) => api<void>(`/api/admin/media/${id}${force ? "?force=1" : ""}`, { method: "DELETE" }),
  storage: async () => (await api<{ kind: "cloudinary" | "local" }>("/api/admin/media/storage")).kind,
};

/* ─────────────── inbox ─────────────── */

export function useInquiries(status: InquiryStatus | "", q: string) {
  return useQuery({
    queryKey: [...keys.inquiries, status, q],
    placeholderData: keepPreviousData,
    queryFn: () => {
      const qs = new URLSearchParams();
      if (status) qs.set("status", status);
      if (q) qs.set("q", q);
      return api<{ items: Inquiry[]; counts: Record<InquiryStatus, number> }>(`/api/admin/inquiries?${qs}`);
    },
  });
}

export const inquiryApi = {
  setStatus: (id: string, status: InquiryStatus) =>
    api<{ inquiry: Inquiry }>(`/api/admin/inquiries/${id}`, { method: "PATCH", body: { status } }),
  remove: (id: string) => api<void>(`/api/admin/inquiries/${id}`, { method: "DELETE" }),
};

/* ─────────────── users ─────────────── */

export function useUsers(enabled = true) {
  return useQuery({
    queryKey: keys.users,
    enabled,
    queryFn: async () => (await api<{ users: User[] }>("/api/admin/users")).users,
  });
}

export const userApi = {
  create: (body: { email: string; name: string; password: string; role: Role }) =>
    api<{ user: User }>("/api/admin/users", { method: "POST", body }),
  update: (id: string, body: { name?: string; role?: Role; password?: string }) =>
    api<{ user: User }>(`/api/admin/users/${id}`, { method: "PATCH", body }),
  remove: (id: string) => api<void>(`/api/admin/users/${id}`, { method: "DELETE" }),
};
