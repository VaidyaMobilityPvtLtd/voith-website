/**
 * The CMS content bundle: everything the public site renders, in one object.
 *
 * `GET {CMS_API_URL}/api/public/content` returns this shape; when the API is
 * unavailable the site builds the same shape from `src/data` (see
 * `cms-fallback.ts`). The top-level keys and `pages.*` keys are a fixed
 * contract with the API.
 *
 * Value rules (so the API's schema engine can describe every field): strings,
 * numbers, booleans, string arrays, objects and arrays of objects only. Images,
 * videos and PDFs are URL strings (`/public` paths or Cloudinary URLs). Values
 * derived from content (years since founding, hero company groups, brand
 * marquees, counts) are computed at render time, never stored here.
 *
 * Relative imports only (no `@/` alias) and no React/Next imports: the API's
 * seed script and tests import this file through tsx/vitest.
 */

/* ───────────────────── industries: sectors, companies, brands ───────────────────── */

/**
 * Sector URL segment, e.g. "mobility". A plain `string` so CMS content can be
 * described by the API's schema engine (no literal unions in the bundle).
 */
export type SectorSlug = string;

export type IndustryDropdownItem = {
  label: string;
  slug: SectorSlug;
  tagline: string;
};

/** A physical location, showroom, service centre, charging station, dealer. */
export type BrandLocation = {
  name: string;
  /** Short type label, e.g. "Showroom & Service Center", "Charging Station". */
  kind?: string;
  address?: string;
  phone?: string;
  email?: string;
  hours?: string;
};

/** A named group of models or products, e.g. "Trail Series". */
export type BrandLineupGroup = { category: string; items: string[] };

export type BrandStat = { value: string; label: string };

export type BrandHighlight = { title: string; description: string };

/** Optional rich content rendered on a brand's child page. */
export type BrandDetail = {
  /** Founding / launch line, e.g. "Established · August 2021". */
  established?: string;
  /** Origin / manufacturer line, e.g. "Toyota Motor Corporation, Japan". */
  origin?: string;
  /** Overview paragraphs (longer than `description`). */
  intro?: string[];
  /** Key figures shown below the overview prose. */
  stats?: BrandStat[];
  /** Short callout cards for differentiators and milestones. */
  highlights?: BrandHighlight[];
  /** Heading above the lineup grid, e.g. "Models available in Nepal". */
  lineupLabel?: string;
  lineup?: BrandLineupGroup[];
  /** Flat list of services offered (used instead of / alongside lineup). */
  services?: string[];
  /** Heading above the locations list. */
  locationsLabel?: string;
  locations?: BrandLocation[];
};

/**
 * A child brand under an operating company, e.g. Toyota or Morbidelli under
 * United Traders Syndicate. Rendered at
 * /industries/[slug]/[company]/[brand] with its own detailed page.
 */
export type ChildBrand = {
  /** URL segment under /industries/[slug]/[company]/[brand]. */
  slug: string;
  /** Short initials shown inside the blob mark. */
  mark: string;
  name: string;
  role: string;
  description: string;
  /**
   * Optional grouping label used by companies that categorise their child
   * brands, e.g. UTS → "Two Wheelers" / "Four Wheelers". Must match one of the
   * parent company's `childGroups` entries. Ignored unless the company sets
   * `childGroups`.
   */
  category?: string;
  /** Optional card/hero image. Falls back to a branded placeholder. */
  image?: string;
  /**
   * Optional brand logo, shown on brand cards (carousel + related-brand grids)
   * in place of the photo. The brand page hero/feature still uses `image`, not
   * this logo. Falls back to `image`, then the branded placeholder.
   */
  logo?: string;
  /** Optional official external website, surfaced as a "Visit website" button. */
  website?: string;
  /** Optional expanded content shown on the brand page. */
  detail?: BrandDetail;
  /** Marks an announced-but-not-yet-live brand. */
  comingSoon?: boolean;
};

/**
 * An operating company under a VOITH sector, e.g. United Traders Syndicate.
 * Rendered at /industries/[slug]/[company]. May own child brands; a company
 * with no children renders its own `detail` directly (a leaf node).
 */
export type SectorBrand = {
  /** URL segment under /industries/[slug]/[company]. */
  slug: string;
  /** Short initials shown inside the blob mark. */
  mark: string;
  name: string;
  role: string;
  description: string;
  /** Optional card/hero image. Falls back to a branded placeholder. */
  image?: string;
  /**
   * Optional CSS background-position for the company page hero image,
   * e.g. "center 58%". Defaults to the stylesheet's framing.
   */
  heroImagePosition?: string;
  /**
   * Optional compact title used in the home hero's company list when `name`
   * is too long for a panel row, e.g. "UHEEM". Defaults to `name`.
   */
  heroTitle?: string;
  /**
   * Optional brand logo, shown on related-brand cards in place of the photo.
   * The sector figure and company page hero/feature still use `image`, not
   * this logo. Falls back to `image`, then the branded placeholder.
   */
  logo?: string;
  /** Optional official external website, surfaced as a "Visit website" button. */
  website?: string;
  /** Optional expanded content shown on the company page. */
  detail?: BrandDetail;
  /** Child brands distributed/operated by this company. */
  children?: ChildBrand[];
  /**
   * When set, the company page groups its child brands under these category
   * headings (rendered in this order) instead of a single carousel. Categories
   * match each child's `category`; children without a listed category fall into
   * an "Other" group at the end. Currently used by United Traders Syndicate to
   * split Two Wheelers / Four Wheelers; add labels here to introduce new groups.
   */
  childGroups?: string[];
  /** Marks an announced-but-not-yet-live company. */
  comingSoon?: boolean;
  /**
   * Short status badge shown on cards and the company hero without hiding the
   * detail content, e.g. "Coming Soon", "Opening 13 Oct 2026". Use instead of
   * `comingSoon` when there IS content to show alongside the badge.
   */
  status?: string;
};

export type SectorStat = { value: string; label: string };

export type SectorHighlight = { title: string; description: string };

export type SectorPage = {
  slug: SectorSlug;
  label: string;
  letter: string;
  color: string;
  eyebrow: string;
  title: string;
  description: string;
  stat: string;
  statLabel: string;
  heroImage: string;
  intro: string;
  stats: SectorStat[];
  brands: SectorBrand[];
  highlights: SectorHighlight[];
  closing: string;
};

/* ─────────────────────────── shared pieces ─────────────────────────── */

export type NavLink = { label: string; href: string };

/** Hero block of an inner page (rendered by `PageShell`). */
export type PageHero = {
  eyebrow: string;
  title: string;
  description: string;
  /**
   * Hero badge figure, e.g. "4". The token `{years}` is replaced with the
   * years since `site.foundedYear` (e.g. "{years}+" → "62+").
   * The badge only shows when both `stat` and `statLabel` are set.
   */
  stat?: string;
  statLabel?: string;
  heroImage: string;
};

/* ─────────────────────────────── site ─────────────────────────────── */

export type GlobalFeature = { icon: string; title: string; description: string };

export type NavContent = {
  /** Main menu. The link whose href is "/industries" carries the sector dropdown. */
  links: NavLink[];
  /** Small label beside the CTA, e.g. "Est. 1964". */
  estLabel: string;
  ctaLabel: string;
  ctaHref: string;
  /** Partner badge at the far right (Philippines consulate). */
  partnerLogo: string;
  partnerHref: string;
  /** Used as the badge's tooltip and alt text. */
  partnerTitle: string;
};

export type FooterContent = {
  linksHeading: string;
  links: NavLink[];
  socialHeading: string;
  contactHeading: string;
  /** Text after "© {year} {companyFullName}." */
  rightsText: string;
};

export type SiteContent = {
  companyFullName: string;
  foundedYear: number;
  /** Default document title (browser tab) for the home page. */
  metaTitle: string;
  metaDescription: string;
  /** Logo in the nav bar and footer. */
  navLogo: string;
  /** Group-wide email (footer, contact page, contact form `mailto:` fallback). */
  email: string;
  addressLines: string[];
  /** Social links (footer + contact page). */
  social: NavLink[];
  vision: string;
  mission: string;
  values: string[];
  /** Three feature cards: home "Nationwide presence" + Industries "Global reach". */
  globalFeatures: GlobalFeature[];
  /** Sector dropdown under "Industries" in the nav. */
  industryDropdown: IndustryDropdownItem[];
  nav: NavContent;
  footer: FooterContent;
};

/* ─────────────────────────────── home ─────────────────────────────── */

export type HomeSectionKey =
  | "hero"
  | "brandStatement"
  | "founder"
  | "philosophy"
  | "businesses"
  | "global"
  | "milestones"
  | "history"
  | "future"
  | "testimonials";

export const HOME_SECTION_KEYS: HomeSectionKey[] = [
  "hero",
  "brandStatement",
  "founder",
  "philosophy",
  "businesses",
  "global",
  "milestones",
  "history",
  "future",
  "testimonials",
];

export type HomeSectionToggle = { key: HomeSectionKey; enabled: boolean };

export type HeroSection = {
  eyebrow: string;
  /** Red word that starts the headline, e.g. "VOITH". */
  titleAccent: string;
  /** Rest of the headline after the accent. */
  title: string;
  /** Badge under the headline (rendered after a ★). */
  badgeLabel: string;
  lead: string;
  ctaLabel: string;
  ctaHref: string;
  /** Caption under the years-since-founding number; "\n" = line break. */
  statLabel: string;
  /** Heading above the company list (companies come from `sectors`). */
  panelHeading: string;
  contactTitle: string;
  contactSub: string;
  contactHref: string;
  /** Label of the brand-logo strip (logos come from `sectors`). */
  marqueeLabel: string;
};

export type BrandStatementSection = {
  logo: string;
  logoAlt: string;
  /** Red first word of the statement, e.g. "We". */
  accent: string;
  /** Statement text after the accent word. */
  body: string;
};

export type FounderSection = {
  eyebrow: string;
  name: string;
  paragraphs: string[];
  photo: string;
  yatraPdf: { href: string; label: string };
};

/** Vision/mission/values text lives in `site`; this holds the section's labels. */
export type PhilosophySection = {
  eyebrow: string;
  title: string;
  lead: string;
  visionLabel: string;
  missionLabel: string;
  valuesLabel: string;
};

export type Business = {
  /** Sector this card links to (`sectors[].slug`). */
  sectorSlug: string;
  category: string;
  sub: string;
  description: string;
  color: string;
  image: string;
};

export type BusinessesSection = {
  eyebrow: string;
  title: string;
  lead: string;
  linkLabel: string;
  /** Also drives the sector stack on /industries. */
  items: Business[];
};

/** Feature cards come from `site.globalFeatures`, the map from `footprint`. */
export type GlobalSection = {
  eyebrow: string;
  /** Headline lines before the accent; "\n" = line break. */
  title: string;
  /** Red last line of the headline. */
  titleAccent: string;
  description: string;
};

/** Items come from the top-level `milestones` list. */
export type MilestonesSection = {
  eyebrow: string;
  title: string;
  lead: string;
  readMoreLabel: string;
};

/** Timeline items come from `pages.impact.timeline.items`. */
export type HistorySection = {
  kicker: string;
  title: string;
  titleAccent: string;
  /**
   * Intro line. Tokens: `{count}` → number of timeline items, `{from}` /
   * `{to}` → first / last item's year (shown bold).
   */
  intro: string;
};

/** Items come from `pages.future.items`. */
export type FutureSection = {
  eyebrow: string;
  title: string;
};

export type Testimonial = { quote: string; author: string; role: string };

export type TestimonialsSection = {
  eyebrow: string;
  title: string;
  /** Also used on /impact: the first item is featured beside the video. */
  items: Testimonial[];
};

export type HomeContent = {
  /** Section order and visibility on the landing page. */
  sections: HomeSectionToggle[];
  hero: HeroSection;
  brandStatement: BrandStatementSection;
  founder: FounderSection;
  philosophy: PhilosophySection;
  businesses: BusinessesSection;
  global: GlobalSection;
  milestones: MilestonesSection;
  history: HistorySection;
  future: FutureSection;
  testimonials: TestimonialsSection;
};

/* ─────────────────────────────── pages ─────────────────────────────── */

/** Uses `home.businesses.items`, `sectors`, `site.globalFeatures`, `milestones`. */
export type IndustriesPageContent = {
  metaTitle: string;
  hero: PageHero;
  sectorsHeading: string;
  globalHeading: string;
  milestonesHeading: string;
};

export type StoryMilestone = {
  year: string;
  chipLabel: string;
  topic: string;
  /** Blank lines split paragraphs in the detail dialog. */
  body: string;
  image: string;
  /** CSS object-position for the image, e.g. "center 30%". */
  imagePosition?: string;
};

/**
 * Mission/vision/values text comes from `site`; testimonials from
 * `home.testimonials.items` (first = featured beside the video).
 */
export type ImpactPageContent = {
  metaTitle: string;
  hero: PageHero;
  missionLabel: string;
  visionLabel: string;
  valuesLabel: string;
  voices: {
    heading: string;
    video: string;
    videoPoster: string;
    moreEyebrow: string;
    moreTitle: string;
    moreLead: string;
  };
  /** The story timeline (also shown on the home page "history" section). */
  timeline: {
    kicker: string;
    title: string;
    titleAccent: string;
    intro: string;
    items: StoryMilestone[];
  };
};

export type PersonCard = {
  initials: string;
  name: string;
  role?: string;
  badge?: string;
  image?: string;
  /** People with a bio open a detail modal. */
  bio?: string;
};

export type FamilyStat = { value: string; label: string };

export type FamilyTeam = {
  business: string;
  unit: string;
  description: string;
  members: PersonCard[];
};

/** The live staff directory (employee API) is not CMS content. */
export type PeoplePageContent = {
  metaTitle: string;
  hero: PageHero;
  founderEyebrow: string;
  founder: PersonCard;
  managementHeading: string;
  management: PersonCard[];
  familyHeading: string;
  /** Shown with stats + teams only when the staff directory is unavailable. */
  familyLead: string;
  familyStats: FamilyStat[];
  familyTeams: FamilyTeam[];
};

export type FutureItem = {
  /** e.g. "Hospitality". */
  category: string;
  /** e.g. "Opening Oct 2026". */
  status?: string;
  title: string;
  description: string;
  image: string;
};

export type FuturePageContent = {
  metaTitle: string;
  hero: PageHero;
  eyebrow: string;
  title: string;
  /** Also shown on the home page "future" section. */
  items: FutureItem[];
};

export type ContactEmail = { label: string; address: string };
export type ContactPhone = { label: string; number: string };

/** Email + social links in the form panel come from `site`. */
export type ContactPageContent = {
  metaTitle: string;
  hero: PageHero;
  channels: {
    eyebrow: string;
    title: string;
    lead: string;
    emailLabel: string;
    phoneLabel: string;
    emails: ContactEmail[];
    phones: ContactPhone[];
    hoursDays: string;
    hoursTime: string;
  };
  form: {
    eyebrow: string;
    title: string;
    lead: string;
    emailLabel: string;
    hoursLabel: string;
    hours: string;
    followLabel: string;
    formTitle: string;
    formSubtitle: string;
    submitLabel: string;
    /** Line under the button, followed by `site.email` as a link. */
    note: string;
  };
  map: {
    eyebrow: string;
    title: string;
    /** Google Maps embed URL (…&output=embed). */
    embedUrl: string;
    embedTitle: string;
  };
};

export type WhyReason = { stat: string; title: string; description: string };

export type WhyPageContent = {
  metaTitle: string;
  hero: PageHero;
  eyebrow: string;
  title: string;
  lead: string;
  reasons: WhyReason[];
  closing: string;
  ctaLabel: string;
  ctaHref: string;
};

export type LegalSection = {
  /** Anchor id, e.g. "privacy" → /legal#privacy. */
  id: string;
  title: string;
  paragraphs: string[];
};

export type LegalPageContent = {
  metaTitle: string;
  hero: PageHero;
  updated: string;
  sections: LegalSection[];
};

/* ──────────────────────────── milestones ──────────────────────────── */

export type Milestone = {
  /** URL segment for /milestones/[slug]. */
  slug: string;
  date: string;
  title: string;
  description: string;
  category: string;
  heroImage: string;
};

/** `body` is markdown; '' means "use the bundled MDX article". */
export type MilestoneWithBody = Milestone & { body: string };

/* ──────────────────────────── footprint ──────────────────────────── */

export type MapBrand = {
  /** Unique key that dots refer to, e.g. "toyota". */
  key: string;
  name: string;
  color: string;
  /** "automotive" | "others" (legend group). */
  group: string;
  note?: string;
};

export type MapDot = {
  id: string;
  /** `MapBrand.key`. */
  brand: string;
  /** % from the left edge of the map image. */
  x: number;
  /** % from the top edge of the map image. */
  y: number;
  /** Marker size multiplier (1 = standard). */
  size?: number;
  city?: string;
  label?: string;
};

/** The Nepal map on the home page "global" section. */
export type FootprintContent = {
  image: string;
  imageAlt: string;
  legendTitle: string;
  automotiveLabel: string;
  othersLabel: string;
  caption: string;
  brands: MapBrand[];
  dots: MapDot[];
};

/* ───────────────────────────── bundle ───────────────────────────── */

export type PagesContent = {
  industries: IndustriesPageContent;
  impact: ImpactPageContent;
  people: PeoplePageContent;
  future: FuturePageContent;
  contact: ContactPageContent;
  why: WhyPageContent;
  legal: LegalPageContent;
};

export const PAGE_KEYS: (keyof PagesContent)[] = [
  "industries",
  "impact",
  "people",
  "future",
  "contact",
  "why",
  "legal",
];

export type ContentBundle = {
  site: SiteContent;
  home: HomeContent;
  pages: PagesContent;
  /** Ordered; companies nested in `brands`, their brands in `children`. */
  sectors: SectorPage[];
  milestones: MilestoneWithBody[];
  footprint: FootprintContent;
};

export const BUNDLE_KEYS: (keyof ContentBundle)[] = [
  "site",
  "home",
  "pages",
  "sectors",
  "milestones",
  "footprint",
];
