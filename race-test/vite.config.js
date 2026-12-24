import { defineConfig } from "vite";
export default defineConfig({
  server: { fs: { allow: [".."] } },
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { input: ["index.html", "resume.html"] } },
});
