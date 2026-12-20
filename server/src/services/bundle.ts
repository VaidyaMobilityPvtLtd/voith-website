import { asc } from "drizzle-orm";
import { db } from "../db/client.js";
import { entries, type Entry } from "../db/schema.js";
import { contentTypes } from "../content/registry.js";
import { compact } from "../content/validate.js";

type Json = Record<string, unknown>;
export type BundleMode = "published" | "draft";

function setPath(target: Json, path: string[], value: unknown) {
  let node = target;
  for (const key of path.slice(0, -1)) {
    node[key] ??= {};
    node = node[key] as Json;
  }
  node[path[path.length - 1]] = value;
}

/**
 * The whole site's content in the shape of the site's ContentBundle
 * (src/lib/cms-types.ts). Published mode only includes published entries, and a
 * child only appears when its parent is published too. Anything not in the database
 * yet is left out (an empty database returns `{}`), so the site uses its bundled
 * content for it instead of showing an empty section.
 */
export async function buildBundle(mode: BundleMode): Promise<Json> {
  const rows = await db.select().from(entries).orderBy(asc(entries.sortOrder), asc(entries.createdAt));
  if (rows.length === 0) return {};

  const pick = (r: Entry): Json | null => (mode === "draft" ? r.draft : r.published);
  const visible = (type: string, parentId: string | null = null) =>
    rows.filter((r) => r.type === type && r.parentId === parentId && pick(r) !== null);

  const out: Json = {};

  for (const type of contentTypes) {
    if (type.kind !== "singleton" || !type.bundlePath) continue;
    const row = rows.find((r) => r.type === type.name);
    const data = row ? pick(row) : null;
    if (data) setPath(out, type.bundlePath, compact(data));
  }

  // The four sectors are a fixed list: none visible means not imported yet.
  const sectors = rows.filter((r) => r.type === "sector" && pick(r) !== null);
  if (sectors.length > 0) {
    out.sectors = sectors.map((sector) => ({
      ...compact(pick(sector)!),
      brands: visible("company", sector.id).map((company) =>
        compact({
          ...pick(company)!,
          children: visible("brand", company.id).map((brand) => compact(pick(brand)!)),
        }),
      ),
    }));
  }

  // An empty list once milestones exist is deliberate (all unpublished or deleted).
  if (rows.some((r) => r.type === "milestone")) {
    out.milestones = visible("milestone").map((m) => compact(pick(m)!));
  }

  return out;
}
