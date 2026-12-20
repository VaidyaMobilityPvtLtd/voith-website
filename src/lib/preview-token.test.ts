import { describe, expect, it } from "vitest";
import { signPreview, verifyPreview } from "./preview-token";

const SECRET = "test-preview-secret";
const NOW = 1_800_000_000_000; // ms
const FUTURE = Math.floor(NOW / 1000) + 600; // unix seconds

describe("verifyPreview", () => {
  it("accepts a valid signature", () => {
    const sig = signPreview("/impact", FUTURE, SECRET);
    expect(verifyPreview("/impact", String(FUTURE), sig, { secret: SECRET, now: NOW })).toBe(true);
  });

  it("rejects a bad signature", () => {
    const sig = signPreview("/impact", FUTURE, SECRET);
    const bad = (sig[0] === "a" ? "b" : "a") + sig.slice(1);
    expect(verifyPreview("/impact", String(FUTURE), bad, { secret: SECRET, now: NOW })).toBe(false);
    expect(verifyPreview("/impact", String(FUTURE), "not-hex", { secret: SECRET, now: NOW })).toBe(false);
    expect(
      verifyPreview("/impact", String(FUTURE), signPreview("/impact", FUTURE, "other"), {
        secret: SECRET,
        now: NOW,
      }),
    ).toBe(false);
    // Signature for a different path
    expect(verifyPreview("/people", String(FUTURE), sig, { secret: SECRET, now: NOW })).toBe(false);
  });

  it("rejects an expired link", () => {
    const past = Math.floor(NOW / 1000) - 1;
    const sig = signPreview("/impact", past, SECRET);
    expect(verifyPreview("/impact", String(past), sig, { secret: SECRET, now: NOW })).toBe(false);
  });

  it("rejects protocol-relative and absolute paths even when signed", () => {
    for (const path of ["//evil.com", "https://evil.com", "evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "/ /evil.com", "/x\\..\\/evil.com"]) {
      const sig = signPreview(path, FUTURE, SECRET);
      expect(verifyPreview(path, String(FUTURE), sig, { secret: SECRET, now: NOW })).toBe(false);
    }
  });

  it("accepts ordinary site paths, including anchors and query strings", () => {
    for (const path of ["/", "/impact", "/#global", "/milestones/benelli-morbidelli-signed", "/industries?tab=2"]) {
      const sig = signPreview(path, FUTURE, SECRET);
      expect(verifyPreview(path, String(FUTURE), sig, { secret: SECRET, now: NOW })).toBe(true);
    }
  });

  it("rejects when no secret is configured", () => {
    const sig = signPreview("/impact", FUTURE, SECRET);
    expect(verifyPreview("/impact", String(FUTURE), sig, { secret: "", now: NOW })).toBe(false);
  });
});
