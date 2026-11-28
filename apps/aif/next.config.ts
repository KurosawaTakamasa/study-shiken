import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
    共通の部品のパッケージ（packages/ui・packages/aif-core。中身は TypeScript のまま）を、このアプリのビルドで変換する指定（MX-4・MX-7 後半）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  transpilePackages: ["@study-shiken/ui", "@study-shiken/aif-core"],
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
