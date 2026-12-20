import { cache } from "react";
import { draftMode } from "next/headers";
import type { ContentBundle } from "./cms-types";
import { loadBundle } from "./cms-load";

/** Cache tag for every CMS fetch; `/api/revalidate` invalidates it. */
export const CMS_TAG = "cms";

/**
 * Logs each distinct CMS warning at most once a minute per server process,
 * so an API outage doesn't print one line for every page rendered.
 */
const WARN_INTERVAL_MS = 60_000;
const lastWarned = new Map<string, number>();
function warn(message: string): void {
  const now = Date.now();
  const last = lastWarned.get(message);
  if (last !== undefined && now - last < WARN_INTERVAL_MS) return;
  lastWarned.set(message, now);
  console.warn(message);
}

async function isDraftMode(): Promise<boolean> {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    // Outside a request scope (e.g. generateStaticParams, sitemap at build).
    return false;
  }
}

/**
 * The whole site's content, once per request (React `cache`).
 *
 * Published content is cached by Next under the `cms` tag for up to an hour
 * (publishing in the admin revalidates the tag immediately). In draft mode
 * the API is asked for drafts on every request. If the API is unset, down,
 * slow (3 s) or incomplete, the bundled `src/data` content is used instead.
 */
export const getContent = cache(async (): Promise<ContentBundle> => {
  const draft = await isDraftMode();
  return loadBundle(fetch, {
    baseUrl: process.env.CMS_API_URL,
    draft,
    previewToken: process.env.CMS_PREVIEW_TOKEN,
    init: { next: { tags: [CMS_TAG], revalidate: 3600 } },
    warn,
  });
});
