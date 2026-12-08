import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// App is deployed under this subpath on GitHub Pages, so manifest
// start_url/scope must stay on the base ("/" would launch outside the app).
const base = "/mini_project/";

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "NexaResolve",
        short_name: "NexaResolve",
        start_url: base,
        scope: base,
        display: "standalone",
        theme_color: "#0f172a",
        background_color: "#ffffff",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // Precache the app shell (JS/CSS/HTML/icons) so the installed app
        // can launch offline; runtime rules below handle everything else.
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        runtimeCaching: [
          {
            // Auth responses must never be served from cache.
            urlPattern: /\/api\/auth\//,
            handler: "NetworkOnly",
          },
          {
            // API data: network first, cache only as a short-lived offline
            // fallback for GETs. Matched by path (not host) because the
            // production API is cross-origin (VITE_API_URL on Render).
            urlPattern: /\/api\//,
            handler: "NetworkFirst",
            options: {
              cacheName: "nexaresolve-api",
              networkTimeoutSeconds: 10,
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 5,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5001",
      "/socket.io": { target: "http://localhost:5001", ws: true },
    },
  },
});
