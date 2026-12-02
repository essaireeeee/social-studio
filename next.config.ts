import path from "node:path";
import type { NextConfig } from "next";

// Racine du projet fixée : un `package-lock.json` égaré dans un dossier parent (installation
// commencée au mauvais endroit) ne doit pas déplacer la racine détectée par Next.
const ROOT = path.resolve(__dirname);

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  outputFileTracingRoot: ROOT,
  partialPrefetching: true,
  // L'indicateur de développement Next recouvrait des contrôles du shell et du Studio ;
  // les erreurs de compilation et d'exécution restent affichées sans lui.
  devIndicators: false,
  // Service worker : jamais mis en cache par le navigateur, pour que chaque version soit prise.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    root: ROOT,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
