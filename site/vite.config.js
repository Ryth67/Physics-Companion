import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      output: {
        manualChunks: { math: ["katex"], react: ["react", "react-dom/client"] },
      },
      input: ["index", "playground", "about", "docs", "releases"].map(
        (p) => p + ".html",
      ),
    },
  },
});
