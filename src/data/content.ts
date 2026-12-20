/**
 * Content barrel for the CMS fallback. Components and pages do NOT import
 * this (they receive content from `getContent()` in src/lib/cms.ts); only
 * src/lib/cms-fallback.ts reads the data files. Edit the page-wise files:
 *
 *   shared.ts          site-wide: company, nav, footer, page heroes
 *   home.ts            home page sections + default section order
 *   industries/        sectors split per sector (mobility, construction,
 *                      hospitality, diversified) + types + dropdown
 *   impact.ts          milestones, story timeline, impact page literals
 *   footprint-map.ts   Nepal map (/nepal.svg) brands + dot markers
 *   people.ts          founder, management, family teams
 *   future.ts          future page
 *   contact.ts         contact desk, form panel, map
 *   why.ts             why-choose-us
 *   legal.ts           legal / privacy
 *
 * Relative imports only, no React/Next (the CMS API's seed imports these).
 */
export * from "./shared";
export * from "./home";
export * from "./industries/types";
export * from "./industries";
export * from "./impact";
export * from "./footprint-map";
export * from "./people";
export * from "./future";
export * from "./contact";
export * from "./why";
export * from "./legal";
