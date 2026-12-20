import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";
import createMDX from "@next/mdx";

const root = path.dirname(fileURLToPath(import.meta.url));

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

/**
 * Without Cloudinary, uploaded files are served by the CMS API itself
 * (`${CMS_API_URL}/uploads/…`), so the image optimizer must accept that origin too.
 */
function cmsUploadsPattern(): RemotePattern[] {
  const raw = process.env.CMS_API_URL?.trim();
  if (!raw) return [];
  try {
    const url = new URL(raw);
    return [
      {
        protocol: url.protocol === "https:" ? "https" : "http",
        hostname: url.hostname,
        port: url.port,
        pathname: "/uploads/**",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Allow .mdx files to be treated as pages/modules.
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
  // Prevent Next from using the wrong workspace root (extra lockfile in home folder).
  outputFileTracingRoot: root,
  images: {
    // CMS images live on Cloudinary, or on the CMS API when Cloudinary isn't set up.
    // The CMS only accepts images from these places (server/src/content/validate.ts).
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
      ...cmsUploadsPattern(),
    ],
  },
};

const withMDX = createMDX();

export default withMDX(nextConfig);
