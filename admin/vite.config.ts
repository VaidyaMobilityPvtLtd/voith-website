/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // In development the admin talks to the API through this proxy, so the
  // session cookie is same-origin and no CORS setup is needed.
  const apiTarget = env.API_PROXY_TARGET || "http://localhost:4100";
  return {
    plugins: [react()],
    server: {
      port: 5180,
      strictPort: true,
      proxy: {
        "/api": { target: apiTarget, changeOrigin: false },
        "/uploads": { target: apiTarget, changeOrigin: false },
      },
    },
    preview: { port: 5180 },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test-setup.ts"],
      css: false,
    },
  };
});
