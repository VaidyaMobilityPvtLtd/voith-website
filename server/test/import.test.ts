import supertest from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { compact } from "../src/content/validate.js";
import { db } from "../src/db/client.js";
import { entries, revisions } from "../src/db/schema.js";
import { buildBundle } from "../src/services/bundle.js";
import { importBundle } from "../src/services/import.js";
import { loadSiteBundle } from "../scripts/site-content.js";
import { getOrCreateSingleton } from "../src/services/entries.js";
import { useTestDb } from "./helpers.js";

useTestDb();

describe("importing the website's content", () => {
  it("round-trips: the public bundle equals the site's own content", async () => {
    const site = loadSiteBundle();
    const result = await importBundle(site);
    expect(result.counts).toMatchObject({ site: 1, home: 1, footprint: 1, sector: 4, milestone: 5 });

    const published = await buildBundle("published");
    expect(published).toEqual(compact(site));

    const res = await supertest(createApp()).get("/api/public/content");
    expect(res.status).toBe(200);
    expect(res.body).toEqual(compact(site));
  });

  it("reads milestone articles from the MDX files", () => {
    const site = loadSiteBundle() as { milestones: { slug: string; body: string }[] };
    for (const m of site.milestones) expect(m.body.length, m.slug).toBeGreaterThan(100);
  });

  it("stores everything as published, with a first history snapshot", async () => {
    const { total } = await importBundle(loadSiteBundle());
    const rows = await db.select().from(entries);
    expect(rows).toHaveLength(total);
    expect(rows.every((r) => r.published !== null && !r.dirty)).toBe(true);
    expect(await db.select().from(revisions)).toHaveLength(total);
  });

  it("refuses to import over existing content unless forced", async () => {
    const { total } = await importBundle(loadSiteBundle());
    await expect(importBundle(loadSiteBundle())).rejects.toMatchObject({ status: 409 });
    await importBundle(loadSiteBundle(), { force: true });
    expect(await db.select().from(entries)).toHaveLength(total);
  });

  it("imports without --force when nothing has ever been published (e.g. the admin was opened first)", async () => {
    await getOrCreateSingleton("page-legal", null);
    const { total } = await importBundle(loadSiteBundle());
    expect(await db.select().from(entries)).toHaveLength(total);
  });

  it("changes nothing and lists every problem when content is invalid", async () => {
    const site = loadSiteBundle() as { site: Record<string, unknown>; sectors: Record<string, unknown>[] };
    site.site.navLogo = "javascript:alert(1)";
    site.sectors[0].color = "red";
    const err = await importBundle(site).catch((e) => e);
    expect(err.status).toBe(400);
    expect(err.message).toMatch(/Site settings → navLogo/);
    expect(err.message).toMatch(/Sector mobility → color/);
    expect(await db.select().from(entries)).toHaveLength(0);
  });
});
