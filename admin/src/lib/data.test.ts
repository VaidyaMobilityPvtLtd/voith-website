import { describe, expect, it } from "vitest";
import { compact, errorsUnder, getIn, issuesToErrors, moveItem, sameContent, setIn } from "./data";
import { slugify } from "./format";

describe("setIn / getIn", () => {
  it("sets nested values without mutating", () => {
    const a = { hero: { title: "A" }, items: [{ n: 1 }, { n: 2 }] };
    const b = setIn(a, "items.1.n", 5);
    expect(b.items[1].n).toBe(5);
    expect(a.items[1].n).toBe(2);
    expect(b.hero).toBe(a.hero);
    expect(getIn(b, "items.1.n")).toBe(5);
  });

  it("creates missing objects and arrays", () => {
    expect(setIn({}, "detail.stats.0.value", "9")).toEqual({ detail: { stats: [{ value: "9" }] } });
  });

  it("replaces the root for an empty path", () => {
    expect(setIn({ a: 1 }, "", { b: 2 })).toEqual({ b: 2 });
  });
});

describe("compact / sameContent", () => {
  it("ignores empty values but keeps 0 and false", () => {
    expect(compact({ a: "", b: [], c: {}, d: 0, e: false, f: [{ x: "" }] })).toEqual({ d: 0, e: false });
  });
  it("treats blank fields as no change", () => {
    expect(sameContent({ title: "A", sub: "" }, { title: "A" })).toBe(true);
    expect(sameContent({ title: "A" }, { title: "B" })).toBe(false);
  });
});

describe("errors", () => {
  const errors = issuesToErrors([
    { path: ["hero", "title"], message: "Title is required" },
    { path: ["items", "2", "name"], message: "Name is required" },
    { path: ["items", "2", "name"], message: "second message ignored" },
  ]);
  it("maps issue paths", () => {
    expect(errors).toEqual({ "hero.title": "Title is required", "items.2.name": "Name is required" });
  });
  it("counts errors under a path", () => {
    expect(errorsUnder(errors, "items")).toBe(1);
    expect(errorsUnder(errors, "items.2")).toBe(1);
    expect(errorsUnder(errors, "item")).toBe(0);
    expect(errorsUnder(errors, "hero")).toBe(1);
  });
});

it("moves items", () => {
  expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
});

it("slugifies like the server expects", () => {
  expect(slugify("United Traders Syndicate")).toBe("united-traders-syndicate");
  expect(slugify("  Ather Energy — Nepal!  ")).toBe("ather-energy-nepal");
  expect(slugify("Café & Bar")).toBe("cafe-and-bar");
});
