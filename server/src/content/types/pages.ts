/**
 * Single-instance content: site settings, the landing page, every inner page and
 * the Nepal footprint map. Each mirrors one part of the site's ContentBundle
 * (src/lib/cms-types.ts) and says where it sits in the bundle (`bundlePath`).
 */
import { f, pageHeroFields, type ContentType, type Field } from "../fields.js";

/** Landing page sections, in the site's default order (HomeSectionKey on the site). */
export const HOME_SECTION_KEYS = [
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
] as const;

export const HOME_SECTION_LABELS: Record<(typeof HOME_SECTION_KEYS)[number], string> = {
  hero: "Hero",
  brandStatement: "Brand statement",
  founder: "Founder spotlight",
  philosophy: "Vision, mission & values",
  businesses: "Our businesses",
  global: "Nationwide presence & map",
  milestones: "Milestones",
  history: "History timeline",
  future: "Future projects",
  testimonials: "Testimonials",
};

/** The four fixed sector addresses. */
const SECTOR_OPTIONS = [
  { value: "mobility", label: "Mobility" },
  { value: "construction", label: "Construction" },
  { value: "hospitality", label: "Hospitality" },
  { value: "diversified", label: "Diversified" },
];

const LINE_BREAK_HELP = "Press Enter to start a new line on the site.";

const linkFields = (labelPlaceholder = "Industries", hrefPlaceholder = "/industries"): Field[] => [
  f.text("label", "Label", { required: true, width: "half", placeholder: labelPlaceholder }),
  f.url("href", "Link", { required: true, width: "half", placeholder: hrefPlaceholder }),
];

const hero = () =>
  f.group("hero", "Page header", pageHeroFields(), {
    help: "The large banner at the top of the page.",
  });

const metaTitle = (placeholder: string) =>
  f.text("metaTitle", "Browser tab title", {
    required: true,
    placeholder,
    help: "Also used by search engines and when the page is shared.",
  });

const personFields: Field[] = [
  f.text("name", "Name", { required: true, width: "half" }),
  f.text("initials", "Initials", {
    required: true,
    width: "half",
    maxLength: 4,
    help: "Shown when there is no photo.",
  }),
  f.text("role", "Role", { width: "half" }),
  f.text("badge", "Badge", { width: "half", placeholder: "Founder" }),
  f.image("image", "Photo"),
  f.textarea("bio", "Biography", { help: "People with a biography open a detail window when clicked." }),
];

/* ─────────────────────────────── site ─────────────────────────────── */

export const siteType: ContentType = {
  name: "site",
  label: "Site settings",
  description: "Company details, navigation, footer and the values shown across the site.",
  kind: "singleton",
  group: "Site",
  icon: "settings",
  bundlePath: ["site"],
  previewPath: "/",
  tabs: [
    { label: "Company", fields: ["companyFullName", "foundedYear", "navLogo", "metaTitle", "metaDescription"] },
    { label: "Contact & social", fields: ["email", "addressLines", "social"] },
    { label: "Vision & values", fields: ["vision", "mission", "values", "globalFeatures"] },
    { label: "Navigation", fields: ["nav", "industryDropdown"] },
    { label: "Footer", fields: ["footer"] },
  ],
  fields: [
    f.text("companyFullName", "Company name", { required: true, width: "half" }),
    f.number("foundedYear", "Founded in", {
      required: true,
      width: "half",
      min: 1800,
      max: 2100,
      help: 'Used to work out "years since founding" across the site.',
    }),
    f.image("navLogo", "Logo", { required: true, help: "Shown in the menu bar and the footer." }),
    f.text("metaTitle", "Home page browser tab title", { required: true }),
    f.textarea("metaDescription", "Search engine description", {
      required: true,
      maxLength: 300,
      help: "One or two sentences shown under the site's name in search results.",
    }),
    f.text("email", "Main email", { required: true }),
    f.list("addressLines", "Address", "string", { itemName: "line", help: "One line per row." }),
    f.list("social", "Social links", linkFields("Facebook", "https://facebook.com/…"), {
      itemLabel: "label",
      itemName: "social link",
    }),
    f.textarea("vision", "Vision", { required: true }),
    f.textarea("mission", "Mission", { required: true }),
    f.list("values", "Values", "string", { itemName: "value" }),
    f.list(
      "globalFeatures",
      "Feature cards",
      [
        f.text("icon", "Icon", { required: true, width: "third", maxLength: 8, help: "An emoji, e.g. 🤝" }),
        f.text("title", "Title", { required: true, width: "half" }),
        f.textarea("description", "Description"),
      ],
      {
        itemLabel: "title",
        itemName: "card",
        help: 'Shown in "Nationwide presence" on the home page and "Global reach" on Industries.',
      },
    ),
    f.group("nav", "Menu bar", [
      f.list("links", "Menu links", linkFields(), {
        itemLabel: "label",
        itemName: "link",
        help: "The link to /industries opens the sector menu.",
      }),
      f.text("estLabel", "Small label", { width: "third", placeholder: "Est. 1964" }),
      f.text("ctaLabel", "Button text", { required: true, width: "third" }),
      f.url("ctaHref", "Button link", { required: true, width: "third" }),
      f.image("partnerLogo", "Partner badge"),
      f.url("partnerHref", "Partner link", { width: "half" }),
      f.text("partnerTitle", "Partner name", { width: "half", help: "Tooltip and alt text for the badge." }),
    ]),
    f.list(
      "industryDropdown",
      "Sector menu",
      [
        f.select("slug", "Sector", SECTOR_OPTIONS, { required: true, width: "half" }),
        f.text("label", "Label", { required: true, width: "half" }),
        f.text("tagline", "Tagline"),
      ],
      { itemLabel: "label", itemName: "sector", uniqueBy: "slug", help: "The drop-down under Industries." },
    ),
    f.group("footer", "Footer", [
      f.text("linksHeading", "Links heading", { width: "half" }),
      f.list("links", "Footer links", linkFields(), { itemLabel: "label", itemName: "link" }),
      f.text("socialHeading", "Social heading", { width: "half" }),
      f.text("contactHeading", "Contact heading", { width: "half" }),
      f.text("rightsText", "Copyright line", { help: 'Shown after "© {year} {company name}."' }),
    ]),
  ],
};

/* ─────────────────────────────── home ─────────────────────────────── */

export const homeType: ContentType = {
  name: "home",
  label: "Landing page",
  description: "Every section of the home page, plus which sections show and in what order.",
  kind: "singleton",
  group: "Site",
  icon: "home",
  bundlePath: ["home"],
  previewPath: "/",
  tabs: [
    { label: "Sections", fields: ["sections"] },
    { label: "Hero", fields: ["hero"] },
    { label: "Brand statement", fields: ["brandStatement"] },
    { label: "Founder", fields: ["founder"] },
    { label: "Philosophy", fields: ["philosophy"] },
    { label: "Businesses", fields: ["businesses"] },
    { label: "Presence", fields: ["global"] },
    { label: "Milestones", fields: ["milestones"] },
    { label: "History", fields: ["history"] },
    { label: "Future", fields: ["future"] },
    { label: "Testimonials", fields: ["testimonials"] },
  ],
  fields: [
    f.list(
      "sections",
      "Sections",
      [
        f.select(
          "key",
          "Section",
          HOME_SECTION_KEYS.map((k) => ({ value: k, label: HOME_SECTION_LABELS[k] })),
          { required: true, readOnly: true },
        ),
        f.boolean("enabled", "Shown"),
      ],
      {
        widget: "section-order",
        fixed: true,
        min: HOME_SECTION_KEYS.length,
        max: HOME_SECTION_KEYS.length,
        uniqueBy: "key",
        itemLabel: "key",
        help: "Drag to reorder the home page. Switch a section off to hide it.",
      },
    ),
    f.group("hero", "Hero", [
      f.text("eyebrow", "Eyebrow"),
      f.text("titleAccent", "Headline: red word", { required: true, width: "third", placeholder: "VOITH" }),
      f.text("title", "Headline: rest", { required: true, width: "full" }),
      f.text("badgeLabel", "Badge", { width: "half", placeholder: "Founded 1964" }),
      f.textarea("lead", "Intro paragraph"),
      f.text("ctaLabel", "Button text", { width: "half" }),
      f.url("ctaHref", "Button link", { width: "half" }),
      f.textarea("statLabel", "Caption under the years number", { help: LINE_BREAK_HELP }),
      f.text("panelHeading", "Company panel heading", {
        width: "half",
        help: "The list itself comes from Industries.",
      }),
      f.text("marqueeLabel", "Logo strip label", { width: "half", help: "Logos come from Industries." }),
      f.text("contactTitle", "Contact card title", { width: "third" }),
      f.text("contactSub", "Contact card text", { width: "third" }),
      f.url("contactHref", "Contact card link", { width: "third" }),
    ]),
    f.group("brandStatement", "Brand statement", [
      f.image("logo", "Logo"),
      f.text("logoAlt", "Logo description", { width: "half", help: "For screen readers." }),
      f.text("accent", "Red first word", { width: "half", placeholder: "We" }),
      f.textarea("body", "Statement", { required: true }),
    ]),
    f.group("founder", "Founder spotlight", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("name", "Name", { required: true, width: "half" }),
      f.list("paragraphs", "Story", "string", { itemType: "textarea", itemName: "paragraph" }),
      f.image("photo", "Photo"),
      f.group("yatraPdf", "Book download", [
        f.file("href", "PDF", { accept: "file", width: "half" }),
        f.text("label", "Link text", { width: "half" }),
      ]),
    ]),
    f.group("philosophy", "Vision, mission & values", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("title", "Title", { width: "half" }),
      f.textarea("lead", "Intro"),
      f.text("visionLabel", "Vision label", { width: "third" }),
      f.text("missionLabel", "Mission label", { width: "third" }),
      f.text("valuesLabel", "Values label", { width: "third" }),
    ], { help: "The vision, mission and values text is edited in Site settings." }),
    f.group("businesses", "Our businesses", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("title", "Title", { width: "half" }),
      f.textarea("lead", "Intro"),
      f.text("linkLabel", "Card link text", { width: "half", placeholder: "Explore" }),
      f.list(
        "items",
        "Sector cards",
        [
          f.select("sectorSlug", "Links to sector", SECTOR_OPTIONS, { required: true, width: "half" }),
          f.text("category", "Title", { required: true, width: "half" }),
          f.text("sub", "Subtitle", { width: "half" }),
          f.color("color", "Accent colour", { width: "half" }),
          f.textarea("description", "Description"),
          f.image("image", "Image"),
        ],
        { itemLabel: "category", itemName: "card", help: "Also used for the sector stack on the Industries page." },
      ),
    ]),
    f.group("global", "Nationwide presence", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.textarea("title", "Headline", { help: LINE_BREAK_HELP }),
      f.text("titleAccent", "Headline: red last line", { width: "half" }),
      f.textarea("description", "Description"),
    ], { help: "Feature cards are edited in Site settings; the map in Footprint map." }),
    f.group("milestones", "Milestones", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("title", "Title", { width: "half" }),
      f.textarea("lead", "Intro"),
      f.text("readMoreLabel", "Read more text", { width: "half" }),
    ], { help: "The stories themselves are under Milestones." }),
    f.group("history", "History timeline", [
      f.text("kicker", "Kicker", { width: "third" }),
      f.text("title", "Title", { width: "third" }),
      f.text("titleAccent", "Title: red part", { width: "third" }),
      f.textarea("intro", "Intro", {
        help: "{count} becomes the number of timeline entries; {from} and {to} the first and last year.",
      }),
    ], { help: "Timeline entries are edited on the Impact page." }),
    f.group("future", "Future projects", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("title", "Title", { width: "half" }),
    ], { help: "Projects are edited on the Future page." }),
    f.group("testimonials", "Testimonials", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("title", "Title", { width: "half" }),
      f.list(
        "items",
        "Testimonials",
        [
          f.textarea("quote", "Quote", { required: true }),
          f.text("author", "Name", { required: true, width: "half" }),
          f.text("role", "Role", { width: "half" }),
        ],
        { itemLabel: "author", itemName: "testimonial", help: "The first one is featured on the Impact page." },
      ),
    ]),
  ],
};

/* ─────────────────────────────── pages ─────────────────────────────── */

export const industriesPageType: ContentType = {
  name: "page-industries",
  label: "Industries page",
  description: "Header and headings of /industries. Sectors and companies are under Industries.",
  kind: "singleton",
  group: "Pages",
  icon: "building-factory",
  bundlePath: ["pages", "industries"],
  previewPath: "/industries",
  fields: [
    metaTitle("Industries | VOITH"),
    hero(),
    f.text("sectorsHeading", "Sectors heading"),
    f.text("globalHeading", "Global reach heading"),
    f.text("milestonesHeading", "Milestones heading"),
  ],
};

export const impactPageType: ContentType = {
  name: "page-impact",
  label: "Impact page",
  description: "The /impact page, including the story timeline also shown on the home page.",
  kind: "singleton",
  group: "Pages",
  icon: "heart-handshake",
  bundlePath: ["pages", "impact"],
  previewPath: "/impact",
  tabs: [
    { label: "Header", fields: ["metaTitle", "hero", "missionLabel", "visionLabel", "valuesLabel"] },
    { label: "Voices", fields: ["voices"] },
    { label: "Timeline", fields: ["timeline"] },
  ],
  fields: [
    metaTitle("Impact | VOITH"),
    hero(),
    f.text("missionLabel", "Mission label", { width: "third" }),
    f.text("visionLabel", "Vision label", { width: "third" }),
    f.text("valuesLabel", "Values label", { width: "third" }),
    f.group("voices", "Voices", [
      f.text("heading", "Heading"),
      f.file("video", "Video", { accept: "video", width: "half" }),
      f.image("videoPoster", "Video cover image", { width: "half" }),
      f.text("moreEyebrow", "More voices eyebrow", { width: "third" }),
      f.text("moreTitle", "More voices title", { width: "third" }),
      f.textarea("moreLead", "More voices intro"),
    ], { help: "Testimonials come from the landing page; the first one sits beside the video." }),
    f.group("timeline", "Story timeline", [
      f.text("kicker", "Kicker", { width: "third" }),
      f.text("title", "Title", { width: "third" }),
      f.text("titleAccent", "Title: red part", { width: "third" }),
      f.textarea("intro", "Intro"),
      f.list(
        "items",
        "Timeline entries",
        [
          f.text("year", "Year", { required: true, width: "third" }),
          f.text("chipLabel", "Chip label", { required: true, width: "third" }),
          f.text("topic", "Title", { required: true, width: "third" }),
          f.textarea("body", "Story", { help: "Leave a blank line between paragraphs." }),
          f.image("image", "Image", { required: true }),
          f.text("imagePosition", "Image framing", { placeholder: "center 30%" }),
        ],
        { itemLabel: "topic", itemName: "entry" },
      ),
    ]),
  ],
};

export const peoplePageType: ContentType = {
  name: "page-people",
  label: "People page",
  description: "Founder, management and the VOITH family on /people.",
  kind: "singleton",
  group: "Pages",
  icon: "users",
  bundlePath: ["pages", "people"],
  previewPath: "/people",
  tabs: [
    { label: "Header", fields: ["metaTitle", "hero"] },
    { label: "Founder", fields: ["founderEyebrow", "founder"] },
    { label: "Management", fields: ["managementHeading", "management"] },
    { label: "Family", fields: ["familyHeading", "familyLead", "familyStats", "familyTeams"] },
  ],
  fields: [
    metaTitle("People | VOITH"),
    hero(),
    f.text("founderEyebrow", "Founder eyebrow"),
    f.group("founder", "Founder", personFields),
    f.text("managementHeading", "Management heading"),
    f.list("management", "Management", personFields, { itemLabel: "name", itemName: "person" }),
    f.text("familyHeading", "Family heading"),
    f.textarea("familyLead", "Family intro", {
      help: "The intro, figures and teams show only when the live staff directory is unavailable.",
    }),
    f.list("familyStats", "Family figures", [
      f.text("value", "Value", { required: true, width: "half" }),
      f.text("label", "Label", { required: true, width: "half" }),
    ], { itemLabel: "label", itemName: "figure" }),
    f.list(
      "familyTeams",
      "Teams",
      [
        f.text("business", "Business", { required: true, width: "half" }),
        f.text("unit", "Unit", { width: "half" }),
        f.textarea("description", "Description"),
        f.list("members", "Members", personFields, { itemLabel: "name", itemName: "member" }),
      ],
      { itemLabel: "business", itemName: "team" },
    ),
  ],
};

export const futurePageType: ContentType = {
  name: "page-future",
  label: "Future page",
  description: "Upcoming projects on /future, also shown on the home page.",
  kind: "singleton",
  group: "Pages",
  icon: "rocket",
  bundlePath: ["pages", "future"],
  previewPath: "/future",
  fields: [
    metaTitle("Future | VOITH"),
    hero(),
    f.text("eyebrow", "Projects eyebrow", { width: "half" }),
    f.text("title", "Projects title", { width: "half" }),
    f.list(
      "items",
      "Projects",
      [
        f.text("title", "Title", { required: true }),
        f.text("category", "Category", { required: true, width: "half", placeholder: "Hospitality" }),
        f.text("status", "Status", { width: "half", placeholder: "Opening Oct 2026" }),
        f.textarea("description", "Description"),
        f.image("image", "Image", { required: true }),
      ],
      { itemLabel: "title", itemName: "project" },
    ),
  ],
};

export const contactPageType: ContentType = {
  name: "page-contact",
  label: "Contact page",
  description: "Phone numbers, emails, the form panel and the map on /contact.",
  kind: "singleton",
  group: "Pages",
  icon: "mail",
  bundlePath: ["pages", "contact"],
  previewPath: "/contact",
  tabs: [
    { label: "Header", fields: ["metaTitle", "hero"] },
    { label: "Phones & emails", fields: ["channels"] },
    { label: "Form panel", fields: ["form"] },
    { label: "Map", fields: ["map"] },
  ],
  fields: [
    metaTitle("Contact | VOITH"),
    hero(),
    f.group("channels", "Phones & emails", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("title", "Title", { width: "half" }),
      f.textarea("lead", "Intro"),
      f.text("emailLabel", "Emails heading", { width: "half" }),
      f.text("phoneLabel", "Phones heading", { width: "half" }),
      f.list("emails", "Emails", [
        f.text("label", "Label", { required: true, width: "half" }),
        f.text("address", "Email address", { required: true, width: "half" }),
      ], { itemLabel: "label", itemName: "email" }),
      f.list("phones", "Phone numbers", [
        f.text("label", "Label", { required: true, width: "half" }),
        f.text("number", "Number", { required: true, width: "half" }),
      ], { itemLabel: "label", itemName: "phone number" }),
      f.text("hoursDays", "Opening days", { width: "half", placeholder: "Sunday – Friday" }),
      f.text("hoursTime", "Opening hours", { width: "half", placeholder: "10:00 AM – 6:00 PM" }),
    ]),
    f.group("form", "Form panel", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("title", "Title", { width: "half" }),
      f.textarea("lead", "Intro"),
      f.text("emailLabel", "Email label", { width: "third" }),
      f.text("hoursLabel", "Hours label", { width: "third" }),
      f.text("hours", "Hours", { width: "third" }),
      f.text("followLabel", "Social heading", { width: "half" }),
      f.text("formTitle", "Form title", { width: "half" }),
      f.text("formSubtitle", "Form subtitle"),
      f.text("submitLabel", "Send button text", { width: "half" }),
      f.text("note", "Note under the button", {
        width: "half",
        help: "Followed by the main email from Site settings.",
      }),
    ], { help: "Messages sent with this form arrive in the admin Inbox." }),
    f.group("map", "Map", [
      f.text("eyebrow", "Eyebrow", { width: "half" }),
      f.text("title", "Title", { width: "half" }),
      f.url("embedUrl", "Google Maps embed link", {
        help: "In Google Maps: Share → Embed a map → copy the src address.",
      }),
      f.text("embedTitle", "Map description", { help: "For screen readers." }),
    ]),
  ],
};

export const whyPageType: ContentType = {
  name: "page-why",
  label: "Why Choose Us page",
  description: "The /why-choose-us page.",
  kind: "singleton",
  group: "Pages",
  icon: "award",
  bundlePath: ["pages", "why"],
  previewPath: "/why-choose-us",
  fields: [
    metaTitle("Why Choose Us | VOITH"),
    hero(),
    f.text("eyebrow", "Eyebrow", { width: "half" }),
    f.text("title", "Title", { width: "half" }),
    f.textarea("lead", "Intro"),
    f.list(
      "reasons",
      "Reasons",
      [
        f.text("stat", "Figure", { width: "third", placeholder: "60+" }),
        f.text("title", "Title", { required: true, width: "half" }),
        f.textarea("description", "Description"),
      ],
      { itemLabel: "title", itemName: "reason" },
    ),
    f.textarea("closing", "Closing paragraph"),
    f.text("ctaLabel", "Button text", { width: "half" }),
    f.url("ctaHref", "Button link", { width: "half" }),
  ],
};

export const legalPageType: ContentType = {
  name: "page-legal",
  label: "Legal page",
  description: "Privacy, terms and other notices on /legal.",
  kind: "singleton",
  group: "Pages",
  icon: "scale",
  bundlePath: ["pages", "legal"],
  previewPath: "/legal",
  fields: [
    metaTitle("Legal | VOITH"),
    hero(),
    f.text("updated", "Last updated", { placeholder: "December 2026" }),
    f.list(
      "sections",
      "Sections",
      [
        f.text("title", "Title", { required: true, width: "half" }),
        f.slug("id", "Anchor", {
          from: "title",
          width: "half",
          help: "Used in links such as /legal#privacy.",
        }),
        f.list("paragraphs", "Paragraphs", "string", { itemType: "textarea", itemName: "paragraph" }),
      ],
      { itemLabel: "title", itemName: "section", uniqueBy: "id" },
    ),
  ],
};

/* ──────────────────────────── footprint ──────────────────────────── */

export const footprintType: ContentType = {
  name: "footprint",
  label: "Footprint map",
  description: "The Nepal map in the home page's Nationwide presence section.",
  kind: "singleton",
  group: "Site",
  icon: "map-pin",
  bundlePath: ["footprint"],
  previewPath: "/#global",
  tabs: [
    { label: "Map & labels", fields: ["image", "imageAlt", "legendTitle", "automotiveLabel", "othersLabel", "caption"] },
    { label: "Brands", fields: ["brands"] },
    { label: "Pins", fields: ["dots"] },
  ],
  fields: [
    f.image("image", "Map image", { required: true }),
    f.text("imageAlt", "Map description", { help: "For screen readers." }),
    f.text("legendTitle", "Legend title", { width: "third" }),
    f.text("automotiveLabel", "Automotive group label", { width: "third" }),
    f.text("othersLabel", "Other group label", { width: "third" }),
    f.textarea("caption", "Caption"),
    f.list(
      "brands",
      "Brands",
      [
        f.text("name", "Name", { required: true, width: "half" }),
        f.slug("key", "Key", { from: "name", width: "half", help: "Pins refer to a brand by this key." }),
        f.color("color", "Pin colour", { required: true, width: "third" }),
        f.select("group", "Legend group", [
          { value: "automotive", label: "Automotive" },
          { value: "others", label: "Others" },
        ], { required: true, width: "third" }),
        f.text("note", "Note", { width: "third" }),
      ],
      { itemLabel: "name", itemName: "brand", uniqueBy: "key" },
    ),
    f.list(
      "dots",
      "Pins",
      [
        f.text("id", "ID", { required: true, width: "half" }),
        f.text("brand", "Brand key", { required: true, width: "half" }),
        f.number("x", "Across (%)", { required: true, width: "third", min: 0, max: 100, step: 0.01 }),
        f.number("y", "Down (%)", { required: true, width: "third", min: 0, max: 100, step: 0.01 }),
        f.number("size", "Size", { width: "third", min: 0.2, max: 5, step: 0.1, help: "1 = standard." }),
        f.text("city", "City", { width: "half" }),
        f.text("label", "Label", { width: "half" }),
      ],
      {
        widget: "map-dots",
        itemLabel: "id",
        itemName: "pin",
        uniqueBy: "id",
        help: "Click the map to add a pin; drag pins to move them.",
      },
    ),
  ],
};

export const singletonTypes: ContentType[] = [
  siteType,
  homeType,
  footprintType,
  industriesPageType,
  impactPageType,
  peoplePageType,
  futurePageType,
  contactPageType,
  whyPageType,
  legalPageType,
];
