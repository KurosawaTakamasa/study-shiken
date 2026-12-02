/*
  ESLint（コードの書き方の検査）の設定。ほかのアプリ（apps/fe・apps/aif）と同じ Next.js の推奨設定を使う。
*/
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // 自分で書くコードではないもの（ビルドの出力など）は調べない
  /*
    検査しないフォルダ。.open-next と .wrangler は、Cloudflare に載せるための組み立ての結果（OpenNext・wrangler が作る。
    Cloudflare 移行）で、まとめられた大きな JavaScript が入っています。検査すると、メモリが足りずに ESLint が止まるため外します。
  */
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".open-next/**", ".wrangler/**", "playwright-report/**", "test-results/**"]),
]);

export default eslintConfig;
