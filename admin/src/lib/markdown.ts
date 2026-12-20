/** A line that starts its own block (heading, list item, quote, fence, table, HTML, rule, image). */
const STARTS_BLOCK = /^ {0,3}(#{1,6}\s|[-*+]\s|\d{1,9}[.)]\s|>|```|~~~|\||<|!\[|(-{3,}|\*{3,}|_{3,})\s*$)/;
/** A line that the next line can never continue (heading, table, HTML, rule, image, hard break). */
const ENDS_BLOCK = /^ {0,3}(#{1,6}\s|\||<|!\[|(-{3,}|\*{3,}|_{3,})\s*$)|( {2}|\\)$/;
const FENCE = /^ {0,3}(```|~~~)/;

/**
 * Joins lines that Markdown treats as one paragraph ("soft" line breaks), so the
 * visual editor shows flowing text instead of a break at every source newline.
 * The rendered result on the website is the same: a soft break displays as a space.
 */
export function unwrapSoftBreaks(md: string): string {
  const out: string[] = [];
  let inFence = false;
  for (const line of md.replace(/\r\n/g, "\n").split("\n")) {
    if (FENCE.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    const prev = out[out.length - 1];
    const joins =
      !inFence &&
      prev !== undefined &&
      prev.trim() !== "" &&
      line.trim() !== "" &&
      !FENCE.test(prev) &&
      !STARTS_BLOCK.test(line) &&
      !/^ {4}/.test(line) &&
      !ENDS_BLOCK.test(prev);
    if (joins) out[out.length - 1] = `${prev.trimEnd()} ${line.trimStart()}`;
    else out.push(line);
  }
  return out.join("\n");
}
