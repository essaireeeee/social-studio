import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PWA_PORT ?? 3300);
const baseURL = `http://localhost:${PORT}`;

/**
 * Scénario 26 (installation PWA) : le service worker n'est enregistré qu'en production. Ce
 * serveur construit l'application puis la sert avec `next start`, données dans un dossier
 * dédié. Lancé par `npm run test:pwa`, enchaîné par `test:e2e` et `test:scenarios`.
 */
export default defineConfig({
  testDir: "./tests/e2e/scenarios",
  testMatch: /26-pwa\.spec\.ts$/,
  workers: 1,
  reporter: [["list"]],
  timeout: 60_000,
  use: { baseURL, trace: "off" },
  projects: [{ name: "chromium-production", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: {
      STORAGE_DIR: ".e2e-data-pwa",
      FILE_SYNC_ENABLED: "true",
      ANTHROPIC_API_KEY: "",
      OPENAI_API_KEY: "",
      AI_PROVIDER: "native",
      LANGUAGETOOL_URL: "",
    },
  },
});
