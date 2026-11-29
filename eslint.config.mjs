import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "**/._*",
    "claude-bridge-sandbox/**",
    "workers/**/.wrangler/**",
  ]),
  eslintConfigPrettier,
  {
    files: ["tests/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    files: ["workers/intake-worker/src/worker.js"],
    // Cloudflare module Workers export a handler object, not a React component.
    rules: { "import/no-anonymous-default-export": ["warn", { allowObject: true }] },
  },
]);

export default eslintConfig;
