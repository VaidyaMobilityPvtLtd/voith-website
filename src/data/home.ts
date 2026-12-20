// Home page content: section order + every section's text, images and lists
// Part of the VOITH site content (CMS fallback). Edit freely; assembled into
// the content bundle by src/lib/cms-fallback.ts.
//
// Relative imports only, no React/Next: the CMS API's seed script imports
// these files through tsx.

import { routes } from "../lib/routes";
import {
  HOME_SECTION_KEYS,
  type BrandStatementSection,
  type Business,
  type BusinessesSection,
  type FounderSection,
  type FutureSection,
  type GlobalSection,
  type HeroSection,
  type HistorySection,
  type HomeSectionToggle,
  type MilestonesSection,
  type PhilosophySection,
  type Testimonial,
  type TestimonialsSection,
} from "../lib/cms-types";

/** Default landing page order: every section, enabled. */
export const homeSections: HomeSectionToggle[] = HOME_SECTION_KEYS.map(
  (key) => ({ key, enabled: true }),
);

export const heroSection: HeroSection = {
  eyebrow: "Nepal's Leading Business Group",
  titleAccent: "VOITH",
  title: "Builds Nepal's Industries Across Four Sectors",
  badgeLabel: "Founded 1964",
  lead: "From Toyota to Ather Energy to cement production, VOITH has been pioneering Nepal's industrial and economic growth for over six decades.",
  ctaLabel: "Explore Our Group",
  ctaHref: routes.industries,
  statLabel: "Years pioneering Nepal's economy\nacross four industries",
  panelHeading: "Our Companies",
  contactTitle: "Contact VOITH",
  contactSub: "Explore partnership & investment",
  contactHref: routes.contact,
  marqueeLabel: "Featured In",
};

export const brandStatementSection: BrandStatementSection = {
  logo: "/voithlogo.png",
  logoAlt: "VOITH emblem",
  accent: "We",
  body: "believe remarkable futures are created when people, ideas, and industries move forward together. Through collaboration and shared purpose, we empower our group of companies to achieve sustainable growth and national impact.",
};

export const founderSpotlight: FounderSection = {
  eyebrow: "Founder",
  name: "Dr. Vijaya Gajananda Vaidya",
  paragraphs: [
    "Late Chairman Dr. V. G. VAIDYA, a pioneering entrepreneur, founded a small business at 34 that grew into a leading business conglomerate in Nepal. Besides being the Honorary Counsel of the Philippines.",
    "He also actively contributed to social sectors such as the environment, education, health, and shelter for vulnerable groups. His diverse business interests spanned construction, tourism, aviation, fertilizers, heavy equipment, and more.",
    "Starting with a modest investment, he established partnerships with Korea and Japan, eventually becoming an authorized dealer for Toyota Motors in 1968 and founding Vaidya's Organization in 1981.",
  ],
  photo: "/dr-vaidya2.jpg",
  yatraPdf: {
    href: "/vijay-yatra.pdf",
    label: "Read Vijay Yatra",
  },
};

export const philosophySection: PhilosophySection = {
  eyebrow: "Philosophy",
  title: "Our Values",
  lead: "The principles that guide every decision across our four core sectors.",
  visionLabel: "Vision",
  missionLabel: "Mission",
  valuesLabel: "Values",
};

export const businesses: Business[] = [
  {
    sectorSlug: "mobility",
    category: "Mobility",
    color: "#C41A1A",
    sub: "UTS · Trayana · Vaidya Energy",
    description:
      "From Toyota to Ather EV to Italian motorcycles, Nepal's most complete mobility portfolio, serving every segment of the market.",
    image: "/timeline/homepage.jpg",
  },
  {
    sectorSlug: "construction",
    category: "Construction",
    color: "#1D6DB5",
    sub: "Huaxin Narayani · TCLI · TMCC · UHEEM",
    description:
      "From limestone quarries in Nuwakot to Nepal's largest cement plant (4,000 tons per day), a USD 250M joint venture with world leader Huaxin Cement.",
    image: "/sectors/construction.jpg",
  },
  {
    sectorSlug: "hospitality",
    category: "Hospitality",
    color: "#B45309",
    sub: "Sasvata Wildlife Resort · Himalayan Sasvata · Golden Thread",
    description:
      "VOITH Hospitality, a tribute to Nepal's timeless diversity. Three flagship destinations from the jungles of Chitwan to the gateway of Everest, turning natural and cultural heritage into world-class travel experiences.",
    image: "/sectors/hospitality.jpg",
  },
  {
    sectorSlug: "diversified",
    category: "Other Industries",
    color: "#6B21A8",
    sub: "WEAN · Lumbini · Pitstop · Philippines Consulate",
    description:
      "Micro-credit empowering millions of Nepali women, one of Nepal's largest insurance companies, a boutique automotive workshop, and the Honorary Consulate General of the Philippines, diversified services across Nepal.",
    image: "/sectors/diversified-hero.jpg",
  },
];

export const businessesSection: BusinessesSection = {
  eyebrow: "Sectors",
  title: "Our Businesses",
  lead: "Four pillars driving Nepal's growth, mobility, construction, hospitality, and diversified industry.",
  linkLabel: "Learn more",
  items: businesses,
};

export const globalSection: GlobalSection = {
  eyebrow: "Nationwide Presence",
  title: "High-Quality Products,\nTrusted Across",
  titleAccent: "All of Nepal.",
  description:
    "From Toyota and Ather to XCMG and Huaxin Cement, VOITH brings world-class, high-quality products to customers in every corner of Nepal, backed by sales, service, and spare-parts networks spanning all seven provinces.",
};

export const milestonesSection: MilestonesSection = {
  eyebrow: "Latest Milestones",
  title: "A Conglomerate That Keeps Moving Forward",
  lead: "From Nepal's first automotive distributors to Nepal's first EV journey to Kailash, VOITH has never stopped pioneering.",
  readMoreLabel: "Read more",
};

export const historySection: HistorySection = {
  kicker: "Toyota Nepal · United Traders Syndicate · VOITH",
  title: "Our journey",
  titleAccent: "so far",
  intro:
    "{count} milestones from {from} to {to} — scroll up and down to scrub the dial through six decades.",
};

export const futureSection: FutureSection = {
  eyebrow: "Future",
  title: "Future Endeavours",
};

export const testimonials: Testimonial[] = [
  {
    quote:
      'UTS is one of our most loyal and trustworthy partners. The company has long conducted its business under the maxim of "customers first" and has gained great trust from customers in Nepal.',
    author: "Dr. Shoichiro Toyoda",
    role: "Honorary Chairman, Toyota Motor Corporation",
  },
  {
    quote:
      "It's the kind of ideals, vision, and efforts of VOITH that makes it possible for writers, literateurs, artists, patriots, and intellectuals to contribute to raising the glory of this country.",
    author: "Dr. Saphalya Amatya",
    role: "Archaeologist",
  },
  {
    quote:
      "When the education sector produces quality manpower, industry will foster. Kathmandu University acknowledges the growing interest of VOITH in the development of technical-oriented education.",
    author: "Dr. Suresh Raj Sharma",
    role: "Vice-Chancellor, Kathmandu University",
  },
  {
    quote:
      'WWF Nepal is proud to have been a partner with VOITH in the "Drive for Anti-Poaching", strengthening the conservation of rhinos in Chitwan National Park.',
    author: "Anil Manandhar",
    role: "Country Representative, WWF Nepal",
  },
  {
    quote:
      "Through its assistance, VOITH has won the admiration and trust of nearly one million visitors who come to the Central Zoo each year.",
    author: "R. K. Shrestha",
    role: "Director, Central Zoo",
  },
  {
    quote:
      "It's my hope that the VOITH family will become an indispensable part of the country and create a sky under whose roof a lot of people can find shelter.",
    author: "Krishna Chandra Singh Pradhan",
    role: "Scholar",
  },
];

export const testimonialsSection: TestimonialsSection = {
  eyebrow: "Voices",
  title: "What People Say",
  items: testimonials,
};
