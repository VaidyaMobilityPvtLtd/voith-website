// Site-wide content: company info, nav, footer, page heroes, global features
// Part of the VOITH site content (CMS fallback). Edit freely; assembled into
// the content bundle by src/lib/cms-fallback.ts.
//
// Relative imports only, no React/Next: the CMS API's seed script imports
// these files through tsx.

import { routes } from "../lib/routes";
import type {
  FooterContent,
  GlobalFeature,
  NavContent,
  NavLink,
  PageHero,
} from "../lib/cms-types";

export const VOITH_FOUNDED_YEAR = 1964;

/** Full legal / brand name (VOITH). */
export const companyFullName =
  "Vaidya's Organization of Industries & Trading Houses";

export const companyTagline = "Serving · Caring · Growing Together";

/** Default document title and description (root layout metadata). */
export const siteMeta = {
  metaTitle: `VOITH · ${companyFullName}`,
  metaDescription:
    "From Toyota to Ather Energy to cement, VOITH has been pioneering Nepal's industrial and economic growth for over six decades.",
};

/** Logo used in the nav bar and footer. */
export const navLogo = "/voithlogo-nav.png";

export const navLinks: NavLink[] = [
  { label: "Industries", href: routes.industries },
  { label: "Impact", href: routes.impact },
  { label: "People", href: routes.people },
  { label: "Future", href: routes.future },
];

export const navContent: NavContent = {
  links: navLinks,
  estLabel: "Est. 1964",
  ctaLabel: "Contact VOITH",
  ctaHref: routes.contact,
  partnerLogo: "/phil_logo.svg",
  partnerHref: "https://philcongen.voith.com.np/",
  partnerTitle: "Consulate of the Philippines in Nepal",
};

/** Hero blocks of the inner pages (rendered by PageShell). */
export const pageMeta: Record<
  "industries" | "impact" | "people" | "future" | "contact" | "why" | "legal",
  PageHero
> = {
  industries: {
    eyebrow: "Our Group",
    title: "Industries & Businesses",
    description:
      "Mobility, construction, hospitality, and diversified services. VOITH's four sectors building Nepal's economy.",
    stat: "4",
    statLabel: "Core sectors",
    heroImage: "/IndustriesHero.jpg",
  },
  impact: {
    eyebrow: "Community",
    title: "Impact & Legacy",
    description:
      "Partnerships, values, and milestones that reflect VOITH's commitment to Nepal's people and institutions.",
    // `{years}` is replaced with the years since founding at render time.
    stat: "{years}+",
    statLabel: "Years of contribution",
    heroImage: "/impact-hero.jpg",
  },
  people: {
    eyebrow: "Leadership",
    title: "People & Family",
    description:
      "The Vaidya family and leadership team guiding VOITH across generations of entrepreneurship in Nepal.",
    stat: "4",
    statLabel: "Generations leading",
    heroImage: "/people/hero-team.png",
  },
  future: {
    eyebrow: "Forward",
    title: "The Future",
    description:
      "Hospitality, electric mobility, digital platforms, and local manufacturing. This is where VOITH is headed next.",
    stat: "6",
    statLabel: "Major initiatives",
    heroImage: "/future-hero.jpg",
  },
  contact: {
    eyebrow: "Get in touch",
    title: "Contact VOITH",
    description:
      "From dealership inquiries to partnership opportunities and press, reach the right team at VOITH directly.",
    stat: "24h",
    statLabel: "Typical reply",
    heroImage: "/contact-hero.jpg",
  },
  why: {
    eyebrow: "Why VOITH",
    title: "Why Choose Us",
    description:
      "Six decades, four sectors, and world-class partners: the reasons customers and partners across Nepal keep choosing VOITH.",
    stat: "{years}+",
    statLabel: "Years of trust",
    heroImage: "/IndustriesHero.jpg",
  },
  legal: {
    eyebrow: "Legal",
    title: "Legal & Privacy",
    description:
      "How VOITH handles the information you share with us, and the terms that apply when you use this website.",
    heroImage: "/contact-hero.jpg",
  },
};

export const vision =
  "Pioneering in all industries to flourish and bring prosperity to society, bolstering the standard of living, knowledge, and quality of life for people in Nepal.";

export const mission =
  "Continuous sustainable growth and improvement by adapting to the environment and the needs of the country.";

export const values: string[] = [
  "United",
  "Power of Identity",
  "Business Ethics",
  "Human Value",
  "Creating Value",
  "Adaptive",
  "Sustainability",
  "Trust",
  "Pioneering",
];

export const globalFeatures: GlobalFeature[] = [
  {
    icon: "🤝",
    title: "10+ International Partners",
    description:
      "Toyota, Ather, Ultraviolette, Huaxin, Keeway, Benelli, Morbidelli, XCMG, The Postcard Hotel and more. World leaders across every sector VOITH operates in.",
  },
  {
    icon: "🌐",
    title: "7 Partner Countries",
    description:
      "Japan, China, India, Italy, Germany, South Korea, and the Philippines. Four continents of expertise flowing into Nepal's economy.",
  },
  {
    icon: "📍",
    title: "All 7 Provinces",
    description:
      "Dealer and service networks across every province in Nepal, with 30+ Ather Grid fast-chargers and an expanding footprint from east to west.",
  },
];

/** Same destinations as the main nav, plus Contact (footer "Links" column). */
export const footerLinks: NavLink[] = [
  ...navLinks,
  { label: "Why Choose Us", href: routes.whyChooseUs },
  { label: "Contact", href: routes.contact },
  { label: "Legal", href: routes.legal },
];

export const footerContent: FooterContent = {
  linksHeading: "Links",
  links: footerLinks,
  socialHeading: "Follow us",
  contactHeading: "General inquiries",
  rightsText: "All rights reserved.",
};

export type FooterColumn = { heading: string; links: NavLink[] };

/**
 * Grouped footer navigation (not rendered by the current footer, which shows
 * `footerLinks`; kept for reference). Every href resolves to a real page or to
 * an on-page section anchor that exists in the codebase.
 */
export const footerColumns: FooterColumn[] = [
  {
    heading: "Explore",
    links: [
      { label: "Industries", href: routes.industries },
      { label: "Impact", href: routes.impact },
      { label: "People", href: routes.people },
      { label: "Future", href: routes.future },
      { label: "Contact", href: routes.contact },
    ],
  },
  {
    heading: "Industries",
    links: [
      { label: "Mobility", href: `${routes.industries}/mobility` },
      { label: "Construction", href: `${routes.industries}/construction` },
      { label: "Hospitality", href: `${routes.industries}/hospitality` },
      { label: "Other Industries", href: `${routes.industries}/diversified` },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "Why Choose Us", href: routes.whyChooseUs },
      { label: "Our Story", href: `${routes.home}#history` },
      { label: "Global Reach", href: `${routes.home}#global` },
      { label: "Philosophy", href: `${routes.home}#philosophy` },
      { label: "Milestones", href: `${routes.home}#milestones` },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy", href: `${routes.legal}#privacy` },
      { label: "Terms of Use", href: `${routes.legal}#terms` },
      { label: "Cookie Policy", href: `${routes.legal}#cookies` },
      { label: "Disclaimer", href: `${routes.legal}#disclaimer` },
    ],
  },
];

export const footerSocial: NavLink[] = [
  { label: "Facebook", href: "https://www.facebook.com/" },
  { label: "Instagram", href: "https://www.instagram.com/" },
  { label: "TikTok", href: "https://www.tiktok.com/" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/vaidya-s-organization-of-industries-trading-houses/",
  },
];

export const footerContact = {
  email: "info@voith.com.np",
  addressLines: [
    "Registered Office Address",
    "VOITH Complex,",
    "Ananda Nagar, Dhumbarahi",
    "P.O. BOX: 233/2640,",
    "Kathmandu, Nepal",
  ],
};
