/**
 * Structural site URLs. These are code, not CMS content: pages live at fixed
 * paths, so editors change link labels/targets in content but not routes.
 *
 * Relative imports only (no `@/` alias) and no React/Next imports, so the
 * content fallback (and the API's seed script) can import it through tsx.
 */
export const routes = {
  home: "/",
  industries: "/industries",
  impact: "/impact",
  people: "/people",
  future: "/future",
  contact: "/contact",
  whyChooseUs: "/why-choose-us",
  legal: "/legal",
} as const;
