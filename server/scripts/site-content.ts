/**
 * The website's bundled content as a ContentBundle, with each milestone's
 * article body read from src/content/milestones/<slug>.mdx.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildFallbackBundle } from "../../src/lib/cms-fallback";
import { serverRoot } from "../src/config.js";

export const siteRoot = join(serverRoot, "..");

export function loadSiteBundle(): Record<string, unknown> {
  const bundle = buildFallbackBundle();
  for (const m of bundle.milestones) {
    const file = join(siteRoot, "src", "content", "milestones", `${m.slug}.mdx`);
    if (existsSync(file)) m.body = readFileSync(file, "utf8").trim();
  }
  return bundle as unknown as Record<string, unknown>;
}
