import {defineConfig, globalIgnores} from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextCoreWebVitals,
  ...nextTypeScript,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".agents/**"]),
  {
    files: ["workers/intake-worker/src/worker.js"],
    rules: {"import/no-anonymous-default-export": ["warn", {allowObject: true}]},
  },
]);
