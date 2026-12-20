import { closeDb, migrate } from "./client.js";

await migrate();
console.log("Migrations applied.");
await closeDb();
