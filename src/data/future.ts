// Future page content (also feeds the home page "Future Endeavours" section)
// Part of the VOITH site content (CMS fallback). Edit freely; assembled into
// the content bundle by src/lib/cms-fallback.ts. Relative imports only.

import type { FutureItem } from "../lib/cms-types";

export type { FutureItem };

/** Literal text on the /future page (hero lives in shared.ts). */
export const futurePage = {
  metaTitle: "Future · VOITH",
  eyebrow: "What's next",
  title: "Initiatives in motion",
};

export const futureItems: FutureItem[] = [
  {
    category: "Hospitality",
    status: "Opening Oct 2026",
    title: "Sasvata Wildlife Resort",
    description:
      "The Postcard on the Rapti River, a boutique luxury wildlife retreat adjoining Chitwan National Park, opening 13 October 2026 in partnership with The Postcard Hotel.",
    image: "/brands/sasvata-wellness-resort.png",
  },
  {
    category: "Hospitality",
    status: "Coming Soon",
    title: "Himalayan Sasvata",
    description:
      "Your first Everest home, a mountain lodge and experiential hospitality destination in Phakding, the gateway to the Everest region, redefining the first night of the journey to Everest.",
    image: "/brands/himalayan-sasvata-hero.png",
  },
  {
    category: "Travel Platform",
    status: "Coming Soon",
    title: "Golden Thread Travel Platform",
    description:
      "VOITH Hospitality's travel platform, connecting travellers with authentic Nepali experiences and weaving the country's destinations, stories, and journeys into one seamless thread, from the Terai to the foot of Everest.",
    image: "/brands/golden-thread-hero.png",
  },
  {
    category: "Electric Vehicles",
    status: "2026",
    title: "EV Portfolio Expansion",
    description:
      "New international EV distribution agreements in the final stages of completion, extending VOITH's commitment to clean mobility across Nepal.",
    image: "/brands/ev-portfolio-hero.jpg",
  },
  {
    category: "Mobility",
    status: "Coming Soon",
    title: "NaviloShare",
    description:
      "Nepal's first peer-to-peer vehicle rental platform, connecting vehicle owners with travellers and renters, turning idle vehicles into income and making everyday mobility accessible across the country.",
    image: "/brands/firirii-hero.png",
  },
  {
    category: "Manufacturing",
    status: "In Progress",
    title: "Nepal Motorcycle Assembly",
    description:
      "Not just selling motorcycles, but building them in Nepal. Local SKD assembly of Keeway, Benelli, Morbidelli, and QJ Motors to create technical expertise and economic value.",
    image: "/brands/motorcycle-assembly-hero.jpg",
  },
];
