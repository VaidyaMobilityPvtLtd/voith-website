// Contact page content: the group contact desk, form panel, map, offices
// Part of the VOITH site content (CMS fallback). Edit freely; assembled into
// the content bundle by src/lib/cms-fallback.ts. Relative imports only.

import type { ContactEmail, ContactPhone } from "../lib/cms-types";

export type { ContactEmail, ContactPhone };

/** Single group-wide contact desk shown on the contact page. */
export const contactDirect = {
  eyebrow: "Direct channels",
  title: "Talk to the right team",
  lead: "One point of contact for the whole group. Reach the desk closest to what you need, or call reception and we'll route you.",
  emailLabel: "Email",
  phoneLabel: "Reception",
  emails: [
    { label: "General inquiries", address: "info@voith.com.np" },
    { label: "Toyota Nepal (UTS)", address: "uts@voith.com.np" },
    { label: "Vehicle Sales Department", address: "vsd@voith.com.np" },
  ] as ContactEmail[],
  phones: [{ label: "Reception", number: "+977 01-4008801" }] as ContactPhone[],
  /** Reception hours, rendered on two lines: days above, times below. */
  hoursDays: "Sun – Fri",
  hoursTime: "9 am – 6 pm NPT",
};

/** "Send a message" panel and the form beside it. */
export const contactFormPanel = {
  eyebrow: "Send a message",
  title: "Write to us directly",
  lead: "Share a short note and we'll get back to you within one business day. For urgent matters please call the team listed above.",
  emailLabel: "Email",
  hoursLabel: "Hours",
  hours: "Sun – Fri · 9 am – 6 pm NPT",
  followLabel: "Follow",
  formTitle: "Send Message",
  formSubtitle:
    "Please fill out the form below with your details and message to contact with us.",
  submitLabel: "Send Message",
  note: "Prefer email? Write to us at",
};

export const contactMap = {
  eyebrow: "Visit us",
  title: "Where to find VOITH",
  embedUrl:
    "https://www.google.com/maps?q=VOITH%20Complex%2C%20Dhumbarahi%2C%20Kathmandu%2C%20Nepal&z=15&output=embed",
  embedTitle: "VOITH Complex, Dhumbarahi, Kathmandu",
};

export const contactPage = {
  metaTitle: "Contact · VOITH",
};

export type ContactOffice = {
  city: string;
  role: string;
  addressLines: string[];
  hours: string;
};

export const contactOffices: ContactOffice[] = [
  {
    city: "Kathmandu, Head Office",
    role: "VOITH Complex",
    addressLines: [
      "VOITH Complex",
      "Ananda Nagar, Dhumbarahi",
      "P.O. BOX: 233/2640",
      "Kathmandu, Nepal",
    ],
    hours: "Sun – Fri · 09:00 – 18:00 NPT",
  },
  {
    city: "Nuwakot, Quarry & Plant",
    role: "TCLI · TMCC · Huaxin Cement Narayani",
    addressLines: [
      "Tadi Cement & Lime Industries",
      "Suryagadhi Rural Municipality-05",
      "Nuwakot District, Bagmati Province",
    ],
    hours: "Sun – Fri · 08:00 – 17:00 NPT",
  },
  {
    city: "Nationwide, Dealer Network",
    role: "UTS & Vaidya Energy",
    addressLines: [
      "Toyota dealerships and Ather experience centres",
      "across all seven provinces of Nepal",
      "30+ Ather Grid fast-chargers nationwide",
    ],
    hours: "Mon – Sat · 10:00 – 19:00 NPT",
  },
];

export const contactTopics = [
  "General inquiry",
  "Toyota / vehicle sales",
  "Ather / EV inquiry",
  "Construction & cement",
  "Hospitality (Sasvata)",
  "Partnerships / press",
  "Careers",
] as const;
