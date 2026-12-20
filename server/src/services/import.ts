import { count, isNotNull } from "drizzle-orm";
import { ZodError } from "zod";
import { db } from "../db/client.js";
import { entries, revisions } from "../db/schema.js";
import { HttpError } from "../middleware/error.js";
import { contentTypes, getType } from "../content/registry.js";
import { validateData } from "../content/validate.js";

type Json = Record<string, unknown>;

type Planned = {
  key: string;
  type: string;
  data: Json;
  sortOrder: number;
  parentKey: string | null;
};

function isPlainObject(v: unknown): v is Json {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function getPath(obj: Json, path: string[]): unknown {
  let node: unknown = obj;
  for (const key of path) node = isPlainObject(node) ? node[key] : undefined;
  return node;
}

/**
 * Turn a site ContentBundle into the list of entries to create, validated
 * strictly (as if each were being published). Throws one error listing every
 * problem, with where it is, so a bad import changes nothing.
 */
export function planImport(bundle: Json): Planned[] {
  const plan: Planned[] = [];
  const problems: string[] = [];

  const add = (p: Planned, where: string) => {
    try {
      plan.push({ ...p, data: validateData(getType(p.type), p.data) });
    } catch (err) {
      if (err instanceof ZodError) {
        for (const issue of err.issues) problems.push(`${where} → ${issue.path.join(".") || "(root)"}: ${issue.message}`);
      } else throw err;
    }
  };

  for (const type of contentTypes) {
    if (type.kind !== "singleton" || !type.bundlePath) continue;
    const value = getPath(bundle, type.bundlePath);
    if (isPlainObject(value)) {
      add({ key: type.name, type: type.name, data: value, sortOrder: 0, parentKey: null }, type.label);
    }
  }

  const sectors = Array.isArray(bundle.sectors) ? bundle.sectors.filter(isPlainObject) : [];
  sectors.forEach(({ brands, ...sector }, si) => {
    const sectorKey = `sector:${si}`;
    add({ key: sectorKey, type: "sector", data: sector, sortOrder: si, parentKey: null }, `Sector ${String(sector.slug)}`);
    const companies = Array.isArray(brands) ? brands.filter(isPlainObject) : [];
    companies.forEach(({ children, ...company }, ci) => {
      const companyKey = `${sectorKey}:${ci}`;
      add(
        { key: companyKey, type: "company", data: company, sortOrder: ci, parentKey: sectorKey },
        `Company ${String(company.slug)}`,
      );
      const kids = Array.isArray(children) ? children.filter(isPlainObject) : [];
      kids.forEach((brand, bi) => {
        add(
          { key: `${companyKey}:${bi}`, type: "brand", data: brand, sortOrder: bi, parentKey: companyKey },
          `Brand ${String(brand.slug)}`,
        );
      });
    });
  });

  const milestones = Array.isArray(bundle.milestones) ? bundle.milestones.filter(isPlainObject) : [];
  milestones.forEach((m, i) => {
    add({ key: `milestone:${i}`, type: "milestone", data: m, sortOrder: i, parentKey: null }, `Milestone ${String(m.slug)}`);
  });

  if (problems.length > 0) {
    throw new HttpError(400, `The content can't be imported:\n  ${problems.join("\n  ")}`, { problems });
  }
  return plan;
}

/**
 * Create every entry of a ContentBundle as published content, each with a first
 * history snapshot. Refuses when any content has been published unless `force` is
 * set, in which case all existing entries (and their history) are replaced. Empty
 * drafts made by opening the admin before importing are simply replaced.
 */
export async function importBundle(bundle: Json, opts: { force?: boolean; userId?: string | null } = {}) {
  const plan = planImport(bundle);
  const [{ n }] = await db.select({ n: count() }).from(entries).where(isNotNull(entries.publishedAt));
  if (n > 0 && !opts.force) {
    throw new HttpError(409, `The database already has ${n} published entries. Run with --force to replace them.`);
  }

  const now = new Date();
  const ids = new Map<string, string>();
  await db.transaction(async (tx) => {
    await tx.delete(entries); // published ones only when forced (checked above)
    for (const item of plan) {
      const parentId = item.parentKey ? ids.get(item.parentKey)! : null;
      const [row] = await tx
        .insert(entries)
        .values({
          type: item.type,
          parentId,
          sortOrder: item.sortOrder,
          draft: item.data,
          published: item.data,
          publishedAt: now,
          dirty: false,
          updatedBy: opts.userId ?? null,
        })
        .returning({ id: entries.id });
      ids.set(item.key, row.id);
      await tx.insert(revisions).values({ entryId: row.id, data: item.data, createdBy: opts.userId ?? null });
    }
  });

  const counts: Record<string, number> = {};
  for (const item of plan) counts[item.type] = (counts[item.type] ?? 0) + 1;
  return { total: plan.length, counts };
}
