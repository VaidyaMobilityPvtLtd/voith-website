import { describe, expect, it } from "vitest";
import { f } from "../src/content/fields.js";
import { buildSchema, compact, emptyValue } from "../src/content/validate.js";

const fields = [
  f.text("title", "Title", { required: true }),
  f.list("tags", "Tags", "string"),
  f.list("stats", "Stats", [f.text("value", "Value", { required: true }), f.text("label", "Label")]),
  f.url("href", "Link"),
  f.color("color", "Colour"),
  f.slug("slug", "Slug"),
  f.group("cta", "CTA", [f.text("label", "Label"), f.list("items", "Items", "string")]),
];
const schema = buildSchema(fields);

function issuePaths(input: unknown, s = schema) {
  const r = s.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
}

describe("buildSchema", () => {
  it("requires required text", () => {
    expect(issuePaths({ slug: "a" })).toContain("title");
    expect(issuePaths({ title: "  ", slug: "a" })).toContain("title");
  });

  it("allows missing required fields in draft mode but still checks types", () => {
    const loose = buildSchema(fields, { enforceRequired: false });
    expect(issuePaths({}, loose)).toEqual([]);
    expect(issuePaths({ href: "javascript:alert(1)" }, loose)).toContain("href");
  });

  it("rejects numbers in a string list", () => {
    expect(issuePaths({ title: "x", slug: "a", tags: ["a", 3] })).toContain("tags.1");
  });

  it("reports nested list item paths", () => {
    expect(issuePaths({ title: "x", slug: "a", stats: [{ value: "1" }, { label: "no value" }] })).toContain(
      "stats.1.value",
    );
  });

  it("accepts relative and https links, rejects unsafe ones", () => {
    for (const ok of ["/industries", "/", "#history", "https://toyota.com.np", "mailto:a@b.c", "tel:+977"]) {
      expect(issuePaths({ title: "x", slug: "a", href: ok })).toEqual([]);
    }
    for (const bad of ["javascript:alert(1)", "//evil.com", "data:text/html,x", "ftp://x"]) {
      expect(issuePaths({ title: "x", slug: "a", href: bad })).toContain("href");
    }
  });

  it("accepts only images the website can display", () => {
    const img = buildSchema([f.image("photo", "Photo")]);
    for (const ok of ["/hero.jpg", "https://res.cloudinary.com/demo/image/upload/x.jpg", "http://api.test/uploads/x-1a2b3c4d.png", ""]) {
      expect(issuePaths({ photo: ok }, img)).toEqual([]);
    }
    for (const bad of ["https://example.com/x.jpg", "http://api.test/elsewhere/x.png", "//evil.com/x.png", "javascript:x"]) {
      expect(issuePaths({ photo: bad }, img)).toEqual(["photo"]);
    }
  });

  it("validates colours and slugs", () => {
    expect(issuePaths({ title: "x", slug: "a", color: "#C41A1A" })).toEqual([]);
    expect(issuePaths({ title: "x", slug: "a", color: "red;" })).toContain("color");
    expect(issuePaths({ title: "x", slug: "Bad Slug" })).toContain("slug");
    expect(issuePaths({ title: "x", slug: "united-traders-syndicate" })).toEqual([]);
  });

  it("strips unknown keys", () => {
    const out = schema.parse({ title: "x", slug: "a", extra: 1 });
    expect(out).not.toHaveProperty("extra");
  });
});

describe("compact", () => {
  it("drops empty values but keeps 0 and false", () => {
    expect(compact({ a: "", b: [], c: { d: undefined }, e: 0, f: false, g: [{}], h: [{ x: "" }, { x: "y" }] })).toEqual({
      e: 0,
      f: false,
      h: [{ x: "y" }],
    });
  });
});

describe("emptyValue", () => {
  it("builds blank nested values", () => {
    expect(emptyValue(fields)).toEqual({
      title: "",
      tags: [],
      stats: [],
      href: "",
      color: "",
      slug: "",
      cta: { label: "", items: [] },
    });
  });
});
