import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { pingDb } from "./db/client.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { requireTrustedOrigin } from "./middleware/origin.js";
import { adminRouter } from "./routes/admin.js";
import { authRouter } from "./routes/auth.js";
import { publicRouter } from "./routes/public.js";

/** Builds the Express app (no listen), so tests get a fresh instance with fresh rate limits. */
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  // Behind one reverse proxy in production, so rate limits see the real client IP.
  app.set("trust proxy", config.isProd ? 1 : false);

  // Uploaded files are shown by the site and the admin, which are other origins.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());

  const adminCors = cors({ origin: config.adminOrigins, credentials: true });
  const publicCors = cors({ origin: [config.siteUrl, ...config.adminOrigins] });

  app.get("/api/health", async (_req, res) => {
    const up = await pingDb();
    res.status(up ? 200 : 503).json({ ok: up, db: up ? "up" : "down" });
  });

  app.use("/api/public", publicCors, publicRouter());
  app.use("/api/auth", adminCors, requireTrustedOrigin, authRouter());
  app.use("/api/admin", adminCors, requireTrustedOrigin, requireAuth, adminRouter());

  if (!config.cloudinary) {
    app.use(
      "/uploads",
      express.static(config.uploadsDir, {
        maxAge: "7d",
        fallthrough: false,
        // Files are only ever shown, never run: no scripts, even if one slipped through.
        // (Chrome won't display a PDF inside a sandbox, and PDFs can't script this page anyway.)
        setHeaders(res, filePath) {
          const pdf = filePath.toLowerCase().endsWith(".pdf");
          res.setHeader(
            "Content-Security-Policy",
            pdf ? "default-src 'none'; object-src 'self'" : "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
          );
        },
      }),
    );
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
