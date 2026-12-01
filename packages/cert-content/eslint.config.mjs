/*
  ESLint（コードの書き方の検査）の設定。画面のないパッケージなので、Next.js の設定のうち TypeScript の部分だけを使う
  （apps/aif などと同じ決まりで書けるように）。
*/
import { defineConfig } from "eslint/config";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([...nextTs]);
