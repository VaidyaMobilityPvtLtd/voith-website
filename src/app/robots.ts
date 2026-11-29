import type { MetadataRoute } from "next";

/**
 * robots.txt — allow every crawler to index every page.
 * Next.js serves this automatically at /robots.txt.
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.SITE_URL ?? "https://voith.com.np";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
