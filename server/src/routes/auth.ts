import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { users } from "../db/schema.js";
import { clearSession, publicUser, requireAuth, setSession } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import {
  dummyVerify,
  findUserByEmail,
  hashPassword,
  passwordSchema,
  verifyPassword,
} from "../services/users.js";

const LoginBody = z.object({
  email: z.string().trim().min(1, "Enter your email"),
  password: z.string().min(1, "Enter your password"),
});

const UpdateMeBody = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    currentPassword: z.string().optional(),
    newPassword: passwordSchema.optional(),
  })
  .refine((b) => !b.newPassword || b.currentPassword, {
    message: "Enter your current password to set a new one",
    path: ["currentPassword"],
  });

export function authRouter() {
  const router = Router();

  // Failed attempts only; 10 per 15 minutes per IP.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many sign-in attempts. Try again in 15 minutes." },
  });

  router.post("/login", loginLimiter, async (req, res) => {
    const { email, password } = LoginBody.parse(req.body);
    const user = await findUserByEmail(email);
    // Same message and similar timing whether or not the email exists.
    const ok = user ? await verifyPassword(password, user.passwordHash) : await dummyVerify(password);
    if (!user || !ok) throw new HttpError(401, "Invalid email or password");
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
    setSession(res, user);
    res.json({ user: publicUser(user) });
  });

  router.post("/logout", (_req, res) => {
    clearSession(res);
    res.json({ ok: true });
  });

  router.get("/me", requireAuth, async (req, res) => {
    const [user] = await db.select().from(users).where(eq(users.id, req.user!.id));
    res.json({ user: publicUser(user) });
  });

  router.patch("/me", requireAuth, async (req, res) => {
    const body = UpdateMeBody.parse(req.body);
    const [user] = await db.select().from(users).where(eq(users.id, req.user!.id));
    const patch: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
    if (body.name) patch.name = body.name;
    if (body.newPassword) {
      if (!(await verifyPassword(body.currentPassword ?? "", user.passwordHash))) {
        throw new HttpError(400, "Your current password is incorrect", { field: "currentPassword" });
      }
      patch.passwordHash = await hashPassword(body.newPassword);
      patch.sessionVersion = user.sessionVersion + 1; // signs out every other session
    }
    const [updated] = await db.update(users).set(patch).where(eq(users.id, user.id)).returning();
    if (body.newPassword) setSession(res, updated); // ...but keeps this one
    res.json({ user: publicUser(updated) });
  });

  return router;
}
