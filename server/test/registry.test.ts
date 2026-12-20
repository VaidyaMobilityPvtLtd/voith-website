import { describe, expect, it } from "vitest";
import { buildFallbackBundle } from "../../src/lib/cms-fallback";
import { HOME_SECTION_KEYS as SITE_SECTION_KEYS, PAGE_KEYS } from "../../src/lib/cms-types";
import { contentTypes, getType } from "../src/content/registry.js";
import type { Field } from "../src/content/fields.js";
import { HOME_SECTION_KEYS } from "../src/content/types/pages.js";
import { compact, validateData } from "../src/content/validate.js";

type Json = Record<string, unknown>;
const bundle = buildFallbackBundle() as unknown as Json & {
  pages: Record<string, Json>;
  sectors: (Json & { brands: (Json & { children?: Json[] })[] })[];
  milestones: Json[];
};

/** Validate strictly and expect nothing to be dropped or changed. */
function expectRoundTrip(typeName: string, data: Json) {
  const parsed = validateData(getType(typeName), data);
  expect(parsed).toEqual(compact(data));
}

describe("content registry", () => {
  it("has unique type names", () => {
    const names = contentTypes.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("matches the site's landing section keys", () => {
    expect([...HOME_SECTION_KEYS]).toEqual(SITE_SECTION_KEYS);
  });

  it("gives every bundle part (and every page) exactly one singleton", () => {
    const paths = contentTypes.filter((t) => t.bundlePath).map((t) => t.bundlePath!.join("."));
    const expected = ["site", "home", "footprint", ...PAGE_KEYS.map((k) => `pages.${k}`)];
    expect(paths.sort()).toEqual(expected.sort());
  });

  it("only lists real fields in tabs, and every top-level field in a tab", () => {
    for (const t of contentTypes) {
      if (!t.tabs) continue;
      const names = t.fields.map((x) => x.name);
      const inTabs = t.tabs.flatMap((tab) => tab.fields);
      expect(inTabs.filter((n) => !names.includes(n)), t.name).toEqual([]);
      expect(names.filter((n) => !inTabs.includes(n)), t.name).toEqual([]);
    }
  });

  it("points itemLabel, uniqueBy and slug sources at real fields", () => {
    const check = (fields: Field[], where: string) => {
      const names = fields.map((x) => x.name);
      for (const field of fields) {
        if ("from" in field && field.from) expect(names, `${where}.${field.name}.from`).toContain(field.from);
        if (field.type === "list" && field.of !== "string") {
          const itemNames = field.of.map((x) => x.name);
          if (field.itemLabel) expect(itemNames, `${where}.${field.name}.itemLabel`).toContain(field.itemLabel);
          if (field.uniqueBy) expect(itemNames, `${where}.${field.name}.uniqueBy`).toContain(field.uniqueBy);
          check(field.of, `${where}.${field.name}`);
        }
        if (field.type === "group") check(field.fields, `${where}.${field.name}`);
      }
    };
    for (const t of contentTypes) check(t.fields, t.name);
  });
});

describe("today's site content fits the schemas exactly", () => {
  it("site, home and footprint", () => {
    expectRoundTrip("site", bundle.site as Json);
    expectRoundTrip("home", bundle.home as Json);
    expectRoundTrip("footprint", bundle.footprint as Json);
  });

  it.each(PAGE_KEYS)("page %s", (key) => {
    expectRoundTrip(`page-${key}`, bundle.pages[key]);
  });

  it("sectors, companies and brands", () => {
    for (const { brands, ...sector } of bundle.sectors) {
      expectRoundTrip("sector", sector);
      for (const { children, ...company } of brands) {
        expectRoundTrip("company", company);
        for (const brand of children ?? []) expectRoundTrip("brand", brand);
      }
    }
  });

  it("milestones", () => {
    for (const m of bundle.milestones) expectRoundTrip("milestone", { ...m, body: "## Story\n\nText." });
  });
});

describe("list rules", () => {
  it("rejects duplicate keys in a uniqueBy list", () => {
    const home = structuredClone(bundle.home) as { sections: { key: string; enabled: boolean }[] };
    home.sections[1].key = home.sections[0].key;
    expect(() => validateData(getType("home"), home)).toThrow(/used twice/);
  });

  it("requires every landing section to be listed", () => {
    const home = structuredClone(bundle.home) as { sections: unknown[] };
    home.sections.pop();
    expect(() => validateData(getType("home"), home)).toThrow(/at least 10/);
  });
});
