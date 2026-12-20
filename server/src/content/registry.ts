import { HttpError } from "../middleware/error.js";
import type { ContentType } from "./fields.js";
import { brandType, companyType, sectorType } from "./types/industries.js";
import { milestoneType } from "./types/milestones.js";
import { singletonTypes } from "./types/pages.js";

export const contentTypes: ContentType[] = [
  ...singletonTypes,
  sectorType,
  companyType,
  brandType,
  milestoneType,
];

const byName = new Map(contentTypes.map((t) => [t.name, t]));

export function findType(name: string): ContentType | undefined {
  return byName.get(name);
}

export function getType(name: string): ContentType {
  const t = byName.get(name);
  if (!t) throw new HttpError(404, `Unknown content type "${name}"`);
  return t;
}

/** Child content types of a type (e.g. sector → company). */
export function childTypes(name: string): ContentType[] {
  return contentTypes.filter((t) => t.parent === name);
}

export function titleOf(type: ContentType, data: Record<string, unknown> | null | undefined): string {
  if (type.kind === "singleton") return type.label;
  const v = type.titleField ? data?.[type.titleField] : undefined;
  return typeof v === "string" && v.trim() ? v : `Untitled ${type.label.toLowerCase()}`;
}

export function slugOf(type: ContentType, data: Record<string, unknown> | null | undefined): string | undefined {
  const v = type.slugField ? data?.[type.slugField] : undefined;
  return typeof v === "string" && v ? v : undefined;
}
