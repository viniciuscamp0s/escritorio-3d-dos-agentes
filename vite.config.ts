import { defineConfig } from "vite";

// base relativa: o dist/ funciona em qualquer subpasta (GitHub Pages incluso).
export default defineConfig({
  base: "./",
  build: { target: "es2020", chunkSizeWarningLimit: 900 },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
} as never);
