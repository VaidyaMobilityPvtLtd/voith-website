import type { Issue } from "./types";

/** API origin. Empty in development: requests go through the Vite proxy. */
export const API_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
/** The public website, for images in its /public folder and "View site" links. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  body: Record<string, unknown>;
  constructor(status: number, message: string, body: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.body = body;
  }
  get issues(): Issue[] {
    return Array.isArray(this.body.issues) ? (this.body.issues as Issue[]) : [];
  }
  get code(): string | undefined {
    return typeof this.body.code === "string" ? this.body.code : undefined;
  }
}

/** Called on any 401 from a signed-in request (the session expired). */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

type Options = Omit<RequestInit, "body"> & { body?: unknown; skipAuthHandler?: boolean };

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const { body, skipAuthHandler, headers, ...rest } = opts;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: "include",
      ...rest,
      headers: {
        ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
        Accept: "application/json",
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and that the API is running.");
  }
  if (res.status === 204) return undefined as T;
  let data: Record<string, unknown> = {};
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text.slice(0, 200) };
    }
  }
  if (!res.ok) {
    if (res.status === 401 && !skipAuthHandler) onUnauthorized?.();
    const message = typeof data.error === "string" ? data.error : `Request failed (${res.status})`;
    throw new ApiError(res.status, message, data);
  }
  return data as T;
}

/** Message for any thrown value, for notifications. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}

/** Make a stored asset URL viewable here: site paths ("/x.jpg") live on the website. */
export function assetUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("/uploads/")) return `${API_URL}${url}`;
  if (url.startsWith("/")) return `${SITE_URL}${url}`;
  return url;
}
