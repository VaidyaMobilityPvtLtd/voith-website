import { isDeepStrictEqual } from "node:util";
import { and, asc, desc, eq, inArray, isNull, max, ne, notInArray, sql } from "drizzle-orm";
import { db } from "../db/client.js";
import { entries, revisions, users, type Entry } from "../db/schema.js";
import type { ContentType } from "../content/fields.js";
import { childTypes, getType, slugOf, titleOf } from "../content/registry.js";
import { compact, emptyValue, validateData } from "../content/validate.js";
import { HttpError } from "../middleware/error.js";
import { siteNotifier } from "./revalidate.js";

export type EntryStatus = "draft" | "changed" | "published";
const REVISIONS_KEPT = 30;

type Json = Record<string, unknown>;

export function statusOf(e: Pick<Entry, "published" | "dirty">): EntryStatus {
  if (e.published === null) return "draft";
  return e.dirty ? "changed" : "published";
}

export function summarize(e: Entry) {
  const type = getType(e.type);
  const data = e.draft;
  const image = type.imageField ? data?.[type.imageField] : undefined;
  const subtitle = type.subtitleField ? data?.[type.subtitleField] : undefined;
  return {
    id: e.id,
    type: e.type,
    parentId: e.parentId,
    sortOrder: e.sortOrder,
    title: titleOf(type, data),
    subtitle: typeof subtitle === "string" ? subtitle : undefined,
    image: typeof image === "string" ? image : undefined,
    slug: slugOf(type, data),
    status: statusOf(e),
    version: e.version,
    updatedAt: e.updatedAt,
    publishedAt: e.publishedAt,
  };
}
export type EntrySummary = ReturnType<typeof summarize>;

export async function getEntryRow(id: string): Promise<Entry> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(404, "Entry not found");
  const [row] = await db.select().from(entries).where(eq(entries.id, id)).limit(1);
  if (!row) throw new HttpError(404, "Entry not found");
  return row;
}

/** The entry's ancestors, nearest last: [sector, company] for a brand. */
export async function getParents(e: Entry): Promise<Entry[]> {
  const chain: Entry[] = [];
  let parentId = e.parentId;
  while (parentId) {
    const p = await getEntryRow(parentId);
    chain.unshift(p);
    parentId = p.parentId;
  }
  return chain;
}

/** Where to preview an entry on the site. */
export function previewPathFor(type: ContentType, data: Json, parents: Entry[]): string {
  if (type.kind === "singleton") return type.previewPath ?? "/";
  const slugs = parents.map((p) => slugOf(getType(p.type), p.draft) ?? "");
  const own = slugOf(type, data) ?? "";
  switch (type.name) {
    case "sector":
      return `/industries/${own}`;
    case "company":
    case "brand":
      return `/industries/${[...slugs, own].join("/")}`;
    case "milestone":
      return `/milestones/${own}`;
    default:
      return "/";
  }
}

export async function entryDetail(e: Entry) {
  const type = getType(e.type);
  const parents = await getParents(e);
  let updatedByName: string | null = null;
  if (e.updatedBy) {
    const [u] = await db.select({ name: users.name }).from(users).where(eq(users.id, e.updatedBy));
    updatedByName = u?.name ?? null;
  }
  return {
    ...summarize(e),
    draft: e.draft,
    publishedSlug: e.published ? slugOf(type, e.published) : undefined,
    updatedByName,
    previewPath: previewPathFor(type, e.draft, parents),
    parents: parents.map((p) => ({ id: p.id, type: p.type, title: titleOf(getType(p.type), p.draft) })),
  };
}

function sameContent(a: Json | null, b: Json | null) {
  return isDeepStrictEqual(compact(a ?? {}), compact(b ?? {}));
}

/** 409 telling the editor someone else changed the entry since they opened it. */
async function versionConflict(row: Entry): Promise<HttpError> {
  let by: string | null = null;
  if (row.updatedBy) {
    const [u] = await db.select({ name: users.name }).from(users).where(eq(users.id, row.updatedBy));
    by = u?.name ?? null;
  }
  return new HttpError(409, "This entry was changed by someone else since you opened it", {
    code: "version_conflict",
    updatedBy: by,
    updatedAt: row.updatedAt,
    version: row.version,
  });
}

/** Throws the conflict error when the editor's version isn't the current one. */
async function assertVersion(row: Entry, expected: number | undefined) {
  if (expected !== undefined && expected !== row.version) throw await versionConflict(row);
}

/** After a guarded UPDATE matched nothing: another save got in first. */
async function lostRace(id: string): Promise<never> {
  throw await versionConflict(await getEntryRow(id));
}

async function assertSlugAvailable(type: ContentType, e: { id?: string; parentId: string | null }, data: Json) {
  const slug = slugOf(type, data);
  if (!type.slugField || !slug) return;
  const field = type.slugField;
  const conditions = [
    eq(entries.type, type.name),
    e.parentId ? eq(entries.parentId, e.parentId) : isNull(entries.parentId),
    sql`(${entries.draft}->>${field} = ${slug} or ${entries.published}->>${field} = ${slug})`,
  ];
  if (e.id) conditions.push(ne(entries.id, e.id));
  const [clash] = await db.select({ id: entries.id }).from(entries).where(and(...conditions)).limit(1);
  if (clash) {
    throw new HttpError(409, `The URL slug "${slug}" is already used by another ${type.label.toLowerCase()} here`, {
      field,
    });
  }
}

export async function listEntries(typeName?: string, parentId?: string | null) {
  const conditions = [];
  if (typeName) conditions.push(eq(entries.type, getType(typeName).name));
  if (parentId !== undefined) {
    conditions.push(parentId === null ? isNull(entries.parentId) : eq(entries.parentId, parentId));
  }
  const rows = await db
    .select()
    .from(entries)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(entries.sortOrder), asc(entries.createdAt));
  return rows.map(summarize);
}

export async function getOrCreateSingleton(typeName: string, userId: string | null): Promise<Entry> {
  const type = getType(typeName);
  if (type.kind !== "singleton") throw new HttpError(400, `${type.label} is not a single page`);
  const find = async (q: Pick<typeof db, "select">) =>
    (await q.select().from(entries).where(eq(entries.type, type.name)).orderBy(asc(entries.createdAt)).limit(1))[0];
  const existing = await find(db);
  if (existing) return existing;
  // Two first visits at the same moment must not create two rows.
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`singleton:${type.name}`}))`);
    const row = await find(tx);
    if (row) return row;
    const [created] = await tx
      .insert(entries)
      .values({ type: type.name, draft: emptyValue(type.fields), dirty: true, updatedBy: userId })
      .returning();
    return created;
  });
}

export async function createEntry(input: {
  type: string;
  parentId?: string | null;
  data?: unknown;
  userId: string;
}): Promise<Entry> {
  const type = getType(input.type);
  if (type.kind !== "collection") throw new HttpError(400, `${type.label} can't have more than one entry`);
  if (type.fixed) throw new HttpError(400, `${type.pluralLabel ?? type.label} can't be added or removed`);
  let parentId: string | null = null;
  if (type.parent) {
    if (!input.parentId) throw new HttpError(400, `A ${type.label.toLowerCase()} needs a parent ${type.parent}`);
    const parent = await getEntryRow(input.parentId);
    if (parent.type !== type.parent) throw new HttpError(400, `Parent must be a ${type.parent}`);
    parentId = parent.id;
  }
  const data = validateData(type, input.data ?? {}, { enforceRequired: false });
  await assertSlugAvailable(type, { parentId }, data);
  const [{ next }] = await db
    .select({ next: max(entries.sortOrder) })
    .from(entries)
    .where(and(eq(entries.type, type.name), parentId ? eq(entries.parentId, parentId) : isNull(entries.parentId)));
  const [row] = await db
    .insert(entries)
    .values({
      type: type.name,
      parentId,
      sortOrder: (next ?? -1) + 1,
      draft: data,
      dirty: true,
      updatedBy: input.userId,
    })
    .returning();
  return row;
}

export async function saveDraft(id: string, input: { data: unknown; version?: number }, userId: string) {
  const row = await getEntryRow(id);
  const type = getType(row.type);
  await assertVersion(row, input.version);
  const data = validateData(type, input.data, { enforceRequired: false });
  if (type.fixed && type.slugField && slugOf(type, data) !== slugOf(type, row.draft)) {
    throw new HttpError(400, "This address is fixed and can't be changed", { field: type.slugField });
  }
  await assertSlugAvailable(type, { id: row.id, parentId: row.parentId }, data);
  const [updated] = await db
    .update(entries)
    .set({
      draft: data,
      dirty: !sameContent(data, row.published),
      version: row.version + 1,
      updatedBy: userId,
      updatedAt: new Date(),
    })
    .where(and(eq(entries.id, row.id), eq(entries.version, row.version)))
    .returning();
  return updated ?? lostRace(row.id);
}

/**
 * `version` is the version the editor is looking at; when given, publishing
 * refuses if the draft has changed since, so nobody puts unseen content live.
 */
export async function publishEntry(id: string, userId: string, version?: number) {
  const row = await getEntryRow(id);
  const type = getType(row.type);
  await assertVersion(row, version);
  // Publishing requires every required field; drafts may be incomplete.
  const data = validateData(type, row.draft, { enforceRequired: true });
  await assertSlugAvailable(type, { id: row.id, parentId: row.parentId }, data);
  const now = new Date();
  const updated = await db.transaction(async (tx) => {
    await tx.insert(revisions).values({ entryId: row.id, data, createdBy: userId });
    const keep = await tx
      .select({ id: revisions.id })
      .from(revisions)
      .where(eq(revisions.entryId, row.id))
      .orderBy(desc(revisions.createdAt))
      .limit(REVISIONS_KEPT);
    await tx.delete(revisions).where(
      and(
        eq(revisions.entryId, row.id),
        notInArray(
          revisions.id,
          keep.map((k) => k.id),
        ),
      ),
    );
    const [u] = await tx
      .update(entries)
      .set({
        draft: data,
        published: data,
        publishedAt: now,
        dirty: false,
        version: row.version + 1,
        updatedBy: userId,
        updatedAt: now,
      })
      .where(and(eq(entries.id, row.id), eq(entries.version, row.version)))
      .returning();
    return u ?? lostRace(row.id); // throwing rolls back the revision too
  });
  siteNotifier.notify(`publish ${type.name}`);
  return updated;
}

export async function discardDraft(id: string, userId: string, version?: number) {
  const row = await getEntryRow(id);
  await assertVersion(row, version);
  if (!row.published) throw new HttpError(400, "There is no published version to go back to");
  const [updated] = await db
    .update(entries)
    .set({ draft: row.published, dirty: false, version: row.version + 1, updatedBy: userId, updatedAt: new Date() })
    .where(and(eq(entries.id, row.id), eq(entries.version, row.version)))
    .returning();
  return updated ?? lostRace(row.id);
}

/** Ids of an entry and all its descendants. */
async function subtreeIds(id: string): Promise<string[]> {
  const result = await db.execute<{ id: string }>(sql`
    with recursive tree as (
      select id from entries where id = ${id}
      union all
      select e.id from entries e join tree t on e.parent_id = t.id
    )
    select id from tree`);
  return result.rows.map((r) => r.id);
}

export async function deleteEntry(id: string) {
  const row = await getEntryRow(id);
  const type = getType(row.type);
  if (type.kind === "singleton") throw new HttpError(400, `${type.label} can't be deleted`);
  if (type.fixed) throw new HttpError(400, `${type.pluralLabel ?? type.label} can't be added or removed`);
  const ids = await subtreeIds(row.id);
  const removed = await db.delete(entries).where(inArray(entries.id, ids)).returning();
  if (removed.some((r) => r.published)) siteNotifier.notify(`delete ${type.name}`);
  return { deleted: removed.length };
}

function uniqueCopySlug(base: string, taken: Set<string>) {
  let candidate = `${base}-copy`;
  for (let i = 2; taken.has(candidate); i++) candidate = `${base}-copy-${i}`;
  return candidate;
}

export async function duplicateEntry(id: string, userId: string): Promise<Entry> {
  const row = await getEntryRow(id);
  const type = getType(row.type);
  if (type.kind === "singleton" || type.fixed) throw new HttpError(400, `${type.label} can't be duplicated`);

  const siblings = await db
    .select({ draft: entries.draft, published: entries.published })
    .from(entries)
    .where(and(eq(entries.type, type.name), row.parentId ? eq(entries.parentId, row.parentId) : isNull(entries.parentId)));
  const taken = new Set(
    siblings.flatMap((s) => [slugOf(type, s.draft), slugOf(type, s.published)]).filter(Boolean) as string[],
  );
  const data: Json = structuredClone(row.draft);
  const slug = slugOf(type, data);
  if (type.slugField && slug) data[type.slugField] = uniqueCopySlug(slug, taken);
  if (type.titleField && typeof data[type.titleField] === "string") {
    data[type.titleField] = `${data[type.titleField]} (copy)`;
  }

  return db.transaction(async (tx) => {
    const [{ next }] = await tx
      .select({ next: max(entries.sortOrder) })
      .from(entries)
      .where(and(eq(entries.type, type.name), row.parentId ? eq(entries.parentId, row.parentId) : isNull(entries.parentId)));
    const [copy] = await tx
      .insert(entries)
      .values({ type: type.name, parentId: row.parentId, sortOrder: (next ?? 0) + 1, draft: data, updatedBy: userId })
      .returning();
    // Copy descendants as unpublished drafts, keeping their order.
    const copyChildren = async (fromParent: string, toParent: string) => {
      const kids = await tx.select().from(entries).where(eq(entries.parentId, fromParent)).orderBy(asc(entries.sortOrder));
      for (const kid of kids) {
        const [k] = await tx
          .insert(entries)
          .values({ type: kid.type, parentId: toParent, sortOrder: kid.sortOrder, draft: kid.draft, updatedBy: userId })
          .returning();
        await copyChildren(kid.id, k.id);
      }
    };
    await copyChildren(row.id, copy.id);
    return copy;
  });
}

export async function reorderEntries(ids: string[]) {
  if (!ids.length) return;
  const rows = await db.select().from(entries).where(inArray(entries.id, ids));
  if (rows.length !== new Set(ids).size) throw new HttpError(400, "Some entries no longer exist; reload and try again");
  const first = rows[0];
  if (rows.some((r) => r.type !== first.type || r.parentId !== first.parentId)) {
    throw new HttpError(400, "Only entries of the same list can be reordered together");
  }
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries()) {
      await tx.update(entries).set({ sortOrder: i }).where(eq(entries.id, id));
    }
  });
  if (rows.some((r) => r.published)) siteNotifier.notify(`reorder ${first.type}`);
}

export async function listRevisions(id: string) {
  await getEntryRow(id);
  const rows = await db
    .select({ id: revisions.id, createdAt: revisions.createdAt, createdByName: users.name })
    .from(revisions)
    .leftJoin(users, eq(users.id, revisions.createdBy))
    .where(eq(revisions.entryId, id))
    .orderBy(desc(revisions.createdAt));
  return rows;
}

export async function getRevision(id: string, revisionId: string) {
  const [rev] = await db
    .select()
    .from(revisions)
    .where(and(eq(revisions.id, revisionId), eq(revisions.entryId, id)))
    .limit(1);
  if (!rev) throw new HttpError(404, "Version not found");
  return rev;
}

export async function restoreRevision(id: string, revisionId: string, userId: string, version?: number) {
  const row = await getEntryRow(id);
  await assertVersion(row, version);
  const rev = await getRevision(id, revisionId);
  const type = getType(row.type);
  const data = validateData(type, rev.data, { enforceRequired: false });
  if (type.fixed && type.slugField && slugOf(type, data) !== slugOf(type, row.draft)) {
    throw new HttpError(400, "This address is fixed and can't be changed", { field: type.slugField });
  }
  await assertSlugAvailable(type, { id: row.id, parentId: row.parentId }, data);
  const [updated] = await db
    .update(entries)
    .set({
      draft: data,
      dirty: !sameContent(data, row.published),
      version: row.version + 1,
      updatedBy: userId,
      updatedAt: new Date(),
    })
    .where(and(eq(entries.id, row.id), eq(entries.version, row.version)))
    .returning();
  return updated ?? lostRace(row.id);
}

/** Ancestors must be published for a child to appear on the site. */
export async function childCounts(id: string) {
  const type = getType((await getEntryRow(id)).type);
  const kids = childTypes(type.name);
  if (!kids.length) return {};
  const rows = await db
    .select({ type: entries.type, n: sql<number>`count(*)::int` })
    .from(entries)
    .where(eq(entries.parentId, id))
    .groupBy(entries.type);
  return Object.fromEntries(rows.map((r) => [r.type, r.n]));
}
