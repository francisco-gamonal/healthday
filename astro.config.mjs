import { defineConfig } from "astro/config";
import vue from "@astrojs/vue";
import tailwindcss from "@tailwindcss/vite";
import AstroPWA from "@vite-pwa/astro";

/** En Pages el sitio vive en /healthday/. En local el base sigue siendo /. */
const pages = process.env.GITHUB_PAGES === "true";
const base = pages ? "/healthday" : "/";

export default defineConfig({
  site: pages ? "https://francisco-gamonal.github.io" : undefined,
  base,
  integrations: [
    vue(),
    AstroPWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "logo.png", "icons/*.png"],
      manifest: {
        name: "Healthday",
        short_name: "Healthday",
        description: "Tu día, en movimiento — hábitos personales de bienestar",
        theme_color: "#1e3a5f",
        background_color: "#f7f5f2",
        display: "standalone",
        orientation: "portrait",
        start_url: base.endsWith("/") ? base : `${base}/`,
        lang: "es",
        icons: [
          {
            src: `${base.endsWith("/") ? base : `${base}/`}icons/icon-192.png`,
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: `${base.endsWith("/") ? base : `${base}/`}icons/icon-512.png`,
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: `${base.endsWith("/") ? base : `${base}/`}icons/icon-512.png`,
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        navigateFallback: base.endsWith("/") ? base : `${base}/`,
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webp,woff2}"],
      },
      devOptions: {
        enabled: true,
        type: "module",
        // En dev, dev-dist solo tiene el service worker. Workbox avisa
        // porque el glob de precache no encuentra js/css/html ahí.
        suppressWarnings: true,
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
