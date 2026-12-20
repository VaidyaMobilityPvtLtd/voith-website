import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

/** Absolute path of the server package (one level above src/ or dist/). */
export const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Load server/.env when present. Real environment variables win.
if (!process.env.VITEST) {
  try {
    process.loadEnvFile(path.join(serverRoot, ".env"));
  } catch {
    /* no .env file: rely on the environment */
  }
}

const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : undefined));

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4100),
  DATABASE_URL: z.string().min(1).default("postgres://voith:voith@localhost:5450/voith_cms"),
  JWT_SECRET: z.string().min(16).default("dev-only-jwt-secret-change-me-please"),
  ADMIN_ORIGIN: z.string().default("http://localhost:5180"),
  SITE_URL: z.string().default("http://localhost:3000"),
  PUBLIC_URL: z.string().default("http://localhost:4100"),
  REVALIDATE_SECRET: z.string().default("dev-revalidate-secret-change-me"),
  PREVIEW_TOKEN: z.string().default("dev-preview-token-change-me"),
  PREVIEW_SECRET: z.string().default("dev-preview-secret-change-me"),
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  CLOUDINARY_FOLDER: z.string().default("voith"),
  SMTP_HOST: optional,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optional,
  SMTP_PASS: optional,
  SMTP_FROM: optional,
  NOTIFY_EMAIL: optional,
  UPLOADS_DIR: optional,
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
});

const env = EnvSchema.parse(process.env);

export const config = {
  nodeEnv: env.NODE_ENV,
  isProd: env.NODE_ENV === "production",
  port: env.PORT,
  databaseUrl: env.DATABASE_URL,
  jwtSecret: env.JWT_SECRET,
  /** Comma-separated list allowed for the admin app. */
  adminOrigins: env.ADMIN_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean),
  siteUrl: env.SITE_URL.replace(/\/$/, ""),
  publicUrl: env.PUBLIC_URL.replace(/\/$/, ""),
  revalidateSecret: env.REVALIDATE_SECRET,
  previewToken: env.PREVIEW_TOKEN,
  previewSecret: env.PREVIEW_SECRET,
  uploadsDir: env.UPLOADS_DIR ?? path.join(serverRoot, "uploads"),
  /** Use "none" when the admin and API are on different sites (requires HTTPS). */
  cookieSameSite: env.COOKIE_SAMESITE,
  cloudinary:
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
      ? {
          cloudName: env.CLOUDINARY_CLOUD_NAME,
          apiKey: env.CLOUDINARY_API_KEY,
          apiSecret: env.CLOUDINARY_API_SECRET,
          folder: env.CLOUDINARY_FOLDER,
        }
      : undefined,
  smtp:
    env.SMTP_HOST && env.NOTIFY_EMAIL
      ? {
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
          from: env.SMTP_FROM ?? env.SMTP_USER ?? "no-reply@voith.com.np",
          notify: env.NOTIFY_EMAIL,
        }
      : undefined,
};

if (config.isProd) {
  const weak = (["jwtSecret", "revalidateSecret", "previewToken", "previewSecret"] as const).filter(
    (k) => config[k].includes("change-me"),
  );
  if (weak.length) {
    throw new Error(`Refusing to start in production with default secrets: ${weak.join(", ")}`);
  }
}

export type Config = typeof config;
