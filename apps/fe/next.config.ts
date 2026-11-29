import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
    共通の部品のパッケージ（packages/ui。中身は TypeScript のまま）を、このアプリのビルドで変換する指定（MX-4）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  transpilePackages: ["@study-shiken/ui"],
  /*
    ■ 利用規約・プライバシーポリシーの引っ越し（2026-11-29。開発者の指示）
    規約とポリシーは、すべてのサイトで共通の文書として、入口のサイト（study-shiken.com）で管理することにしました。
    今までの URL（このアプリの /legal/terms・/legal/privacy）を開いた人を、入口のページへ転送します。
    登録のときに同意したページへのリンクや、ほかのサイトからのリンク・検索の評価が切れないようにするためです。
    permanent: true ＝ 恒久的な転送（308）。検索エンジンに「こちらに引っ越した」と伝える。
  */
  async redirects() {
    return [
      { source: "/legal/terms", destination: "https://study-shiken.com/legal/terms", permanent: true },
      { source: "/legal/privacy", destination: "https://study-shiken.com/legal/privacy", permanent: true },
    ];
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      /*
        CSS ファイルを Tailwind CSS で処理する設定です。
        ただし CSS Modules（〜.module.css）は除きます。
        除かないと、Tailwind の処理のあとに「ふつうの CSS」として扱われてしまい、
        部品の側で styles.blank のように読んだクラス名が空になって、見た目が効かなくなるためです
        （M0.5 の表示部品で確認）。
      */
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
