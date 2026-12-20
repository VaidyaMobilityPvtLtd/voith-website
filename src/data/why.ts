// Why Choose Us page content (/why-choose-us)
// Part of the VOITH site content (CMS fallback). Edit freely; assembled into
// the content bundle by src/lib/cms-fallback.ts. Relative imports only.

import type { WhyReason } from "../lib/cms-types";

export type { WhyReason };

/** Literal text on the /why-choose-us page (hero lives in shared.ts). */
export const whyPage = {
  metaTitle: "Why Choose Us · VOITH",
  eyebrow: "Our promise",
  title: "Six reasons Nepal trusts VOITH",
  lead: "Customers, partners, and communities have relied on VOITH since 1964. Here is what stands behind that trust.",
  ctaLabel: "Talk to our team",
  ctaHref: "/contact",
};

export const whyReasons: WhyReason[] = [
  {
    stat: "60+",
    title: "Six decades of trust",
    description:
      "Founded in 1964, VOITH has served Nepal across four generations, building a reputation for reliability that few institutions in the country can match.",
  },
  {
    stat: "4",
    title: "Four core sectors",
    description:
      "Mobility, construction, hospitality, and diversified services. A diversified portfolio that lets us weather change and invest for the long term.",
  },
  {
    stat: "10+",
    title: "World-class partners",
    description:
      "Toyota, Ather, Ultraviolette, Huaxin, Keeway, Benelli, Morbidelli, XCMG, The Postcard Hotel and more. We bring global engineering and standards directly to Nepali customers.",
  },
  {
    stat: "2,000+",
    title: "People behind the promise",
    description:
      "Sales, service, plant, and field teams across all seven provinces. They are the everyday reason customers come back to VOITH.",
  },
  {
    stat: "NADA",
    title: "Category leadership",
    description:
      "From Nepal's authorised Toyota dealer to a leading electric scooter brand and a major cement plant, we lead where we operate.",
  },
  {
    stat: "All 7",
    title: "Nationwide reach",
    description:
      "Dealerships, service centres, and 30+ Ather Grid fast-chargers spanning East to West Nepal, with the network still expanding.",
  },
];

export const whyChooseUsClosing =
  "Serving · Caring · Growing Together. The same maxim that guided a single Toyota dealership in 1964 now shapes every business VOITH operates.";
