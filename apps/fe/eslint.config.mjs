import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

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
    // Amplify が sandbox の起動時に自動で作るファイル（ビルド済みの Lambda など）。自分で書くコードではないので調べない
    ".amplify/**",
    /*
      .open-next と .wrangler は、Cloudflare に載せるための組み立ての結果（OpenNext・wrangler が作る。Cloudflare 移行）で、
      まとめられた大きな JavaScript が入っています。検査すると、何万件もの指摘が出て、メモリが足りずに ESLint が止まるため外します。
      playwright-report・test-results は、E2E（Playwright）が作る結果のフォルダです。
    */
    ".open-next/**",
    ".wrangler/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
