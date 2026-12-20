import { createHmac } from "node:crypto";
import supertest from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { db } from "../src/db/client.js";
import { inquiries } from "../src/db/schema.js";
import { brandData, companyData, insertEntry, loginAs, milestoneData, sectorData, useTestDb } from "./helpers.js";

useTestDb();

const inquiry = (extra: Record<string, unknown> = {}) => ({
  firstName: "Sita",
  lastName: "Sharma",
  contact: "sita@example.com",
  message: "We'd like to discuss a dealership in Pokhara.",
  ...extra,
});

describe("public content bundle", () => {
  it("is empty before anything is seeded, so the site uses its fallback", async () => {
    const res = await supertest(createApp()).get("/api/public/content");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({});
    expect(res.headers["cache-control"]).toBe("no-store");
  });

  it("leaves industries and milestones to the site's bundled content until any exist", async () => {
    const { agent } = await loginAs("editor");
    await agent.get("/api/admin/singletons/page-legal"); // opening a page creates its draft
    const res = await supertest(createApp()).get("/api/public/content");
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty("sectors");
    expect(res.body).not.toHaveProperty("milestones");
    const dash = await agent.get("/api/admin/dashboard");
    expect(dash.body.contentImported).toBe(false);
  });

  it("nests companies and brands in order and hides unpublished items", async () => {
    const s = await insertEntry("sector", sectorData(), { published: true });
    const c2 = await insertEntry("company", companyData("second"), { parentId: s.id, published: true, sortOrder: 1 });
    const c1 = await insertEntry("company", companyData("first"), { parentId: s.id, published: true, sortOrder: 0 });
    await insertEntry("company", companyData("hidden"), { parentId: s.id, published: false, sortOrder: 2 });
    await insertEntry("brand", brandData("toyota"), { parentId: c1.id, published: true });
    await insertEntry("brand", brandData("draft-brand"), { parentId: c2.id, published: false });
    await insertEntry("milestone", milestoneData(), { published: true });

    const res = await supertest(createApp()).get("/api/public/content");
    expect(res.body.sectors).toHaveLength(1);
    const brands = res.body.sectors[0].brands;
    expect(brands.map((b: { slug: string }) => b.slug)).toEqual(["first", "second"]);
    expect(brands[0].children.map((b: { slug: string }) => b.slug)).toEqual(["toyota"]);
    expect(brands[1]).not.toHaveProperty("children");
    expect(res.body.milestones).toHaveLength(1);
  });

  it("serves drafts only with the preview token", async () => {
    const { agent } = await loginAs("editor");
    const { body } = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData() });
    const pub = await agent.post(`/api/admin/entries/${body.entry.id}/publish`);
    await agent
      .put(`/api/admin/entries/${body.entry.id}`)
      .send({ data: milestoneData(undefined, { title: "Draft title" }), version: pub.body.entry.version });

    const app = createApp();
    const live = await supertest(app).get("/api/public/content");
    expect(live.body.milestones[0].title).toBe("Kathmandu to Kailash");
    const preview = await supertest(app).get("/api/public/content").set("X-Preview-Token", "test-preview-token");
    expect(preview.body.milestones[0].title).toBe("Draft title");
    const bad = await supertest(app).get("/api/public/content").set("X-Preview-Token", "guess");
    expect(bad.status).toBe(401);
  });
});

describe("contact inquiries", () => {
  it("stores a valid message and lists it for the admin", async () => {
    const app = createApp();
    const res = await supertest(app).post("/api/public/inquiries").send(inquiry({ topic: "Dealership" }));
    expect(res.status).toBe(201);
    const { agent } = await loginAs("editor", app);
    const list = await agent.get("/api/admin/inquiries");
    expect(list.body.items).toHaveLength(1);
    expect(list.body.counts.new).toBe(1);
    const read = await agent.patch(`/api/admin/inquiries/${list.body.items[0].id}`).send({ status: "read" });
    expect(read.body.inquiry.status).toBe("read");
  });

  it("finds messages by full name, and treats % and _ as plain text", async () => {
    const app = createApp();
    await supertest(app).post("/api/public/inquiries").send(inquiry({ firstName: "Sita", lastName: "Sharma" }));
    await supertest(app).post("/api/public/inquiries").send(inquiry({ firstName: "Ram", lastName: "Karki", message: "We want 50% off" }));
    const { agent } = await loginAs("editor", app);
    const byName = await agent.get("/api/admin/inquiries").query({ q: "sita sharma" });
    expect(byName.body.items.map((i: { firstName: string }) => i.firstName)).toEqual(["Sita"]);
    const literal = await agent.get("/api/admin/inquiries").query({ q: "50%" });
    expect(literal.body.items.map((i: { firstName: string }) => i.firstName)).toEqual(["Ram"]);
    const wildcard = await agent.get("/api/admin/inquiries").query({ q: "%" });
    expect(wildcard.body.items.map((i: { firstName: string }) => i.firstName)).toEqual(["Ram"]);
  });

  it("silently drops honeypot submissions", async () => {
    const res = await supertest(createApp()).post("/api/public/inquiries").send(inquiry({ website: "http://spam" }));
    expect(res.status).toBe(201);
    expect(await db.select().from(inquiries)).toHaveLength(0);
  });

  it("validates fields", async () => {
    const res = await supertest(createApp()).post("/api/public/inquiries").send(inquiry({ firstName: "", message: "" }));
    expect(res.status).toBe(400);
  });

  it("limits to 5 messages a minute per visitor", async () => {
    const app = createApp();
    for (let i = 0; i < 5; i++) {
      expect((await supertest(app).post("/api/public/inquiries").send(inquiry())).status).toBe(201);
    }
    const sixth = await supertest(app).post("/api/public/inquiries").send(inquiry());
    expect(sixth.status).toBe(429);
    expect(sixth.body.error).toMatch(/try again in a minute/);
  });
});

describe("preview links", () => {
  it("signs the path and expiry with the preview secret", async () => {
    const { agent } = await loginAs("editor");
    const res = await agent.get("/api/admin/preview-url?path=/industries/mobility");
    const url = new URL(res.body.url);
    expect(url.origin + url.pathname).toBe("http://site.test/api/draft");
    const path = url.searchParams.get("path")!;
    const exp = url.searchParams.get("exp")!;
    const expected = createHmac("sha256", "test-preview-secret").update(`${path}.${exp}`).digest("hex");
    expect(url.searchParams.get("sig")).toBe(expected);
    expect(Number(exp)).toBeGreaterThan(Date.now() / 1000);
    expect((await agent.get("/api/admin/preview-url?path=//evil.com")).status).toBe(400);
    for (const bad of ["/\t/evil.com", "/\\evil.com", "/ /evil.com"]) {
      expect((await agent.get("/api/admin/preview-url").query({ path: bad })).status).toBe(400);
    }
    expect((await agent.get("/api/admin/preview-url").query({ path: "/#global" })).status).toBe(200);
  });
});
