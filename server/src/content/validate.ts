import { z } from "zod";
import { config } from "../config.js";
import type { ContentType, Field } from "./fields.js";

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Relative paths ("/x", "#x"), http(s), mailto and tel. Blocks javascript:, data:, //host. */
const SAFE_LINK_RE = /^(?:\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i;
/**
 * Images go through the site's image optimizer, which only loads from the site
 * itself, Cloudinary and this API's uploads (next.config.ts remotePatterns).
 */
export function isDisplayableImage(v: string): boolean {
  return (
    (v.startsWith("/") && !v.startsWith("//")) ||
    v.startsWith("https://res.cloudinary.com/") ||
    v.startsWith(`${config.publicUrl}/uploads/`)
  );
}
const COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const DEFAULT_MAX: Record<string, number> = {
  text: 500,
  slug: 120,
  textarea: 10_000,
  richtext: 200_000,
  url: 2_000,
  image: 2_000,
  file: 2_000,
  color: 9,
};

export type ValidationMode = {
  /** When false (draft saves), required fields may be empty. Types are always checked. */
  enforceRequired: boolean;
};

const STRICT: ValidationMode = { enforceRequired: true };

function fieldSchema(field: Field, mode: ValidationMode): z.ZodType {
  const required = Boolean(field.required) && mode.enforceRequired;
  const requiredMsg = `${field.label} is required`;

  switch (field.type) {
    case "text":
    case "textarea":
    case "richtext":
    case "url":
    case "slug":
    case "color":
    case "image":
    case "file": {
      const max = field.maxLength ?? DEFAULT_MAX[field.type];
      let s: z.ZodType<string> = z
        .string({ error: `${field.label} must be text` })
        .max(max, `${field.label} must be at most ${max} characters`);
      if (field.type === "url" || field.type === "image" || field.type === "file") {
        s = s.refine((v) => v === "" || SAFE_LINK_RE.test(v.trim()), {
          message: `${field.label} must start with /, #, https://, mailto: or tel:`,
        });
      }
      if (field.type === "image") {
        s = s.refine((v) => v === "" || !SAFE_LINK_RE.test(v.trim()) || isDisplayableImage(v.trim()), {
          message: `${field.label}: choose an image from the library or a path on the website. Images on other websites can't be shown.`,
        });
      }
      if (field.type === "color") {
        s = s.refine((v) => v === "" || COLOR_RE.test(v), {
          message: `${field.label} must be a hex colour like #C41A1A`,
        });
      }
      if (field.type === "slug") {
        s = s.refine((v) => v === "" || SLUG_RE.test(v), {
          message: "Use lowercase letters, numbers and single dashes (e.g. united-traders)",
        });
      }
      if (required) return s.refine((v) => v.trim().length > 0, { message: requiredMsg });
      return s.optional();
    }
    case "number": {
      let n = z.number({ error: `${field.label} must be a number` });
      if (field.min !== undefined) n = n.min(field.min);
      if (field.max !== undefined) n = n.max(field.max);
      return required ? n : n.optional();
    }
    case "boolean":
      return z.boolean({ error: `${field.label} must be on or off` }).optional();
    case "select": {
      const values = field.options.map((o) => o.value);
      const e = z.enum(values as [string, ...string[]], {
        error: `${field.label} must be one of: ${values.join(", ")}`,
      });
      return required ? e : z.union([e, z.literal("")]).optional();
    }
    case "list": {
      const item =
        field.of === "string"
          ? z.string({ error: "Each item must be text" }).max(2_000)
          : buildSchema(field.of, mode);
      let arr = z.array(item, { error: `${field.label} must be a list` });
      if (field.min !== undefined && mode.enforceRequired)
        arr = arr.min(field.min, `${field.label} needs at least ${field.min} item(s)`);
      if (field.max !== undefined) arr = arr.max(field.max, `${field.label} allows at most ${field.max} item(s)`);
      const uniqueBy = field.uniqueBy;
      if (uniqueBy && field.of !== "string") {
        const itemLabel = field.of.find((x) => x.name === uniqueBy)?.label ?? uniqueBy;
        arr = arr.superRefine((items, ctx) => {
          const seen = new Map<unknown, number>();
          items.forEach((item, i) => {
            const v = (item as Record<string, unknown>)?.[uniqueBy];
            if (v === undefined || v === "") return;
            if (seen.has(v)) {
              ctx.addIssue({
                code: "custom",
                path: [i, uniqueBy],
                message: `${itemLabel} "${String(v)}" is used twice in ${field.label}`,
              });
            } else seen.set(v, i);
          });
        });
      }
      return required ? arr.min(1, requiredMsg) : arr.optional();
    }
    case "group": {
      const g = buildSchema(field.fields, mode);
      return required ? g : g.optional();
    }
  }
}

/** Zod object for a field list. Unknown keys are stripped. */
export function buildSchema(fields: Field[], mode: ValidationMode = STRICT): z.ZodObject {
  const shape: Record<string, z.ZodType> = {};
  for (const field of fields) shape[field.name] = fieldSchema(field, mode);
  return z.object(shape);
}

const cache = new Map<string, z.ZodObject>();

/** Validate entry data for a content type. Throws ZodError. */
export function validateData(
  type: ContentType,
  data: unknown,
  mode: ValidationMode = STRICT,
): Record<string, unknown> {
  const key = `${type.name}:${mode.enforceRequired}`;
  let schema = cache.get(key);
  if (!schema) {
    schema = buildSchema(type.fields, mode);
    cache.set(key, schema);
  }
  return compact(schema.parse(data)) as Record<string, unknown>;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Recursively drop `undefined`, empty strings, empty arrays and objects that end
 * up empty. Keeps 0 and false. Used so optional fields round-trip as "absent".
 */
export function compact<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .map((v) => compact(v))
      .filter((v) => !(isPlainObject(v) && Object.keys(v).length === 0)) as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const c = compact(v);
      if (c === undefined || c === null || c === "") continue;
      if (Array.isArray(c) && c.length === 0) continue;
      if (isPlainObject(c) && Object.keys(c).length === 0) continue;
      out[k] = c;
    }
    return out as T;
  }
  return value;
}

/** A blank value for a field list, used when creating entries. */
export function emptyValue(fields: Field[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    switch (field.type) {
      case "number":
        break;
      case "boolean":
        out[field.name] = false;
        break;
      case "select":
        out[field.name] = field.required ? (field.options[0]?.value ?? "") : "";
        break;
      case "list":
        out[field.name] = [];
        break;
      case "group":
        out[field.name] = emptyValue(field.fields);
        break;
      default:
        out[field.name] = "";
    }
  }
  return out;
}

/** JSON-safe description of a content type for the admin app. */
export function serializeType(type: ContentType) {
  return JSON.parse(JSON.stringify(type)) as ContentType;
}
