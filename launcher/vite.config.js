import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  root: resolve(import.meta.dirname, "src/renderer"),
  base: "./",
  build: {
    outDir: resolve(import.meta.dirname, "renderer-dist"),
    emptyOutDir: true,
    sourcemap: false,
    target: "chrome132"
  },
  server: {
    strictPort: true
  }
});
