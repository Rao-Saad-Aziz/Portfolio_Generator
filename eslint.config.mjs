import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
export default defineConfig([
  ...nextVitals,
  globalIgnores([
    ".next/**", ".next-*/**",
    "test-results/**",
    "playwright-report/**",
    "storage/**",
  ]),
  { rules: { "@next/next/no-img-element": "off" } },
]);
