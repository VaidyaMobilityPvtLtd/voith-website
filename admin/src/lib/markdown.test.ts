import { describe, expect, it } from "vitest";
import { unwrapSoftBreaks } from "./markdown";

describe("unwrapSoftBreaks", () => {
  it("joins the lines of one paragraph", () => {
    expect(unwrapSoftBreaks("Two of Italy's\nmost storied **marques**,\nhave joined.")).toBe(
      "Two of Italy's most storied **marques**, have joined.",
    );
  });

  it("keeps paragraphs, headings, lists, quotes and images apart", () => {
    const md = "First para\nstill first.\n\n## Heading\nNext para\n\n- one\n- two\n\n> quote\n\n![photo](/a.jpg)\nCaption";
    expect(unwrapSoftBreaks(md)).toBe(
      "First para still first.\n\n## Heading\nNext para\n\n- one\n- two\n\n> quote\n\n![photo](/a.jpg)\nCaption",
    );
  });

  it("leaves code blocks, tables and hard breaks alone", () => {
    const md = "```\nline a\nline b\n```\n\n| a | b |\n| - | - |\n\nhard  \nbreak\\\nagain";
    expect(unwrapSoftBreaks(md)).toBe(md);
  });

  it("handles Windows line endings", () => {
    expect(unwrapSoftBreaks("one\r\ntwo\r\n\r\nthree")).toBe("one two\n\nthree");
  });
});
