import { afterEach, describe, expect, it, vi } from "vitest";
import { siteNotifier } from "../src/services/revalidate.js";
import { brandData, companyData, insertEntry, loginAs, milestoneData, sectorData, useTestDb } from "./helpers.js";

useTestDb();
afterEach(() => vi.restoreAllMocks());

describe("schemas", () => {
  it("lists content types without functions", async () => {
    const { agent } = await loginAs("editor");
    const res = await agent.get("/api/admin/schemas");
    expect(res.status).toBe(200);
    const names = res.body.types.map((t: { name: string }) => t.name);
    expect(names).toEqual(expect.arrayContaining(["sector", "company", "brand", "milestone"]));
  });
});

describe("drafts and publishing", () => {
  it("rejects unsafe values even in drafts", async () => {
    const { agent } = await loginAs("editor");
    const res = await agent
      .post("/api/admin/entries")
      .send({ type: "milestone", data: milestoneData("a", { heroImage: "javascript:alert(1)" }) });
    expect(res.status).toBe(400);
    expect(res.body.issues).toEqual(expect.arrayContaining([expect.objectContaining({ path: ["heroImage"] })]));
  });

  it("saves incomplete drafts but refuses to publish them", async () => {
    const { agent } = await loginAs("editor");
    const created = await agent.post("/api/admin/entries").send({ type: "milestone", data: { title: "Half done" } });
    expect(created.status).toBe(201);
    expect(created.body.entry.status).toBe("draft");
    const pub = await agent.post(`/api/admin/entries/${created.body.entry.id}/publish`);
    expect(pub.status).toBe(400);
    expect(pub.body.issues.map((i: { path: string[] }) => i.path[0])).toEqual(
      expect.arrayContaining(["slug", "date", "category", "description", "heroImage"]),
    );
  });

  it("publishes, records a revision, notifies the site, and tracks unpublished changes", async () => {
    const notify = vi.spyOn(siteNotifier, "notify");
    const { agent } = await loginAs("editor");
    const { body } = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData() });
    const id = body.entry.id;

    const pub = await agent.post(`/api/admin/entries/${id}/publish`);
    expect(pub.status).toBe(200);
    expect(pub.body.entry.status).toBe("published");
    expect(notify).toHaveBeenCalledTimes(1);

    const save = await agent
      .put(`/api/admin/entries/${id}`)
      .send({ data: milestoneData(undefined, { title: "New title" }), version: pub.body.entry.version });
    expect(save.status).toBe(200);
    expect(save.body.entry.status).toBe("changed");

    // Saving content identical to the live version is not a change.
    const back = await agent
      .put(`/api/admin/entries/${id}`)
      .send({ data: milestoneData(), version: save.body.entry.version });
    expect(back.body.entry.status).toBe("published");

    const revs = await agent.get(`/api/admin/entries/${id}/revisions`);
    expect(revs.body.revisions).toHaveLength(1);
  });

  it("discards draft changes back to the live version", async () => {
    const { agent } = await loginAs("editor");
    const { body } = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData() });
    const pub = await agent.post(`/api/admin/entries/${body.entry.id}/publish`);
    await agent
      .put(`/api/admin/entries/${body.entry.id}`)
      .send({ data: milestoneData(undefined, { title: "Oops" }), version: pub.body.entry.version });
    const discarded = await agent.post(`/api/admin/entries/${body.entry.id}/discard`);
    expect(discarded.body.entry.draft.title).toBe("Kathmandu to Kailash");
    expect(discarded.body.entry.status).toBe("published");
  });

  it("rejects a save based on a stale version", async () => {
    const { agent, user } = await loginAs("editor");
    const { body } = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData() });
    const v = body.entry.version;
    await agent.put(`/api/admin/entries/${body.entry.id}`).send({ data: milestoneData(undefined, { date: "2025" }), version: v });
    const stale = await agent
      .put(`/api/admin/entries/${body.entry.id}`)
      .send({ data: milestoneData(undefined, { date: "2026" }), version: v });
    expect(stale.status).toBe(409);
    expect(stale.body).toMatchObject({ code: "version_conflict", updatedBy: user.name });
  });

  it("restores an old version into the draft", async () => {
    const { agent } = await loginAs("editor");
    const { body } = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData() });
    const id = body.entry.id;
    const p1 = await agent.post(`/api/admin/entries/${id}/publish`);
    const s = await agent
      .put(`/api/admin/entries/${id}`)
      .send({ data: milestoneData(undefined, { title: "Second" }), version: p1.body.entry.version });
    expect(s.status).toBe(200);
    await agent.post(`/api/admin/entries/${id}/publish`);
    const revs = await agent.get(`/api/admin/entries/${id}/revisions`);
    const oldest = revs.body.revisions[revs.body.revisions.length - 1];
    const restored = await agent.post(`/api/admin/entries/${id}/revisions/${oldest.id}/restore`);
    expect(restored.body.entry.draft.title).toBe("Kathmandu to Kailash");
    expect(restored.body.entry.status).toBe("changed");
  });
});

describe("two people editing the same item", () => {
  it("refuses to publish when the draft changed since you opened it", async () => {
    const { agent } = await loginAs("editor");
    const { body } = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData() });
    const id = body.entry.id;
    const opened = body.entry.version;
    // Someone else saves first.
    await agent.put(`/api/admin/entries/${id}`).send({ data: milestoneData(undefined, { title: "Their title" }), version: opened });
    const stale = await agent.post(`/api/admin/entries/${id}/publish`).send({ version: opened });
    expect(stale.status).toBe(409);
    expect(stale.body.code).toBe("version_conflict");
    const live = await agent.get(`/api/admin/entries/${id}`);
    expect(live.body.entry.publishedAt).toBeNull();
  });

  it("refuses to discard or restore over changes made since you opened it", async () => {
    const { agent } = await loginAs("editor");
    const { body } = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData() });
    const id = body.entry.id;
    const p = await agent.post(`/api/admin/entries/${id}/publish`).send({ version: body.entry.version });
    const opened = p.body.entry.version;
    await agent.put(`/api/admin/entries/${id}`).send({ data: milestoneData(undefined, { title: "New" }), version: opened });
    expect((await agent.post(`/api/admin/entries/${id}/discard`).send({ version: opened })).status).toBe(409);
    const revs = await agent.get(`/api/admin/entries/${id}/revisions`);
    const restore = await agent.post(`/api/admin/entries/${id}/revisions/${revs.body.revisions[0].id}/restore`).send({ version: opened });
    expect(restore.status).toBe(409);
  });

  it("lets only one of two simultaneous saves of the same version through", async () => {
    const { agent } = await loginAs("editor");
    const { body } = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData() });
    const id = body.entry.id;
    const v = body.entry.version;
    const [a, b] = await Promise.all([
      agent.put(`/api/admin/entries/${id}`).send({ data: milestoneData(undefined, { title: "A" }), version: v }),
      agent.put(`/api/admin/entries/${id}`).send({ data: milestoneData(undefined, { title: "B" }), version: v }),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
  });

  it("creates a single page only once, even when two people open it at the same moment", async () => {
    const { agent } = await loginAs("editor");
    const [a, b] = await Promise.all([
      agent.get("/api/admin/singletons/page-legal"),
      agent.get("/api/admin/singletons/page-legal"),
    ]);
    expect(a.body.entry.id).toBe(b.body.entry.id);
  });
});

describe("slugs, structure and ordering", () => {
  it("won't restore or publish an old version whose URL slug is now used by another entry", async () => {
    const { agent } = await loginAs("editor");
    const first = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData("foo") });
    const id = first.body.entry.id;
    const p1 = await agent.post(`/api/admin/entries/${id}/publish`).send({ version: first.body.entry.version });
    const renamed = await agent.put(`/api/admin/entries/${id}`).send({ data: milestoneData("bar"), version: p1.body.entry.version });
    await agent.post(`/api/admin/entries/${id}/publish`).send({ version: renamed.body.entry.version });
    const second = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData("foo") });
    expect(second.status).toBe(201);
    const revs = await agent.get(`/api/admin/entries/${id}/revisions`);
    const original = revs.body.revisions[revs.body.revisions.length - 1];
    const restore = await agent.post(`/api/admin/entries/${id}/revisions/${original.id}/restore`);
    expect(restore.status).toBe(409);
    expect(restore.body.field).toBe("slug");
  });


  it("rejects duplicate sibling slugs and invalid slugs", async () => {
    const { agent } = await loginAs("editor");
    await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData("same") });
    const dup = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData("same") });
    expect(dup.status).toBe(409);
    expect(dup.body.field).toBe("slug");
    const bad = await agent.post("/api/admin/entries").send({ type: "milestone", data: milestoneData("Not A Slug") });
    expect(bad.status).toBe(400);
  });

  it("allows the same slug under different parents", async () => {
    const { agent } = await loginAs("editor");
    const s1 = await insertEntry("sector", sectorData("mobility"), { published: true });
    const s2 = await insertEntry("sector", sectorData("construction"), { published: true });
    const a = await agent.post("/api/admin/entries").send({ type: "company", parentId: s1.id, data: companyData("same") });
    const b = await agent.post("/api/admin/entries").send({ type: "company", parentId: s2.id, data: companyData("same") });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
  });

  it("keeps the four sectors fixed", async () => {
    const { agent } = await loginAs("admin");
    const create = await agent.post("/api/admin/entries").send({ type: "sector", data: sectorData("new") });
    expect(create.status).toBe(400);
    const s = await insertEntry("sector", sectorData(), { published: true });
    expect((await agent.delete(`/api/admin/entries/${s.id}`)).status).toBe(400);
    const rename = await agent.put(`/api/admin/entries/${s.id}`).send({ data: sectorData("renamed") });
    expect(rename.status).toBe(400);
  });

  it("requires a parent of the right type", async () => {
    const { agent } = await loginAs("editor");
    const none = await agent.post("/api/admin/entries").send({ type: "brand", data: brandData() });
    expect(none.status).toBe(400);
    const s = await insertEntry("sector", sectorData(), { published: true });
    const wrong = await agent.post("/api/admin/entries").send({ type: "brand", parentId: s.id, data: brandData() });
    expect(wrong.status).toBe(400);
  });

  it("deletes a company together with its brands", async () => {
    const { agent } = await loginAs("editor");
    const s = await insertEntry("sector", sectorData(), { published: true });
    const c = await insertEntry("company", companyData(), { parentId: s.id, published: true });
    await insertEntry("brand", brandData("toyota"), { parentId: c.id, published: true });
    await insertEntry("brand", brandData("keeway"), { parentId: c.id, published: true });
    const res = await agent.delete(`/api/admin/entries/${c.id}`);
    expect(res.body).toEqual({ deleted: 3 });
    const left = await agent.get("/api/admin/entries?type=brand");
    expect(left.body.entries).toHaveLength(0);
  });

  it("duplicates a company with its brands as unpublished copies", async () => {
    const { agent } = await loginAs("editor");
    const s = await insertEntry("sector", sectorData(), { published: true });
    const c = await insertEntry("company", companyData("uts"), { parentId: s.id, published: true });
    await insertEntry("brand", brandData("toyota"), { parentId: c.id, published: true });
    const res = await agent.post(`/api/admin/entries/${c.id}/duplicate`);
    expect(res.status).toBe(201);
    expect(res.body.entry).toMatchObject({ slug: "uts-copy", status: "draft", title: "United Traders Syndicate (copy)" });
    const kids = await agent.get(`/api/admin/entries?type=brand&parent=${res.body.entry.id}`);
    expect(kids.body.entries).toHaveLength(1);
    expect(kids.body.entries[0].status).toBe("draft");
  });

  it("reorders siblings and refuses mixed lists", async () => {
    const notify = vi.spyOn(siteNotifier, "notify");
    const { agent } = await loginAs("editor");
    const a = await insertEntry("milestone", milestoneData("a"), { sortOrder: 0, published: true });
    const b = await insertEntry("milestone", milestoneData("b"), { sortOrder: 1, published: true });
    const c = await insertEntry("milestone", milestoneData("c"), { sortOrder: 2, published: true });
    const res = await agent.post("/api/admin/entries/reorder").send({ ids: [c.id, a.id, b.id] });
    expect(res.status).toBe(200);
    const list = await agent.get("/api/admin/entries?type=milestone");
    expect(list.body.entries.map((e: { slug: string }) => e.slug)).toEqual(["c", "a", "b"]);
    expect(notify).toHaveBeenCalled();
    const s = await insertEntry("sector", sectorData(), { published: true });
    const mixed = await agent.post("/api/admin/entries/reorder").send({ ids: [a.id, s.id] });
    expect(mixed.status).toBe(400);
  });

  it("returns 404 for unknown types and ids", async () => {
    const { agent } = await loginAs("editor");
    expect((await agent.get("/api/admin/entries?type=nope")).status).toBe(404);
    expect((await agent.get("/api/admin/entries/not-a-uuid")).status).toBe(404);
    expect((await agent.get("/api/admin/entries/00000000-0000-0000-0000-000000000000")).status).toBe(404);
  });
});
