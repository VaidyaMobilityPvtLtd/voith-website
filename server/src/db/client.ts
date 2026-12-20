import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate as runMigrations } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { config, serverRoot } from "../config.js";
import * as schema from "./schema.js";

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });

export const db = drizzle(pool, { schema });
export type Db = typeof db;

/** Apply SQL migrations from server/drizzle. Safe to run on every boot. */
export async function migrate(): Promise<void> {
  await runMigrations(db, { migrationsFolder: path.join(serverRoot, "drizzle") });
}

export async function pingDb(): Promise<boolean> {
  try {
    await pool.query("select 1");
    return true;
  } catch {
    return false;
  }
}

export async function closeDb(): Promise<void> {
  await pool.end();
}
