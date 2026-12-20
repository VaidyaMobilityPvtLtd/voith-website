import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { config } from "../config.js";
import { db } from "../db/client.js";
import { inquiries } from "../db/schema.js";
import { HttpError } from "../middleware/error.js";
import { buildBundle } from "../services/bundle.js";
import { notifyNewInquiry } from "../services/mailer.js";

const InquiryBody = z.object({
  firstName: z.string().trim().min(1, "Please enter your first name").max(100),
  lastName: z.string().trim().max(100).optional().default(""),
  contact: z.string().trim().min(3, "Please enter an email or phone number").max(200),
  topic: z.string().trim().max(120).optional(),
  message: z.string().trim().min(2, "Please write a message").max(5000),
  /** Honeypot: real visitors never see or fill this. */
  website: z.string().optional(),
});

function tokenMatches(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function publicRouter() {
  const router = Router();

  router.get("/content", async (req, res) => {
    const token = req.get("x-preview-token");
    let mode: "published" | "draft" = "published";
    if (token !== undefined) {
      if (!tokenMatches(token, config.previewToken)) throw new HttpError(401, "Invalid preview token");
      mode = "draft";
    }
    res.set("Cache-Control", "no-store");
    res.json(await buildBundle(mode));
  });

  const inquiryLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many messages — please try again in a minute." },
  });

  router.post("/inquiries", inquiryLimiter, async (req, res) => {
    const body = InquiryBody.parse(req.body);
    if (body.website && body.website.trim()) {
      // Bot: pretend it worked.
      res.status(201).json({ ok: true });
      return;
    }
    const [row] = await db
      .insert(inquiries)
      .values({
        firstName: body.firstName,
        lastName: body.lastName,
        contact: body.contact,
        topic: body.topic || null,
        message: body.message,
        ip: req.ip ?? null,
        userAgent: req.get("user-agent")?.slice(0, 300) ?? null,
      })
      .returning();
    void notifyNewInquiry(row);
    res.status(201).json({ ok: true });
  });

  return router;
}
