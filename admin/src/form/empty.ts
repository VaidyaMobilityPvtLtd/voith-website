import type { Field, Json } from "../api/types";

/** A blank item for a list of objects (mirrors the server's emptyValue). */
export function emptyValue(fields: Field[]): Json {
  const out: Json = {};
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

/** The text that names a list item in its collapsed card. */
export function itemTitle(fields: Field[], item: unknown, labelField: string | undefined, fallback: string): string {
  if (!labelField || typeof item !== "object" || item === null) return fallback;
  const raw = (item as Json)[labelField];
  const field = fields.find((f) => f.name === labelField);
  if (field?.type === "select") {
    return field.options.find((o) => o.value === raw)?.label ?? fallback;
  }
  return typeof raw === "string" && raw.trim() ? raw : fallback;
}

/** Top-level field names that a tab shows. */
export function fieldsInTab(fields: Field[], names: string[]): Field[] {
  return names.map((n) => fields.find((f) => f.name === n)).filter((f): f is Field => Boolean(f));
}
