import { reactRouter } from "@react-router/dev/vite";
import optimizeLocales from "@react-aria/optimize-locales-plugin";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  build: {
    outDir: "build/client",
  },
  plugins: [
    // react-aria ships its UI strings (drag-and-drop, table, grid
    // announcements …) in ~34 languages; keep the app's two.
    optimizeLocales.vite({ locales: ["nl", "en"] }),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    reactRouter(),
    VitePWA({
      registerType: "autoUpdate",
      outDir: "build/client",
      workbox: {
        globDirectory: "build/client",
        // Self-hosted IBM Plex (woff2 only; every browser we support reads it)
        globPatterns: ["**/*.{js,css,wasm,woff2}", "*.{ico,png,svg,gef}"],
        navigateFallback: null,
        runtimeCaching: [
          {
            // Network-first for navigation requests (SSR pages)
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: {
              cacheName: "pages",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24, // 1 day
              },
              networkTimeoutSeconds: 3,
            },
          },
        ],
      },
      // The manifest is a route (routes/manifest.ts): it varies per site and language
      manifest: false,
    }),
  ],
  assetsInclude: ["**/*.wasm"],
  resolve: {
    tsconfigPaths: true,
  },
  optimizeDeps: {
    exclude: ["@bedrock-engineer/gef-parser"],
  },
});
