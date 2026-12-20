import { f, type ContentType } from "../fields.js";

export const milestoneType: ContentType = {
  name: "milestone",
  label: "Milestone",
  pluralLabel: "Milestones",
  description: "News-style stories shown on the home page and at /milestones/…",
  kind: "collection",
  group: "Stories",
  icon: "flag",
  titleField: "title",
  subtitleField: "date",
  imageField: "heroImage",
  slugField: "slug",
  tabs: [
    { label: "Summary", fields: ["title", "slug", "date", "category", "description", "heroImage"] },
    { label: "Article", fields: ["body"] },
  ],
  fields: [
    f.text("title", "Title", { required: true }),
    f.slug("slug", "URL slug", { from: "title", width: "half" }),
    f.text("date", "Date label", { required: true, width: "half", placeholder: "December 2025" }),
    f.text("category", "Category", { required: true, placeholder: "Mobility · Two-Wheelers" }),
    f.textarea("description", "Summary", { required: true, help: "Shown on cards and under the title." }),
    f.image("heroImage", "Hero image", { required: true }),
    f.richtext("body", "Article", { help: "The full story shown on the milestone page." }),
  ],
};
