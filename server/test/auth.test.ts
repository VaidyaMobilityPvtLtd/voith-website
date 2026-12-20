import supertest from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { PASSWORD, loginAs, makeUser, useTestDb } from "./helpers.js";

useTestDb();

describe("login", () => {
  it("rejects a wrong password and an unknown email with the same message", async () => {
    const user = await makeUser("editor");
    const app = createApp();
    const wrong = await supertest(app).post("/api/auth/login").send({ email: user.email, password: "nope-nope-nope" });
    const unknown = await supertest(app).post("/api/auth/login").send({ email: "ghost@voith.test", password: PASSWORD });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual({ error: "Invalid email or password" });
    expect(unknown.body).toEqual(wrong.body);
  });

  it("sets an httpOnly session cookie and serves /me", async () => {
    const user = await makeUser("editor");
    const agent = supertest.agent(createApp());
    const res = await agent.post("/api/auth/login").send({ email: user.email.toUpperCase(), password: PASSWORD });
    expect(res.status).toBe(200);
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toContain("voith_session=");
    expect(cookie).toContain("HttpOnly");
    const me = await agent.get("/api/auth/me");
    expect(me.body.user).toMatchObject({ email: user.email, role: "editor" });
    expect(me.body.user).not.toHaveProperty("passwordHash");
  });

  it("requires a session for /me and admin routes", async () => {
    const app = createApp();
    expect((await supertest(app).get("/api/auth/me")).status).toBe(401);
    expect((await supertest(app).get("/api/admin/schemas")).status).toBe(401);
  });

  it("logout clears the session", async () => {
    const { agent } = await loginAs("editor");
    await agent.post("/api/auth/logout");
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });

  it("limits repeated failed sign-ins", async () => {
    const user = await makeUser("editor");
    const app = createApp();
    for (let i = 0; i < 10; i++) {
      await supertest(app).post("/api/auth/login").send({ email: user.email, password: "wrong-password-x" });
    }
    const res = await supertest(app).post("/api/auth/login").send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(429);
  });
});

describe("users (admin only)", () => {
  it("forbids editors", async () => {
    const { agent } = await loginAs("editor");
    expect((await agent.get("/api/admin/users")).status).toBe(403);
  });

  it("creates users, rejecting short passwords and duplicate emails", async () => {
    const { agent } = await loginAs("admin");
    const short = await agent.post("/api/admin/users").send({ name: "A", email: "a@voith.test", role: "editor", password: "short" });
    expect(short.status).toBe(400);
    const ok = await agent
      .post("/api/admin/users")
      .send({ name: "Asha", email: "Asha@voith.test", role: "editor", password: "long-enough-pass" });
    expect(ok.status).toBe(201);
    expect(ok.body.user.email).toBe("asha@voith.test");
    const dup = await agent
      .post("/api/admin/users")
      .send({ name: "Asha", email: "asha@voith.test", role: "editor", password: "long-enough-pass" });
    expect(dup.status).toBe(409);
  });

  it("protects yourself and the last admin", async () => {
    const { agent, user } = await loginAs("admin");
    expect((await agent.delete(`/api/admin/users/${user.id}`)).status).toBe(400);
    expect((await agent.patch(`/api/admin/users/${user.id}`).send({ role: "editor" })).status).toBe(400);
    const other = await makeUser("admin");
    expect((await agent.patch(`/api/admin/users/${other.id}`).send({ role: "editor" })).status).toBe(200);
  });

  it("lets a signed-in user change their own password", async () => {
    const { agent, user } = await loginAs("editor");
    const bad = await agent.patch("/api/auth/me").send({ currentPassword: "wrong", newPassword: "a-new-password-1" });
    expect(bad.status).toBe(400);
    const ok = await agent.patch("/api/auth/me").send({ currentPassword: PASSWORD, newPassword: "a-new-password-1" });
    expect(ok.status).toBe(200);
    const relog = await supertest(createApp())
      .post("/api/auth/login")
      .send({ email: user.email, password: "a-new-password-1" });
    expect(relog.status).toBe(200);
  });
});

describe("sessions end when they should", () => {
  it("a password change signs out every other session but keeps this one", async () => {
    const app = createApp();
    const { agent, user } = await loginAs("editor", app);
    const other = supertest.agent(app);
    expect((await other.post("/api/auth/login").send({ email: user.email, password: PASSWORD })).status).toBe(200);
    const ok = await agent.patch("/api/auth/me").send({ currentPassword: PASSWORD, newPassword: "a-new-password-1" });
    expect(ok.status).toBe(200);
    expect((await agent.get("/api/auth/me")).status).toBe(200);
    expect((await other.get("/api/auth/me")).status).toBe(401);
  });

  it("an admin setting someone's password signs that person out", async () => {
    const app = createApp();
    const { agent: admin } = await loginAs("admin", app);
    const { agent: editor, user } = await loginAs("editor", app);
    const reset = await admin.patch(`/api/admin/users/${user.id}`).send({ password: "reset-password-123" });
    expect(reset.status).toBe(200);
    expect((await editor.get("/api/auth/me")).status).toBe(401);
  });
});

describe("requests from other websites", () => {
  it("refuses changes sent from a page that isn't the admin", async () => {
    const app = createApp();
    const { agent, user } = await loginAs("admin", app);
    const evil = await agent.post("/api/admin/users").set("Origin", "https://evil.example").send({
      email: "intruder@evil.example",
      name: "Intruder",
      password: "intruder-password-1",
      role: "admin",
    });
    expect(evil.status).toBe(403);
    const crossSite = await agent.patch("/api/auth/me").set("Sec-Fetch-Site", "cross-site").send({ name: "Hacked" });
    expect(crossSite.status).toBe(403);
    const login = await supertest(app)
      .post("/api/auth/login")
      .set("Origin", "https://evil.example")
      .send({ email: user.email, password: PASSWORD });
    expect(login.status).toBe(403);
  });

  it("allows the admin's own origin, reads from anywhere, and tools that send no origin", async () => {
    const app = createApp();
    const { agent } = await loginAs("admin", app);
    expect((await agent.patch("/api/auth/me").set("Origin", "http://admin.test").send({ name: "Renamed" })).status).toBe(200);
    expect((await agent.get("/api/auth/me").set("Origin", "https://evil.example")).status).toBe(200);
    expect((await agent.patch("/api/auth/me").send({ name: "Again" })).status).toBe(200);
  });
});
