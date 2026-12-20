import { Router } from "express";
import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import multer from "multer";
import { z } from "zod";
import { db } from "../db/client.js";
import { entries, media, type MediaKind } from "../db/schema.js";
import { getType, titleOf } from "../content/registry.js";
import { HttpError } from "../middleware/error.js";
import { contentMatchesType, EXTENSIONS } from "../services/file-type.js";
import { getStorage } from "../services/storage.js";
import { containsPattern } from "../lib/like.js";

const MB = 1024 * 1024;
const RULES: { kind: MediaKind; types: string[]; maxBytes: number }[] = [
  {
    kind: "image",
    types: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "image/avif"],
    maxBytes: 15 * MB,
  },
  { kind: "file", types: ["application/pdf"], maxBytes: 25 * MB },
  { kind: "video", types: ["video/mp4", "video/webm"], maxBytes: 100 * MB },
];

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 100 * MB, files: 1 } });

const UpdateBody = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  alt: z.string().trim().max(500).optional(),
});

/** Entries whose draft or live content mentions this URL. */
export async function findUsages(url: string) {
  const needle = `%${url.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  const rows = await db
    .select()
    .from(entries)
    .where(or(sql`${entries.draft}::text like ${needle}`, sql`${entries.published}::text like ${needle}`));
  return rows.map((r) => ({ id: r.id, type: r.type, title: titleOf(getType(r.type), r.draft) }));
}

export function mediaRouter() {
  const router = Router();

  router.get("/storage", (_req, res) => {
    res.json({ kind: getStorage().kind });
  });

  router.post("/", upload.single("file"), async (req, res) => {
    const file = req.file;
    if (!file) throw new HttpError(400, "Choose a file to upload");
    const rule = RULES.find((r) => r.types.includes(file.mimetype));
    if (!rule) {
      throw new HttpError(415, "This file type isn't supported. Use JPG, PNG, WebP, GIF, SVG, AVIF, PDF, MP4 or WebM.");
    }
    if (file.size > rule.maxBytes) {
      throw new HttpError(413, `This ${rule.kind} is too large. The limit is ${rule.maxBytes / MB} MB.`);
    }
    // Local files are served from the API's own address, where an SVG's scripts could run.
    if (file.mimetype === "image/svg+xml" && getStorage().kind === "local") {
      throw new HttpError(415, "SVG files can only be uploaded once Cloudinary is set up. Use PNG or WebP for now.");
    }
    if (!contentMatchesType(file.buffer, file.mimetype)) {
      throw new HttpError(415, `This file doesn't look like a real ${EXTENSIONS[file.mimetype]?.slice(1).toUpperCase() ?? "file"}. Export it again and retry.`);
    }
    const stored = await getStorage().upload(file.buffer, {
      filename: file.originalname,
      mimetype: file.mimetype,
      ext: EXTENSIONS[file.mimetype]!,
    });
    const [row] = await db
      .insert(media)
      .values({
        url: stored.url,
        publicId: stored.publicId,
        provider: getStorage().kind,
        resourceType: stored.resourceType,
        kind: rule.kind,
        name: file.originalname.slice(0, 200),
        mimeType: file.mimetype,
        format: stored.format,
        bytes: stored.bytes,
        width: stored.width,
        height: stored.height,
        uploadedBy: req.user!.id,
      })
      .returning();
    res.status(201).json({ media: row });
  });

  router.get("/", async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const kind = typeof req.query.kind === "string" ? req.query.kind : "";
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 40));
    const conditions = [];
    if (q) conditions.push(or(ilike(media.name, containsPattern(q)), ilike(media.alt, containsPattern(q))));
    if (kind === "image" || kind === "video" || kind === "file") conditions.push(eq(media.kind, kind));
    const where = conditions.length ? and(...conditions) : undefined;
    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(media)
        .where(where)
        .orderBy(desc(media.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ total: count() }).from(media).where(where),
    ]);
    res.json({ items, total: Number(total), page, pageSize });
  });

  router.get("/:id/usages", async (req, res) => {
    const [row] = await db.select().from(media).where(eq(media.id, req.params.id));
    if (!row) throw new HttpError(404, "File not found");
    res.json({ usages: await findUsages(row.url) });
  });

  router.patch("/:id", async (req, res) => {
    const body = UpdateBody.parse(req.body);
    const [row] = await db.update(media).set(body).where(eq(media.id, req.params.id)).returning();
    if (!row) throw new HttpError(404, "File not found");
    res.json({ media: row });
  });

  router.delete("/:id", async (req, res) => {
    const [row] = await db.select().from(media).where(eq(media.id, req.params.id));
    if (!row) throw new HttpError(404, "File not found");
    if (req.query.force !== "1") {
      const usages = await findUsages(row.url);
      if (usages.length) {
        throw new HttpError(409, `This file is used in ${usages.length} place(s). Remove it there first, or delete anyway.`, {
          usages,
        });
      }
    }
    await getStorage().remove(row.publicId, row.resourceType);
    await db.delete(media).where(eq(media.id, row.id));
    res.status(204).end();
  });

  return router;
}
