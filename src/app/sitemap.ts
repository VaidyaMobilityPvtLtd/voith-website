import type { MetadataRoute } from "next";
import { getContent } from "@/lib/cms";
import { allChildBrandParams, allCompanyParams } from "@/lib/content-helpers";

/**
 * Dynamic sitemap — lists every public page so search engines can discover
 * and index the full site. Next.js serves this at /sitemap.xml. Sectors,
 * companies, brands and milestones come from the CMS content.
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.SITE_URL ?? "https://voith.com.np";
  const now = new Date();
  const { sectors, milestones } = await getContent();

  // ── Static pages ──────────────────────────────────────────────
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`,               lastModified: now, changeFrequency: "weekly",  priority: 1.0 },
    { url: `${baseUrl}/industries`,    lastModified: now, changeFrequency: "weekly",  priority: 0.9 },
    { url: `${baseUrl}/impact`,        lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/people`,        lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/future`,        lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/contact`,       lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/why-choose-us`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/legal`,         lastModified: now, changeFrequency: "yearly",  priority: 0.3 },
  ];

  // ── Sector landing pages  /industries/[slug] ──────────────────
  const sectorLandings: MetadataRoute.Sitemap = sectors.map((s) => ({
    url: `${baseUrl}/industries/${s.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // ── Company pages  /industries/[slug]/[company] ───────────────
  const companyPages: MetadataRoute.Sitemap = allCompanyParams(sectors).map(
    ({ slug, company }) => ({
      url: `${baseUrl}/industries/${slug}/${company}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    }),
  );

  // ── Brand pages  /industries/[slug]/[company]/[brand] ─────────
  const brandPages: MetadataRoute.Sitemap = allChildBrandParams(sectors).map(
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
