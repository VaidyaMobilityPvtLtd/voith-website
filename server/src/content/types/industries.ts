import { f, type ContentType, type Field } from "../fields.js";

const statFields = [
  f.text("value", "Value", { required: true, width: "half", placeholder: "55+" }),
  f.text("label", "Label", { required: true, width: "half" }),
];

const highlightFields = [
  f.text("title", "Title", { required: true }),
  f.textarea("description", "Description"),
];

/** Rich page content for companies and brands (BrandDetail on the site). */
export const brandDetailFields: Field[] = [
  f.text("established", "Established line", {
    width: "half",
    placeholder: "Established · August 2021",
  }),
  f.text("origin", "Origin / manufacturer", {
    width: "half",
    placeholder: "Toyota Motor Corporation, Japan",
  }),
  f.list("intro", "Overview paragraphs", "string", { itemType: "textarea", itemName: "paragraph" }),
  f.list("stats", "Key figures", statFields, { itemLabel: "label", itemName: "figure" }),
  f.list("highlights", "Highlights", highlightFields, { itemLabel: "title", itemName: "highlight" }),
  f.text("lineupLabel", "Lineup heading", { placeholder: "Models available in Nepal" }),
  f.list(
    "lineup",
    "Lineup",
    [
      f.text("category", "Category", { required: true }),
      f.list("items", "Models / products", "string", { itemName: "model" }),
    ],
    { itemLabel: "category", itemName: "group" },
  ),
  f.list("services", "Services offered", "string", { itemName: "service" }),
  f.text("locationsLabel", "Locations heading"),
  f.list(
    "locations",
    "Locations",
    [
      f.text("name", "Name", { required: true, width: "half" }),
      f.text("kind", "Type", { width: "half", placeholder: "Showroom & Service Center" }),
      f.textarea("address", "Address"),
      f.text("phone", "Phone", { width: "third" }),
      f.text("email", "Email", { width: "third" }),
      f.text("hours", "Hours", { width: "third" }),
    ],
    { itemLabel: "name", itemName: "location" },
  ),
];

const identityFields: Field[] = [
  f.text("name", "Name", { required: true, width: "half" }),
  f.slug("slug", "URL slug", { from: "name", width: "half" }),
  f.text("mark", "Short mark", {
    required: true,
    width: "half",
    maxLength: 8,
    help: "Initials shown in the placeholder badge, e.g. UTS.",
  }),
  f.text("role", "Tagline", { required: true, width: "half" }),
  f.textarea("description", "Short description", { required: true }),
  f.url("website", "Official website", { placeholder: "https://" }),
  f.boolean("comingSoon", "Coming soon", {
    help: "Hides the details and shows a Coming Soon state.",
  }),
];

export const sectorType: ContentType = {
  name: "sector",
  label: "Sector",
  pluralLabel: "Sectors",
  kind: "collection",
  fixed: true,
  group: "Industries",
  icon: "building-factory-2",
  titleField: "label",
  subtitleField: "title",
  imageField: "heroImage",
  slugField: "slug",
  tabs: [
    { label: "Basics", fields: ["label", "slug", "letter", "color", "eyebrow"] },
    { label: "Hero", fields: ["title", "description", "stat", "statLabel", "heroImage"] },
    { label: "Story", fields: ["intro", "stats", "highlights", "closing"] },
  ],
  fields: [
    f.text("label", "Name", { required: true, width: "half" }),
    f.slug("slug", "URL slug", {
      width: "half",
      readOnly: true,
      help: "Fixed: the four sector addresses are part of the site structure.",
    }),
    f.text("letter", "Letter", { required: true, width: "third", maxLength: 2 }),
    f.color("color", "Accent colour", { required: true, width: "third" }),
    f.text("eyebrow", "Eyebrow", { width: "third", placeholder: "Sector 01" }),
    f.text("title", "Title", { required: true }),
    f.textarea("description", "Description", { required: true }),
    f.text("stat", "Highlight number", { width: "half" }),
    f.text("statLabel", "Highlight label", { width: "half" }),
    f.image("heroImage", "Hero image", { required: true }),
    f.textarea("intro", "Introduction"),
    f.list("stats", "Key figures", statFields, { itemLabel: "label", itemName: "figure" }),
    f.list("highlights", "Highlights", highlightFields, { itemLabel: "title", itemName: "highlight" }),
    f.textarea("closing", "Closing line"),
  ],
};

export const companyType: ContentType = {
  name: "company",
  label: "Company",
  pluralLabel: "Companies",
  kind: "collection",
  parent: "sector",
  group: "Industries",
  icon: "building",
  titleField: "name",
  subtitleField: "role",
  imageField: "image",
  slugField: "slug",
  tabs: [
    {
      label: "Basics",
      fields: [
        "name",
        "slug",
        "mark",
        "role",
        "description",
        "website",
        "heroTitle",
        "status",
        "comingSoon",
        "childGroups",
      ],
    },
    { label: "Images", fields: ["image", "heroImagePosition", "logo"] },
    { label: "Page content", fields: ["detail"] },
  ],
  fields: [
    ...identityFields,
    f.text("heroTitle", "Short name for the home hero list", {
      help: "Optional. Used when the full name is too long.",
    }),
    f.text("status", "Status badge", {
      help: 'Shown on cards without hiding details, e.g. "Opening 13 Oct 2026".',
    }),
    f.list("childGroups", "Brand groups", "string", {
      itemName: "group",
      help: "Optional headings that split this company's brands, e.g. Four Wheelers / Two Wheelers.",
    }),
    f.image("image", "Card & hero image"),
    f.text("heroImagePosition", "Hero image framing", {
      placeholder: "center 58%",
      help: "Optional. Which part of the image stays visible in the page hero (CSS background-position).",
    }),
    f.image("logo", "Logo", { help: "Shown on brand cards and the logo marquee." }),
    f.group("detail", "Page content", brandDetailFields),
  ],
};

export const brandType: ContentType = {
  name: "brand",
  label: "Brand",
  pluralLabel: "Brands",
  kind: "collection",
  parent: "company",
  group: "Industries",
  icon: "tag",
  titleField: "name",
  subtitleField: "role",
  imageField: "logo",
  slugField: "slug",
  tabs: [
    {
      label: "Basics",
      fields: ["name", "slug", "mark", "role", "description", "website", "category", "comingSoon"],
    },
    { label: "Images", fields: ["image", "logo"] },
    { label: "Page content", fields: ["detail"] },
  ],
  fields: [
    ...identityFields,
    f.text("category", "Group", {
      help: "Must match one of the company's brand groups (e.g. Two Wheelers).",
    }),
    f.image("image", "Card & hero image"),
    f.image("logo", "Logo"),
    f.group("detail", "Page content", brandDetailFields),
  ],
};
