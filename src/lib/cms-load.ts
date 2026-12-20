/**
 * Fetches the CMS content bundle and merges it with the bundled fallback.
 *
 * Pure (no `next/headers`): `getContent()` in cms.ts wraps it with Next's
 * fetch caching and draft mode; tests call it directly with a fake fetch.
 *
 * Never throws. Any failure (no URL, network error, timeout, non-2xx, bad
 * JSON) returns the fallback bundle; a response missing a top-level key (or a
 * `pages.*` key) uses the fallback for that key only. One warning is logged
 * per failure.
 */

import {
  BUNDLE_KEYS,
  PAGE_KEYS,
  type ContentBundle,
  type PagesContent,
} from "./cms-types";
import { buildFallbackBundle } from "./cms-fallback";

export const CONTENT_PATH = "/api/public/content";
export const DEFAULT_TIMEOUT_MS = 3000;

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type LoadOptions = {
  /** API origin, e.g. http://localhost:4100. Unset → fallback. */
  baseUrl?: string;
  /** Draft mode: bypass caches and send the preview token. */
  draft?: boolean;
  previewToken?: string;
  timeoutMs?: number;
  /** Extra RequestInit for the normal (published) request, e.g. Next's `next`. */
  init?: RequestInit & { next?: { tags?: string[]; revalidate?: number } };
  warn?: (message: string) => void;
  fallback?: () => ContentBundle;
};

type Plain = Record<string, unknown>;

function isPlainObject(value: unknown): value is Plain {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

class TimeoutError extends Error {
  constructor(ms: number) {
    super(`timed out after ${ms} ms`);
  }
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

export async function loadBundle(
  fetchImpl: FetchLike,
  opts: LoadOptions = {},
): Promise<ContentBundle> {
  const fallback = (opts.fallback ?? buildFallbackBundle)();
  const warn = opts.warn ?? ((message: string) => console.warn(message));
  const base = opts.baseUrl?.trim().replace(/\/+$/, "");
  if (!base) return fallback;

  const url = `${base}${CONTENT_PATH}`;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let data: unknown;
  try {
    const init: RequestInit & { next?: unknown } = opts.draft
      ? {
          cache: "no-store",
          headers: opts.previewToken
            ? { "X-Preview-Token": opts.previewToken }
            : undefined,
        }
      : { ...opts.init };
    if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
      init.signal = AbortSignal.timeout(timeoutMs);
    }
    data = await withTimeout(
      (async () => {
        const res = await fetchImpl(url, init);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })(),
      timeoutMs,
    );
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    warn(`[cms] content fetch failed (${url}): ${reason}. Using bundled content.`);
    return fallback;
  }

  if (!isPlainObject(data)) {
    warn(`[cms] content response from ${url} is not an object. Using bundled content.`);
    return fallback;
  }

  return mergeWithFallback(data, fallback, warn);
}

/**
 * Takes each top-level key (and each `pages.*` key) from the API when
 * present, else from the fallback, then normalizes the result so every
 * string/array/object the components expect exists (the API drops empty
 * values, e.g. a cleared text field or an emptied list).
 */
export function mergeWithFallback(
  data: Plain,
  fallback: ContentBundle,
  warn: (message: string) => void = () => {},
): ContentBundle {
  const missing: string[] = [];
  const merged = { ...fallback } as Plain;

  for (const key of BUNDLE_KEYS) {
    if (key === "pages") continue;
    if (data[key] === undefined || data[key] === null) missing.push(key);
    else merged[key] = data[key];
  }

  const apiPages = isPlainObject(data.pages) ? data.pages : {};
  const pages = { ...fallback.pages } as Plain;
  for (const key of PAGE_KEYS) {
    if (apiPages[key] === undefined || apiPages[key] === null) {
      missing.push(`pages.${key}`);
    } else {
      pages[key] = apiPages[key];
    }
  }
  merged.pages = pages as PagesContent;

  if (missing.length > 0) {
    warn(`[cms] content response is missing ${missing.join(", ")}; using bundled content for those.`);
  }

  return normalize(merged, fallback) as ContentBundle;
}

/* ─────────────────────────── normalization ─────────────────────────── */

/** Keys of a merged item template that some fallback items lack. */
const OPTIONAL_KEYS = Symbol("optionalKeys");

type Template = Plain & { [OPTIONAL_KEYS]?: Set<string> };

/**
 * Merges the shapes of several sample values into one template: objects are
 * merged key by key, arrays concatenated (so their items merge too), strings
 * become ''. Numbers and booleans are kept as markers but never filled in.
 * A key missing from some sample objects is recorded as optional, so it is
 * not invented when the API omits it (e.g. `detail` on a brand without one).
 */
function mergeShapes(samples: unknown[]): unknown {
  const objects = samples.filter(isPlainObject);
  if (objects.length > 0) {
    const keys = new Set(objects.flatMap((o) => Object.keys(o)));
    const out: Template = {};
    const optional = new Set<string>();
    for (const key of keys) {
      const present = objects
        .map((o) => o[key])
        .filter((v) => v !== undefined && v !== null);
      if (present.length < objects.length) optional.add(key);
      out[key] = mergeShapes(present);
    }
    out[OPTIONAL_KEYS] = optional;
    return out;
  }
  const arrays = samples.filter(Array.isArray) as unknown[][];
  if (arrays.length > 0) return arrays.flat();
  return samples[0];
}

/**
 * Fills in what the components rely on, using the fallback as the shape
 * template: a missing/invalid array becomes [], a missing object {}, a
 * missing string ''. Values that are present are kept as they are; missing
 * numbers/booleans stay missing, and so do keys that are optional in the
 * fallback's list items.
 */
export function normalize(value: unknown, template: unknown): unknown {
  if (Array.isArray(template)) {
    if (!Array.isArray(value)) return [];
    const itemTemplate = mergeShapes(template);
    if (itemTemplate === undefined) return value;
    if (isPlainObject(itemTemplate)) {
      return value
        .filter(isPlainObject)
        .map((item) => normalize(item, itemTemplate));
    }
    if (typeof itemTemplate === "string") {
      return value.filter((item) => typeof item === "string");
    }
    return value;
  }
  if (isPlainObject(template)) {
    const source = isPlainObject(value) ? value : {};
    const optional = (template as Template)[OPTIONAL_KEYS];
    const out: Plain = { ...source };
    for (const [key, t] of Object.entries(template)) {
      const v = source[key];
      if ((v === undefined || v === null) && optional?.has(key)) continue;
      if (Array.isArray(t) || isPlainObject(t)) {
        out[key] = normalize(v, t);
      } else if (typeof t === "string") {
        if (v === undefined || v === null) out[key] = "";
      }
    }
    return out;
  }
  return value;
}
