import supertest from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { insertEntry, loginAs, milestoneData, useTestDb } from "./helpers.js";

useTestDb();

const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);
const MB = 1024 * 1024;

describe("media library (local storage)", () => {
  it("uploads an image and records its size", async () => {
    const { agent } = await loginAs("editor");
    const res = await agent.post("/api/admin/media").attach("file", PNG_1x1, { filename: "Toyota Hero.png", contentType: "image/png" });
    expect(res.status).toBe(201);
    expect(res.body.media).toMatchObject({ kind: "image", width: 1, height: 1, provider: "local", name: "Toyota Hero.png" });
    expect(res.body.media.url).toMatch(/^http:\/\/api\.test\/uploads\/toyota-hero-[a-f0-9]{8}\.png$/);
  });

  it("rejects oversized images with 413 and unknown types with 415", async () => {
    const { agent } = await loginAs("editor");
    const big = await agent.post("/api/admin/media").attach("file", Buffer.alloc(16 * MB), { filename: "big.png", contentType: "image/png" });
    expect(big.status).toBe(413);
    expect(big.body.error).toContain("15 MB");
    const exe = await agent
      .post("/api/admin/media")
      .attach("file", Buffer.from("MZ"), { filename: "photo.jpg.exe", contentType: "application/x-msdownload" });
    expect(exe.status).toBe(415);
  });

  it("rejects files whose contents don't match their type, so nothing but media is ever served", async () => {
    const { agent } = await loginAs("editor");
    const script = await agent
      .post("/api/admin/media")
      .attach("file", Buffer.from("fetch('/api/admin/users')"), { filename: "x.js", contentType: "image/png" });
    expect(script.status).toBe(415);
    expect(script.body.error).toContain("doesn't look like");
    const page = await agent
      .post("/api/admin/media")
      .attach("file", Buffer.from("<html><script>alert(1)</script></html>"), { filename: "evil.html", contentType: "image/png" });
    expect(page.status).toBe(415);
    const svg = await agent
      .post("/api/admin/media")
      .attach("file", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), {
        filename: "logo.svg",
        contentType: "image/svg+xml",
      });
    expect(svg.status).toBe(415);
    expect(svg.body.error).toContain("SVG");
  });

  it("names a real image by its type, not by the uploaded name, and serves it sandboxed", async () => {
    const app = createApp();
    const { agent } = await loginAs("editor", app);
    const res = await agent.post("/api/admin/media").attach("file", PNG_1x1, { filename: "evil.html", contentType: "image/png" });
    expect(res.status).toBe(201);
    expect(res.body.media.url).toMatch(/\/uploads\/evil-[a-f0-9]{8}\.png$/);
    const served = await supertest(app).get(new URL(res.body.media.url).pathname);
    expect(served.status).toBe(200);
    expect(served.headers["content-type"]).toBe("image/png");
    expect(served.headers["content-security-policy"]).toContain("sandbox");
    expect(served.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("searches by name and filters by kind", async () => {
    const { agent } = await loginAs("editor");
    await agent.post("/api/admin/media").attach("file", PNG_1x1, { filename: "ather.png", contentType: "image/png" });
    await agent.post("/api/admin/media").attach("file", Buffer.from("%PDF-1.4"), { filename: "brochure.pdf", contentType: "application/pdf" });
    const q = await agent.get("/api/admin/media?q=ather");
    expect(q.body.items.map((m: { name: string }) => m.name)).toEqual(["ather.png"]);
    const files = await agent.get("/api/admin/media?kind=file");
    expect(files.body.total).toBe(1);
  });

  it("refuses to delete a file that content still uses, unless forced", async () => {
    const { agent } = await loginAs("editor");
    const up = await agent.post("/api/admin/media").attach("file", PNG_1x1, { filename: "hero.png", contentType: "image/png" });
    const url = up.body.media.url as string;
    await insertEntry("milestone", milestoneData("m", { heroImage: url }));
    const blocked = await agent.delete(`/api/admin/media/${up.body.media.id}`);
    expect(blocked.status).toBe(409);
    expect(blocked.body.usages).toEqual([expect.objectContaining({ type: "milestone", title: "Kathmandu to Kailash" })]);
    const forced = await agent.delete(`/api/admin/media/${up.body.media.id}?force=1`);
    expect(forced.status).toBe(204);
    const fileGone = await agent.get(new URL(url).pathname);
    expect(fileGone.status).toBe(404);
  });
});
