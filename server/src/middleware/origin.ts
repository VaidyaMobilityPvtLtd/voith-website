import type { RequestHandler } from "express";
import { config } from "../config.js";
import { HttpError } from "./error.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Refuses changes (POST, PUT, PATCH, DELETE) sent by a browser from any page
 * other than the admin panel, so another website can't act with an editor's
 * session cookie. Requests that carry no browser origin at all (scripts, curl)
 * can't hold someone else's cookie and are let through.
 */
export const requireTrustedOrigin: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.get("origin");
  if (origin) {
    return config.adminOrigins.includes(origin)
      ? next()
      : next(new HttpError(403, "This request came from a page that isn't the admin panel"));
  }
  if (req.get("sec-fetch-site") === "cross-site") {
    return next(new HttpError(403, "This request came from a page that isn't the admin panel"));
  }
  next();
};
