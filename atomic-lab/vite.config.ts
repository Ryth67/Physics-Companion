import { defineConfig } from "vite";
export default defineConfig({
  build: { assetsInlineLimit: 2000000, chunkSizeWarningLimit: 2000 },
});
