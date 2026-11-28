/*
  ESLint（コードの書き方の検査）の設定。基本情報のアプリ（apps/fe）と同じ Next.js の推奨設定を使う。
*/
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // 自分で書くコードではないもの（ビルドの出力など）は調べない
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "scripts/**"]),
]);

export default eslintConfig;
