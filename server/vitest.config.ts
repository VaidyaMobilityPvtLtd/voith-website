import os from "node:os";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    // All test files share one Postgres test database.
    fileParallelism: false,
    globalSetup: ["test/global-setup.ts"],
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? "postgres://voith:voith@localhost:5450/voith_cms_test",
      SITE_URL: "http://site.test",
      ADMIN_ORIGIN: "http://admin.test",
      PUBLIC_URL: "http://api.test",
      JWT_SECRET: "test-jwt-secret-0123456789",
      PREVIEW_TOKEN: "test-preview-token",
      PREVIEW_SECRET: "test-preview-secret",
      REVALIDATE_SECRET: "test-revalidate-secret",
      CLOUDINARY_CLOUD_NAME: "",
      UPLOADS_DIR: path.join(os.tmpdir(), "voith-cms-test-uploads"),
    },
  },
});
