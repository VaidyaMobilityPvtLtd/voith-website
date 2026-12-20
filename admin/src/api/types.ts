/** Shapes returned by the API (server/src). Field types mirror server/src/content/fields.ts. */

export type FieldBase = {
  name: string;
  label: string;
  help?: string;
  required?: boolean;
  width?: "full" | "half" | "third";
  placeholder?: string;
  readOnly?: boolean;
  widget?: string;
};

export type ScalarFieldType = "text" | "textarea" | "richtext" | "url" | "slug" | "color" | "image" | "file";

export type ScalarField = FieldBase & {
  type: ScalarFieldType;
  maxLength?: number;
  accept?: "image" | "video" | "file" | "any";
  from?: string;
};
export type NumberField = FieldBase & { type: "number"; min?: number; max?: number; step?: number };
export type BooleanField = FieldBase & { type: "boolean" };
export type SelectField = FieldBase & { type: "select"; options: { value: string; label: string }[] };
export type ListField = FieldBase & {
  type: "list";
  of: Field[] | "string";
  itemLabel?: string;
  itemType?: "text" | "textarea";
  itemName?: string;
  min?: number;
  max?: number;
  fixed?: boolean;
  uniqueBy?: string;
};
export type GroupField = FieldBase & { type: "group"; fields: Field[]; collapsed?: boolean };
export type Field = ScalarField | NumberField | BooleanField | SelectField | ListField | GroupField;

export type ContentType = {
  name: string;
  label: string;
  pluralLabel?: string;
  description?: string;
  kind: "singleton" | "collection";
  parent?: string;
  group: string;
  icon: string;
  titleField?: string;
  subtitleField?: string;
  imageField?: string;
  slugField?: string;
  fixed?: boolean;
  bundlePath?: string[];
  previewPath?: string;
  tabs?: { label: string; fields: string[] }[];
  fields: Field[];
};

export type EntryStatus = "draft" | "changed" | "published";
export type Json = Record<string, unknown>;

export type EntrySummary = {
  id: string;
  type: string;
  parentId: string | null;
  sortOrder: number;
  title: string;
  subtitle?: string;
  image?: string;
  slug?: string;
  status: EntryStatus;
  version: number;
  updatedAt: string;
  publishedAt: string | null;
};

export type EntryDetail = EntrySummary & {
  draft: Json;
  publishedSlug?: string;
  updatedByName: string | null;
  previewPath: string;
  parents: { id: string; type: string; title: string }[];
};

export type Revision = { id: string; createdAt: string; createdByName: string | null };

export type Role = "admin" | "editor";
export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  lastLoginAt: string | null;
  createdAt: string;
};

export type MediaKind = "image" | "video" | "file";
export type Media = {
  id: string;
  url: string;
  publicId: string;
  provider: "cloudinary" | "local";
  resourceType: string;
  kind: MediaKind;
  name: string;
  alt: string;
  mimeType: string;
  format: string | null;
  bytes: number;
  width: number | null;
  height: number | null;
  createdAt: string;
};

export type Usage = { id: string; type: string; title: string };

export type InquiryStatus = "new" | "read" | "archived";
export type Inquiry = {
  id: string;
  firstName: string;
  lastName: string;
  contact: string;
  topic: string | null;
  message: string;
  status: InquiryStatus;
  createdAt: string;
};

export type Dashboard = {
  pending: EntrySummary[];
  recent: (EntrySummary & { updatedByName: string | null })[];
  unreadInquiries: number;
  counts: { entries: number; media: number; users: number };
  /** False until the site's current content has been imported into the database. */
  contentImported: boolean;
};

export type Issue = { path: string[]; message: string };
