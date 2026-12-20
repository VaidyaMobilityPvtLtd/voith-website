import path from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

/** Migrate the test database once before the suite. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgres://voith:voith@localhost:5450/voith_cms_test";
  const pool = new pg.Pool({ connectionString: url });
  try {
    await pool.query("select 1");
  } catch (err) {
    throw new Error(
      `Test database unreachable at ${url}. Start it with "docker compose up -d" in the repo root.\n${err}`,
    );
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  await migrate(drizzle(pool), { migrationsFolder: path.join(here, "..", "drizzle") });
  await pool.end();
}
