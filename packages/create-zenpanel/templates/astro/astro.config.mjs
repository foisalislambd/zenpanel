// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  // Subpath deployment: set `base: "/panel"` — internal links and redirects
  // honour it via import.meta.env.BASE_URL (see src/scripts/config.js).
  trailingSlash: "never",
  vite: {
    plugins: [tailwindcss()],
  },
});
