/** A "contains" pattern for ILIKE that treats %, _ and \ in the search text literally. */
export function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
