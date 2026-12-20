import { Router } from "express";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { users } from "../db/schema.js";
import { publicUser, requireRole, setSession } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import {
  createUser,
  hashPassword,
  otherAdminCount,
  passwordSchema,
  roleSchema,
} from "../services/users.js";

const CreateBody = z.object({
  name: z.string().trim().min(1, "Enter a name").max(120),
  email: z.string(),
  role: roleSchema,
  password: passwordSchema,
});

const UpdateBody = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  role: roleSchema.optional(),
  password: passwordSchema.optional(),
});

export function usersRouter() {
  const router = Router();
  router.use(requireRole("admin"));

  router.get("/", async (_req, res) => {
    const rows = await db.select().from(users).orderBy(asc(users.createdAt));
    res.json({ users: rows.map(publicUser) });
  });

  router.post("/", async (req, res) => {
    const body = CreateBody.parse(req.body);
    const user = await createUser(body);
    res.status(201).json({ user: publicUser(user) });
  });

  router.patch("/:id", async (req, res) => {
    const body = UpdateBody.parse(req.body);
    const [target] = await db.select().from(users).where(eq(users.id, req.params.id));
    if (!target) throw new HttpError(404, "User not found");
    if (body.role && body.role !== "admin" && target.role === "admin") {
      if (target.id === req.user!.id) throw new HttpError(400, "You can't remove your own admin role");
      if ((await otherAdminCount(target.id)) === 0) throw new HttpError(400, "There must be at least one admin");
    }
    const patch: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
    if (body.name) patch.name = body.name;
    if (body.role) patch.role = body.role;
    if (body.password) {
      patch.passwordHash = await hashPassword(body.password);
      patch.sessionVersion = target.sessionVersion + 1; // signs them out everywhere
    }
    const [updated] = await db.update(users).set(patch).where(eq(users.id, target.id)).returning();
    if (body.password && target.id === req.user!.id) setSession(res, updated);
    res.json({ user: publicUser(updated) });
  });

  router.delete("/:id", async (req, res) => {
    const [target] = await db.select().from(users).where(eq(users.id, req.params.id));
    if (!target) throw new HttpError(404, "User not found");
    if (target.id === req.user!.id) throw new HttpError(400, "You can't delete your own account");
    if (target.role === "admin" && (await otherAdminCount(target.id)) === 0) {
      throw new HttpError(400, "There must be at least one admin");
    }
    await db.delete(users).where(eq(users.id, target.id));
    res.status(204).end();
  });

  return router;
}
