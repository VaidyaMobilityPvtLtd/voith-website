import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export type Role = "admin" | "editor";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<Role>().notNull().default("editor"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  /** Bumped when the password changes; sessions signed with an older value stop working. */
  sessionVersion: integer("session_version").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Content type name from the registry, e.g. "home", "company". */
    type: text("type").notNull(),
    parentId: uuid("parent_id"),
    sortOrder: integer("sort_order").notNull().default(0),
    /** Working copy edited in the admin. */
    draft: jsonb("draft").$type<Record<string, unknown>>().notNull(),
    /** Live copy served to the website; null until first publish. */
    published: jsonb("published").$type<Record<string, unknown> | null>(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** Draft differs from published. */
    dirty: boolean("dirty").notNull().default(true),
    /** Optimistic concurrency counter, bumped on every save. */
    version: integer("version").notNull().default(1),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("entries_type_parent_order_idx").on(t.type, t.parentId, t.sortOrder),
    index("entries_parent_idx").on(t.parentId),
  ],
);

export const revisions = pgTable(
  "revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("revisions_entry_idx").on(t.entryId, t.createdAt)],
);

export type MediaKind = "image" | "video" | "file";

export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    url: text("url").notNull(),
    publicId: text("public_id").notNull(),
    provider: text("provider").$type<"cloudinary" | "local">().notNull(),
    resourceType: text("resource_type").notNull(),
    kind: text("kind").$type<MediaKind>().notNull(),
    name: text("name").notNull(),
    alt: text("alt").notNull().default(""),
    mimeType: text("mime_type").notNull(),
    format: text("format"),
    bytes: integer("bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_created_idx").on(t.createdAt)],
);

export type InquiryStatus = "new" | "read" | "archived";

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull().default(""),
    contact: text("contact").notNull(),
    topic: text("topic"),
    message: text("message").notNull(),
    status: text("status").$type<InquiryStatus>().notNull().default("new"),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("inquiries_status_created_idx").on(t.status, t.createdAt)],
);

export type User = typeof users.$inferSelect;
export type Entry = typeof entries.$inferSelect;
export type Revision = typeof revisions.$inferSelect;
export type Media = typeof media.$inferSelect;
export type Inquiry = typeof inquiries.$inferSelect;
