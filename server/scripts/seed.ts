/**
 * Import the website's current content (src/data + src/content/milestones/*.mdx)
 * into the database as published entries, and create the first admin account
 * from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD when there are no users yet.
 *
 *   npm run seed              # refuses if content already exists
 *   npm run seed -- --force   # replaces all content (users and media are kept)
 */
import { parseArgs } from "node:util";
import { closeDb, migrate } from "../src/db/client.js";
import { importBundle } from "../src/services/import.js";
import { countUsers, createUser } from "../src/services/users.js";
import { loadSiteBundle } from "./site-content.js";

const { values } = parseArgs({ options: { force: { type: "boolean", default: false } } });

try {
  await migrate();
  const bundle = loadSiteBundle();
  const result = await importBundle(bundle, { force: values.force });
  const parts = Object.entries(result.counts).map(([type, n]) => `${n} ${type}`);
  console.log(`Imported ${result.total} entries (${parts.join(", ")}).`);

  if ((await countUsers()) === 0) {
    const email = process.env.SEED_ADMIN_EMAIL;
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (email && password) {
      const user = await createUser({ email, name: "Administrator", password, role: "admin" });
      console.log(`Created admin ${user.email} (password is SEED_ADMIN_PASSWORD in server/.env).`);
    } else {
      console.log("No users yet. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in server/.env, or run npm run create-admin.");
    }
  }
} catch (err) {
  console.error((err as Error).message);
  process.exitCode = 1;
} finally {
  await closeDb();
}

