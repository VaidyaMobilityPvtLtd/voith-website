import bcrypt from "bcryptjs";
import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client.js";
import { users, type Role, type User } from "../db/schema.js";
import { HttpError } from "../middleware/error.js";

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(200, "Password is too long");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254);

export const roleSchema = z.enum(["admin", "editor"]);

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

let dummyHash: string | undefined;
/** Spend the same time as a real check when the email is unknown. Always false. */
export async function dummyVerify(password: string): Promise<false> {
  dummyHash ??= await bcrypt.hash("voith-dummy-password", 12);
  await bcrypt.compare(password, dummyHash);
  return false;
}

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const [u] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
  return u;
}

export async function createUser(input: {
  email: string;
  name: string;
  password: string;
  role: Role;
}): Promise<User> {
  const email = emailSchema.parse(input.email);
  passwordSchema.parse(input.password);
  if (await findUserByEmail(email)) throw new HttpError(409, "A user with this email already exists");
  const [u] = await db
    .insert(users)
    .values({
      email,
      name: input.name.trim() || email,
      role: input.role,
      passwordHash: await hashPassword(input.password),
    })
    .returning();
  return u;
}

export async function countUsers(): Promise<number> {
  const [r] = await db.select({ n: count() }).from(users);
  return Number(r.n);
}

/** Admins other than `exceptId`. Used to protect the last admin. */
export async function otherAdminCount(exceptId: string): Promise<number> {
  const [r] = await db
    .select({ n: count() })
    .from(users)
    .where(and(eq(users.role, "admin"), ne(users.id, exceptId)));
  return Number(r.n);
}
