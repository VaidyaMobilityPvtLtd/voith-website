/**
 * Field definitions: the single description of every piece of content.
 * The server builds validators from them; the admin app renders forms from them
 * (served as JSON by GET /api/admin/schemas).
 */

export type FieldBase = {
  name: string;
  label: string;
  help?: string;
  required?: boolean;
  /** Layout hint for the admin form grid. */
  width?: "full" | "half" | "third";
  placeholder?: string;
  /** Shown but not editable in the admin (e.g. structural slugs). */
  readOnly?: boolean;
  /**
   * Admin hint: render this field with a purpose-built editor instead of the
   * generic one, e.g. "section-order" (landing sections) or "map-dots"
   * (footprint map pins). The data shape is unchanged.
   */
  widget?: string;
};

export type ScalarFieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "url"
  | "slug"
  | "color"
  | "image"
  | "file";

export type ScalarField = FieldBase & {
  type: ScalarFieldType;
  maxLength?: number;
  /** For `file`: which kinds the picker offers. */
  accept?: "image" | "video" | "file" | "any";
  /** For `slug`: the sibling field it is generated from in the admin. */
  from?: string;
};

export type NumberField = FieldBase & { type: "number"; min?: number; max?: number; step?: number };
export type BooleanField = FieldBase & { type: "boolean" };
export type SelectField = FieldBase & {
  type: "select";
  options: { value: string; label: string }[];
};
export type ListField = FieldBase & {
  type: "list";
  /** Item shape: an object with these fields, or plain strings. */
  of: Field[] | "string";
  /** Field of each item used as the card title in the admin. */
  itemLabel?: string;
  /** For string lists: render each item as a one-line input or a paragraph box. */
  itemType?: "text" | "textarea";
  /** Singular noun for the "Add …" button, e.g. "stat". */
  itemName?: string;
  min?: number;
  max?: number;
  /** Items can be edited and reordered but not added or removed in the admin. */
  fixed?: boolean;
  /** Field of each item whose value must be unique within the list (e.g. "key"). */
  uniqueBy?: string;
};
export type GroupField = FieldBase & {
  type: "group";
  fields: Field[];
  /** Admin hint: render collapsed by default. */
  collapsed?: boolean;
};

export type Field = ScalarField | NumberField | BooleanField | SelectField | ListField | GroupField;

export type ContentKind = "singleton" | "collection";

export type ContentType = {
  /** Registry key, also stored in entries.type. */
  name: string;
  label: string;
  /** Plural label for collections. */
  pluralLabel?: string;
  description?: string;
  kind: ContentKind;
  /** Parent content type for nested collections (company → sector). */
  parent?: string;
  /** Sidebar group in the admin. */
  group: string;
  /** Tabler icon name used by the admin sidebar. */
  icon: string;
  /** Field shown as the entry title in lists. */
  titleField?: string;
  subtitleField?: string;
  imageField?: string;
  /** Field holding the URL slug (validated unique among siblings). */
  slugField?: string;
  /** Collection whose members can't be created or deleted (e.g. the 4 sectors). */
  fixed?: boolean;
  /** Singletons: where the published data sits in the public bundle, e.g. ["pages", "legal"]. */
  bundlePath?: string[];
  /** Site path to open for previews (singletons), e.g. "/legal". */
  previewPath?: string;
  /** Admin layout only: split top-level fields into tabs (data stays flat). */
  tabs?: { label: string; fields: string[] }[];
  fields: Field[];
};

type Opts<T> = Omit<T, "name" | "label" | "type">;

function scalar(type: ScalarFieldType) {
  return (name: string, label: string, opts: Opts<ScalarField> = {}): ScalarField => ({
    name,
    label,
    type,
    ...opts,
  });
}

/** Terse field builders used by the content type files. */
export const f = {
  text: scalar("text"),
  textarea: scalar("textarea"),
  richtext: scalar("richtext"),
  url: scalar("url"),
  slug: (name: string, label: string, opts: Opts<ScalarField> = {}): ScalarField => ({
    name,
    label,
    type: "slug",
    required: true,
    help: "Used in the page address. Lowercase letters, numbers and dashes.",
    ...opts,
  }),
  color: scalar("color"),
  image: scalar("image"),
  file: scalar("file"),
  number: (name: string, label: string, opts: Opts<NumberField> = {}): NumberField => ({
    name,
    label,
    type: "number",
    ...opts,
  }),
  boolean: (name: string, label: string, opts: Opts<BooleanField> = {}): BooleanField => ({
    name,
    label,
    type: "boolean",
    ...opts,
  }),
  select: (
    name: string,
    label: string,
    options: SelectField["options"] | string[],
    opts: Opts<Omit<SelectField, "options">> = {},
  ): SelectField => ({
    name,
    label,
    type: "select",
    options: options.map((o) => (typeof o === "string" ? { value: o, label: o } : o)),
    ...opts,
  }),
  list: (
    name: string,
    label: string,
    of: Field[] | "string",
    opts: Opts<Omit<ListField, "of">> = {},
  ): ListField => ({ name, label, type: "list", of, ...opts }),
  group: (
    name: string,
    label: string,
    fields: Field[],
    opts: Opts<Omit<GroupField, "fields">> = {},
  ): GroupField => ({ name, label, type: "group", fields, ...opts }),
};

/** Page hero block shared by every inner page. */
export function pageHeroFields(): Field[] {
  return [
    f.text("eyebrow", "Eyebrow", { width: "half", help: "Small label above the title." }),
    f.text("title", "Title", { required: true, width: "half" }),
    f.textarea("description", "Description"),
    f.text("stat", "Highlight number", { width: "half", placeholder: "60+" }),
    f.text("statLabel", "Highlight label", { width: "half" }),
    f.image("heroImage", "Hero image", { required: true }),
  ];
}
