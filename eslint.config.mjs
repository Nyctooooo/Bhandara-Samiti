import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    ".venv/**",
    "audit-output-*/**",
    "design-assets/**",
    "next-env.d.ts",
    "playwright-report/**",
    "release-evidence-*/**",
    "test-results/**",
    "public/vendor/maplibre-worker.js",
    "public/vendor/maplibre-gl-shared.mjs",
  ]),
]);
