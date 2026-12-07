import { defineConfig } from "astro/config";
import vue from "@astrojs/vue";
import tailwindcss from "@tailwindcss/vite";
import AstroPWA from "@vite-pwa/astro";

export default defineConfig({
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
        start_url: "/",
        lang: "es",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        navigateFallback: "/",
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
