import type { MetadataRoute } from "next";
import {
  sectorOrder,
  sectorPages,
  allCompanyParams,
  allChildBrandParams,
} from "@/data/industries";
import { milestones } from "@/data/impact";

/**
 * Dynamic sitemap — lists every public page so search engines can discover
 * and index the full site. Next.js serves this at /sitemap.xml.
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.SITE_URL ?? "https://voith.com.np";
  const now = new Date();

  // ── Static pages ──────────────────────────────────────────────
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`,            lastModified: now, changeFrequency: "weekly",  priority: 1.0 },
    { url: `${baseUrl}/industries`, lastModified: now, changeFrequency: "weekly",  priority: 0.9 },
    { url: `${baseUrl}/impact`,     lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/people`,     lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/future`,     lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/contact`,    lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];

  // ── Sector landing pages  /industries/[slug] ──────────────────
  const sectorLandings: MetadataRoute.Sitemap = sectorOrder.map((slug) => ({
    url: `${baseUrl}/industries/${slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // ── Company pages  /industries/[slug]/[company] ───────────────
  const companyPages: MetadataRoute.Sitemap = allCompanyParams().map(
    ({ slug, company }) => ({
      url: `${baseUrl}/industries/${slug}/${company}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    }),
  );

  // ── Brand pages  /industries/[slug]/[company]/[brand] ─────────
  const brandPages: MetadataRoute.Sitemap = allChildBrandParams().map(
    ({ slug, company, brand }) => ({
      url: `${baseUrl}/industries/${slug}/${company}/${brand}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    }),
  );

  // ── Milestone detail pages  /milestones/[slug] ────────────────
  const milestonePages: MetadataRoute.Sitemap = milestones.map((m) => ({
    url: `${baseUrl}/milestones/${m.slug}`,
    lastModified: now,
    changeFrequency: "yearly",
    priority: 0.5,
  }));

  return [
    ...staticPages,
    ...sectorLandings,
    ...companyPages,
    ...brandPages,
    ...milestonePages,
  ];
}
