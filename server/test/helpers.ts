import supertest from "supertest";
import { afterAll, beforeEach } from "vitest";
import { createApp } from "../src/app.js";
import { db, pool } from "../src/db/client.js";
import { entries, type Role } from "../src/db/schema.js";
import { createUser } from "../src/services/users.js";

export const PASSWORD = "correct-horse-battery";

export async function resetDb() {
  await pool.query("truncate users, entries, revisions, media, inquiries restart identity cascade");
}

/** Truncate before each test; close the pool after the file. */
export function useTestDb() {
  beforeEach(resetDb);
  afterAll(async () => {
    await pool.end();
  });
}

let counter = 0;
export async function makeUser(role: Role = "admin", email?: string) {
  counter += 1;
  return createUser({ email: email ?? `${role}${counter}@voith.test`, name: `${role} ${counter}`, password: PASSWORD, role });
}

/** A supertest agent signed in as a new user of this role. */
export async function loginAs(role: Role = "admin", app = createApp()) {
  const user = await makeUser(role);
  const agent = supertest.agent(app);
  const res = await agent.post("/api/auth/login").send({ email: user.email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, user };
}

/** Insert an entry directly (e.g. the fixed sectors), optionally already published. */
export async function insertEntry(
  type: string,
  data: Record<string, unknown>,
  opts: { parentId?: string | null; published?: boolean; sortOrder?: number } = {},
) {
  const [row] = await db
    .insert(entries)
    .values({
      type,
      parentId: opts.parentId ?? null,
      sortOrder: opts.sortOrder ?? 0,
      draft: data,
      published: opts.published ? data : null,
      publishedAt: opts.published ? new Date() : null,
      dirty: !opts.published,
    })
    .returning();
  return row;
}

export const sectorData = (slug = "mobility") => ({
  slug,
  label: slug[0].toUpperCase() + slug.slice(1),
  letter: slug[0].toUpperCase(),
  color: "#C41A1A",
  title: "Moving Nepal forward",
  description: "Mobility portfolio",
  heroImage: "/timeline/homepage.jpg",
});

export const companyData = (slug = "united-traders-syndicate", extra: Record<string, unknown> = {}) => ({
  slug,
  name: "United Traders Syndicate",
  mark: "UTS",
  role: "Toyota · Est. 1967",
  description: "Flagship automotive company.",
  ...extra,
});

export const brandData = (slug = "toyota", extra: Record<string, unknown> = {}) => ({
  slug,
  name: "Toyota",
  mark: "TO",
  role: "Toyota Motor Corporation, Japan",
  description: "Nepal's most trusted automotive brand.",
  ...extra,
});

export const milestoneData = (slug = "kathmandu-to-kailash", extra: Record<string, unknown> = {}) => ({
  slug,
  title: "Kathmandu to Kailash",
  date: "2024",
  category: "Electric Mobility",
  description: "Nepal's first long-distance EV journey.",
  heroImage: "/timeline/2025-kailash.png",
  body: "## A journey\n\nText.",
  ...extra,
});
