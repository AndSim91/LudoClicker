import { mobileOfflinePlugin } from "./scripts/mobile-offline.mjs";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { formatApplicationVersion } from "./src/shared/appVersion";
import { trailerPlugin } from "./scripts/trailer/auto.mjs";
import { scenePreviewPlugin } from "./scripts/scene-preview-auto.mjs";

const appVersion = formatApplicationVersion(new Date());

export default defineConfig({
  plugins: [react(), trailerPlugin(), scenePreviewPlugin(), mobileOfflinePlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  build: {
    // Per i file pubblici Vite applica la soglia anche con ?inline. Gli stemmi devono entrare tutti nella scena.
    assetsInlineLimit: file => file.includes("/public/assets/orders/") ? true : undefined,
  },
  test: {
    alias: { "/assets/orders": "/public/assets/orders" },
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    css: true,
    exclude: [
      "tests/e2e/**",
      "node_modules/**",
      ".kilo/**",
      "dist/**",
      "src/game/balance.test.ts",
      "src/game/balance-*.probe.test.ts",
      "src/game/extremeScale.test.ts",
      "src/game/long-term-balance.test.ts",
      "src/game/tournament-balance.probe.test.ts",
    ],
  },
});
