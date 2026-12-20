// Industries: assembled sector pages (in display order) and the nav dropdown
// Part of the VOITH site content (CMS fallback). Edit freely; assembled into
// the content bundle by src/lib/cms-fallback.ts. Lookup/marquee helpers live
// in src/lib/content-helpers.ts and take the sectors as an argument.

import type { IndustryDropdownItem, SectorPage } from "./types";
import { mobilitySector } from "./mobility";
import { constructionSector } from "./construction";
import { hospitalitySector } from "./hospitality";
import { diversifiedSector } from "./diversified";

/** Literal text on the /industries page (hero lives in shared.ts). */
export const industriesPage = {
  metaTitle: "Industries · VOITH",
  sectorsHeading: "Four core sectors",
  globalHeading: "Global reach",
  milestonesHeading: "Recent milestones",
};

/** Every sector page, in display order. */
export const sectors: SectorPage[] = [
  mobilitySector,
  constructionSector,
  hospitalitySector,
  diversifiedSector,
];

export const industryDropdown: IndustryDropdownItem[] = [
  {
    label: "Mobility",
    slug: "mobility",
    tagline: "UTS · Trayana · Vaidya Energy",
  },
  {
    label: "Construction",
    slug: "construction",
    tagline: "Huaxin Narayani · Tadi · UHEEM",
  },
  {
    label: "Hospitality",
    slug: "hospitality",
    tagline: "Sasvata · Himalayan Sasvata · Golden Thread",
  },
  {
    label: "Other Industries",
    slug: "diversified",
    tagline: "WEAN · Lumbini · Pitstop · Consulate",
  },
];
