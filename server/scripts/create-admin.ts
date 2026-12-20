/**
 * Create an admin (or editor) account.
 *   npm run create-admin -- --email you@voith.com.np --name "Your Name" --password "at-least-10-chars" [--role editor]
 */
import { parseArgs } from "node:util";
import { closeDb, migrate } from "../src/db/client.js";
import { createUser } from "../src/services/users.js";

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    password: { type: "string" },
    role: { type: "string", default: "admin" },
  },
});

if (!values.email || !values.password) {
  console.error('Usage: npm run create-admin -- --email you@example.com --name "Name" --password "..." [--role editor]');
  process.exit(1);
}
const role = values.role === "editor" ? "editor" : "admin";

try {
  await migrate();
  const user = await createUser({
    email: values.email,
    name: values.name ?? values.email,
    password: values.password,
    role,
  });
  console.log(`Created ${user.role} ${user.email}`);
} catch (err) {
  console.error(`Could not create the user: ${(err as Error).message}`);
  process.exitCode = 1;
} finally {
  await closeDb();
}
