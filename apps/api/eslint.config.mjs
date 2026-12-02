/*
  ================================================================
  API（apps/api）の ESLint の設定（2026-12-02。CI〈GitHub Actions〉で動かすために足した）
  ================================================================
  ESLint ＝ プログラムを動かさずに読んで、まちがいやすい書き方（使っていない変数、any の使いすぎなど）を指摘する道具です。
  画面のアプリ（apps/fe など）は Next.js 用の決まり（eslint-config-next）を使いますが、この API は Next.js ではない
  （Hono ＋ Cloudflare Workers）ので、その中身のうち、Next.js・React に関係しない2つだけを使います。
    @eslint/js の recommended        … JavaScript 全般の基本の決まり
    typescript-eslint の recommended … TypeScript 用の基本の決まり（画面のアプリの eslint-config-next/typescript の中身と同じもの）
  決まりの強さを画面のアプリとそろえておくと、どのアプリでも同じ書き方で指摘されるので、読む人が迷いません。
  defineConfig・globalIgnores は、画面のアプリの eslint.config.mjs と同じ ESLint の書き方です。
*/
import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import tseslint from "typescript-eslint";

const eslintConfig = defineConfig([
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      /*
        no-irregular-whitespace … 全角の空白（　）などの「見えにくい空白」を指摘する決まり。プログラムの中にまぎれこむと、
        見た目は同じなのに動かない原因になるので、コードの部分では指摘を残します。
        ただし、このプロジェクトはコメントや画面の文言が日本語で、全角の空白で位置をそろえることがあるため
        （例：「返す値　　：」）、コメント・文字列・テンプレート文字列の中だけは許します。
      */
      "no-irregular-whitespace": ["error", { skipComments: true, skipStrings: true, skipTemplates: true }],
    },
  },
  /*
    調べないフォルダ。
      .wrangler・.cloudflare … cf dev・cf deploy が作る、まとめられたプログラムや手元の D1 の中身。自分で書くコードではない
      node_modules           … よそのパッケージ（ESLint はもともと調べないが、明示しておく）
  */
  globalIgnores([".wrangler/**", ".cloudflare/**", "node_modules/**"]),
]);

export default eslintConfig;
