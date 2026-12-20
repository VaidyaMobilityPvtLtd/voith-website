import { createHmac } from "node:crypto";
import { Router } from "express";
import { and, count, desc, eq, ilike, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { config } from "../config.js";
import { db } from "../db/client.js";
import { entries, inquiries, media, users } from "../db/schema.js";
import { HttpError } from "../middleware/error.js";
import { summarize } from "../services/entries.js";
import { entriesRouter, schemasRouter, singletonsRouter } from "./entries.js";
import { mediaRouter } from "./media.js";
import { usersRouter } from "./users.js";
import { containsPattern } from "../lib/like.js";

const InquiryPatch = z.object({ status: z.enum(["new", "read", "archived"]) });

/** Signed, short-lived link that switches the site into draft preview mode. */
export function previewUrl(path: string, now = Date.now()) {
  // A site path only: no "//host", backslashes, spaces or control characters (browsers drop tabs from URLs).
  if (!/^\/(?![/\\])[^\s\\\u0000-\u001f\u007f]*$/.test(path)) throw new HttpError(400, "Preview path must be a path on the site, like /impact");
  const exp = Math.floor(now / 1000) + 600;
  const sig = createHmac("sha256", config.previewSecret).update(`${path}.${exp}`).digest("hex");
  const qs = new URLSearchParams({ path, exp: String(exp), sig });
  return `${config.siteUrl}/api/draft?${qs}`;
}

function inquiriesRouter() {
  const router = Router();

  router.get("/", async (req, res) => {
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const conditions = [];
    if (status === "new" || status === "read" || status === "archived") conditions.push(eq(inquiries.status, status));
    else conditions.push(ne(inquiries.status, "archived"));
    if (q) {
      const pattern = containsPattern(q);
      conditions.push(
        or(
          ilike(sql`concat_ws(' ', ${inquiries.firstName}, ${inquiries.lastName})`, pattern),
          ilike(inquiries.contact, pattern),
          ilike(inquiries.message, pattern),
        ),
      );
    }
    const items = await db
      .select()
      .from(inquiries)
      .where(and(...conditions))
      .orderBy(desc(inquiries.createdAt))
      .limit(200);
    const countRows = await db
      .select({ status: inquiries.status, n: count() })
      .from(inquiries)
      .groupBy(inquiries.status);
    const counts = { new: 0, read: 0, archived: 0 };
    for (const r of countRows) counts[r.status] = Number(r.n);
    res.json({ items, counts });
  });

  router.patch("/:id", async (req, res) => {
    const { status } = InquiryPatch.parse(req.body);
    const [row] = await db.update(inquiries).set({ status }).where(eq(inquiries.id, req.params.id)).returning();
    if (!row) throw new HttpError(404, "Message not found");
    res.json({ inquiry: row });
  });

  router.delete("/:id", async (req, res) => {
    const [row] = await db.delete(inquiries).where(eq(inquiries.id, req.params.id)).returning();
    if (!row) throw new HttpError(404, "Message not found");
    res.status(204).end();
  });

  return router;
}

export function adminRouter() {
  const router = Router();

  router.use("/schemas", schemasRouter());
  router.use("/singletons", singletonsRouter());
  router.use("/entries", entriesRouter());
  router.use("/media", mediaRouter());
  router.use("/inquiries", inquiriesRouter());
  router.use("/users", usersRouter());

  router.get("/preview-url", (req, res) => {
    const path = typeof req.query.path === "string" ? req.query.path : "/";
    res.json({ url: previewUrl(path) });
  });

  router.get("/dashboard", async (_req, res) => {
    const pendingRows = await db
      .select()
      .from(entries)
      .where(or(eq(entries.dirty, true), sql`${entries.published} is null`))
      .orderBy(desc(entries.updatedAt))
      .limit(25);
    const recentRows = await db
      .select({ e: entries, by: users.name })
      .from(entries)
      .leftJoin(users, eq(users.id, entries.updatedBy))
      .orderBy(desc(entries.updatedAt))
      .limit(8);
    const [[{ unread }], [{ files }], [{ people }], [{ total }], [{ sectors }]] = await Promise.all([
      db.select({ unread: count() }).from(inquiries).where(eq(inquiries.status, "new")),
      db.select({ files: count() }).from(media),
      db.select({ people: count() }).from(users),
      db.select({ total: count() }).from(entries),
      db.select({ sectors: count() }).from(entries).where(eq(entries.type, "sector")),
    ]);
    res.json({
      pending: pendingRows.map(summarize),
      recent: recentRows.map((r) => ({ ...summarize(r.e), updatedByName: r.by })),
      unreadInquiries: Number(unread),
      counts: { entries: Number(total), media: Number(files), users: Number(people) },
      // False until the site's content has been imported (npm run seed).
      contentImported: Number(sectors) > 0,
    });
  });

  return router;
}
