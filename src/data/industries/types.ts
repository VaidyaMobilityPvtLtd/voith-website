// Industries, shared types for sectors, companies, and brands.
// The definitions live in the CMS contract (src/lib/cms-types.ts); they are
// re-exported here so the data files can keep importing from "./types".

export type {
  BrandDetail,
  BrandHighlight,
  BrandLineupGroup,
  BrandLocation,
  BrandStat,
  ChildBrand,
  IndustryDropdownItem,
  SectorBrand,
  SectorHighlight,
  SectorPage,
  SectorSlug,
  SectorStat,
} from "../../lib/cms-types";
