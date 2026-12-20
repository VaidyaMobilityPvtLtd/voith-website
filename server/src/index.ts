import { createApp } from "./app.js";
import { config } from "./config.js";
import { closeDb, migrate } from "./db/client.js";
import { getStorage } from "./services/storage.js";

try {
  await migrate();
} catch (err) {
  console.error(
    `Could not reach PostgreSQL at ${config.databaseUrl.replace(/\/\/[^@]*@/, "//***@")}.\n` +
      `Start it with "docker compose up -d" in the repo root.\n`,
    err,
  );
  process.exit(1);
}

const server = createApp().listen(config.port, () => {
  console.log(`VOITH CMS API listening on ${config.publicUrl}`);
  console.log(`  admin origin(s): ${config.adminOrigins.join(", ")}`);
  console.log(`  site: ${config.siteUrl}`);
  console.log(
    `  media storage: ${getStorage().kind}${getStorage().kind === "local" ? " (set CLOUDINARY_* to use Cloudinary)" : ""}`,
  );
});

async function shutdown() {
  server.close();
  await closeDb();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
