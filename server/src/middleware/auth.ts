import type { CookieOptions, RequestHandler, Response } from "express";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { db } from "../db/client.js";
import { users, type Role, type User } from "../db/schema.js";
import { HttpError } from "./error.js";

export const SESSION_COOKIE = "voith_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type AuthUser = { id: string; email: string; name: string; role: Role };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function publicUser(u: User): AuthUser & { lastLoginAt: Date | null; createdAt: Date } {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
  };
}

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: config.cookieSameSite,
    secure: config.isProd || config.cookieSameSite === "none",
    path: "/",
  };
}

export function setSession(res: Response, user: User) {
  const token = jwt.sign({ sub: user.id, sv: user.sessionVersion }, config.jwtSecret, {
    expiresIn: Math.floor(SESSION_TTL_MS / 1000),
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: SESSION_TTL_MS });
}

export function clearSession(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

/** Requires a valid session; loads the user fresh so role changes and deletions apply at once. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return next(new HttpError(401, "Please sign in"));
  let sub: string;
  let sessionVersion: number;
  try {
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    sub = String(payload.sub);
    sessionVersion = typeof payload.sv === "number" ? payload.sv : 0;
  } catch {
    return next(new HttpError(401, "Your session has expired, please sign in again"));
  }
  const [user] = await db.select().from(users).where(eq(users.id, sub)).limit(1);
  if (!user) return next(new HttpError(401, "Please sign in"));
  if (user.sessionVersion !== sessionVersion) {
    return next(new HttpError(401, "Your password was changed, please sign in again"));
  }
  req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
  next();
};

export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, "Please sign in"));
    if (role === "admin" && req.user.role !== "admin") {
      return next(new HttpError(403, "Only admins can do this"));
    }
    next();
  };
}
