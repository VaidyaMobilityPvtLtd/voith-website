import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Preview links from the admin look like
 *   /api/draft?path=/impact&exp=<unix seconds>&sig=<hex>
 * where sig = HMAC-SHA256(PREVIEW_SECRET, `${path}.${exp}`) in hex.
 */

export function signPreview(path: string, exp: number | string, secret: string): string {
  return createHmac("sha256", secret).update(`${path}.${exp}`).digest("hex");
}

/**
 * Only same-site absolute paths: "/x", never "//host", "https://…", or tricks
 * browsers turn into one (tabs and newlines are dropped from URLs; "\\" reads as "/").
 */
export function isSafePreviewPath(path: string | null | undefined): path is string {
  if (typeof path !== "string" || !/^\/(?![/\\])[^\s\\\u0000-\u001f\u007f]*$/.test(path)) return false;
  try {
    return new URL(path, "http://site.invalid").origin === "http://site.invalid";
  } catch {
    return false;
  }
}

export function verifyPreview(
  path: string | null | undefined,
  exp: string | number | null | undefined,
  sig: string | null | undefined,
  options: { secret?: string; now?: number } = {},
): boolean {
  const secret = options.secret ?? process.env.PREVIEW_SECRET;
  if (!secret || !sig || exp === null || exp === undefined || exp === "") return false;
  if (!isSafePreviewPath(path)) return false;

  const expStr = String(exp);
  if (!/^\d+$/.test(expStr)) return false;
  const nowSeconds = Math.floor((options.now ?? Date.now()) / 1000);
  if (Number(expStr) < nowSeconds) return false;

  if (!/^[0-9a-f]+$/i.test(sig)) return false;
  const expected = Buffer.from(signPreview(path, expStr, secret), "hex");
  const given = Buffer.from(sig, "hex");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}
