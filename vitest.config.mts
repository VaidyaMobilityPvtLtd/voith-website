import { defineConfig } from "vitest/config";

// Root (website) tests only; server/ and admin/ run their own test setups.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
