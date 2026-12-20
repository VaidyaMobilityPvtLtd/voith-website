import { describe, expect, it, vi } from "vitest";
import { buildFallbackBundle } from "./cms-fallback";
import { loadBundle, mergeWithFallback } from "./cms-load";
import { HOME_SECTION_KEYS } from "./cms-types";

const BASE = "http://cms.test";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("buildFallbackBundle", () => {
  it("enables all ten home sections in order", () => {
    const bundle = buildFallbackBundle();
    expect(bundle.home.sections.map((s) => s.key)).toEqual([...HOME_SECTION_KEYS]);
    expect(bundle.home.sections.every((s) => s.enabled)).toBe(true);
  });

  it("is plain JSON data", () => {
    const bundle = buildFallbackBundle();
    expect(JSON.parse(JSON.stringify(bundle))).toEqual(bundle);
  });
});

describe("loadBundle", () => {
  it("returns the fallback when no base URL is set, without fetching", async () => {
    const fetchImpl = vi.fn();
    const bundle = await loadBundle(fetchImpl, { warn: () => {} });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(bundle).toEqual(buildFallbackBundle());
  });

  it("returns the fallback when fetch rejects, with one warning", async () => {
    const warn = vi.fn();
    const fetchImpl = vi.fn().mockRejectedValue(new Error("ECONNREFUSED"));
    const bundle = await loadBundle(fetchImpl, { baseUrl: BASE, warn });
    expect(bundle).toEqual(buildFallbackBundle());
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("returns the fallback after the timeout when fetch never resolves", async () => {
    const warn = vi.fn();
    const fetchImpl = vi.fn(() => new Promise<Response>(() => {}));
    const started = Date.now();
    const bundle = await loadBundle(fetchImpl, {
      baseUrl: BASE,
      timeoutMs: 50,
      warn,
    });
    expect(Date.now() - started).toBeLessThan(2000);
    expect(bundle).toEqual(buildFallbackBundle());
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("returns the fallback on a non-2xx response", async () => {
    const warn = vi.fn();
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ error: "x" }, 500));
    const bundle = await loadBundle(fetchImpl, { baseUrl: BASE, warn });
    expect(bundle).toEqual(buildFallbackBundle());
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("uses the fallback home when `home` is missing but keeps the API's site", async () => {
    const warn = vi.fn();
    const api = buildFallbackBundle() as unknown as Record<string, unknown>;
    const site = {
      ...(api.site as Record<string, unknown>),
      companyFullName: "API Company Name",
    };
    const rest: Record<string, unknown> = { ...api, site };
    delete rest.home;
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(rest));

    const bundle = await loadBundle(fetchImpl, { baseUrl: BASE, warn });

    expect(bundle.site.companyFullName).toBe("API Company Name");
    expect(bundle.home).toEqual(buildFallbackBundle().home);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("home");
  });

  it("requests the content endpoint with cache tags, or no-store + token in draft", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(buildFallbackBundle()));
    await loadBundle(fetchImpl, {
      baseUrl: `${BASE}/`,
      init: { next: { tags: ["cms"], revalidate: 3600 } },
      warn: () => {},
    });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(`${BASE}/api/public/content`);
    expect(init.next).toEqual({ tags: ["cms"], revalidate: 3600 });

    await loadBundle(fetchImpl, {
      baseUrl: BASE,
      draft: true,
      previewToken: "tok",
      warn: () => {},
    });
    const [, draftInit] = fetchImpl.mock.calls[1];
    expect(draftInit.cache).toBe("no-store");
    expect(draftInit.headers).toEqual({ "X-Preview-Token": "tok" });
  });
});

describe("mergeWithFallback", () => {
  it("fills strings and arrays the API dropped, without inventing optional objects", () => {
    const fallback = buildFallbackBundle();
    const api = JSON.parse(JSON.stringify(fallback));
    delete api.home.hero.lead; // compacted empty string
    delete api.site.values; // compacted empty array
    const brand = api.sectors[0].brands.find(
      (b: { detail?: unknown }) => b.detail === undefined,
    );

    const merged = mergeWithFallback(api, fallback);

    expect(merged.home.hero.lead).toBe("");
    expect(merged.site.values).toEqual([]);
    if (brand) {
      const out = merged.sectors[0].brands.find((b) => b.slug === brand.slug);
      expect(out?.detail).toBeUndefined();
    }
  });
});
