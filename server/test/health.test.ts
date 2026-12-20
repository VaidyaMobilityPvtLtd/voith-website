import supertest from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { useTestDb } from "./helpers.js";

useTestDb();

describe("health", () => {
  it("reports the database is up", async () => {
    const res = await supertest(createApp()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, db: "up" });
  });

  it("returns JSON 404 for unknown routes", async () => {
    const res = await supertest(createApp()).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Not found" });
  });
});
