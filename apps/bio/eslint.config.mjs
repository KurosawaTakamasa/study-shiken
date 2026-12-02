/*
  ESLint（コードの書き方の検査）の設定。基本情報のアプリ（apps/fe）と同じ Next.js の推奨設定を使う。
*/
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  /*
    自分で書くコードではないもの（ビルドの出力など）は調べない。
    .open-next と .wrangler は、Cloudflare に載せるための組み立ての結果（OpenNext・wrangler が作る。Cloudflare 移行）で、
    とても大きいので、調べると ESLint がメモリを使い切って止まる（AWS AI のアプリで起きた。apps/aif/eslint.config.mjs）。
    playwright-report・test-results は、E2E の結果のファイル。
  */
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "scripts/**",
    ".open-next/**",
    ".wrangler/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
