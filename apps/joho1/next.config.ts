import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
    共通の部品のパッケージ（packages/ui・packages/joho1-core・packages/single-core〈1問ずつの記録。2026-11-30〉。中身は TypeScript のまま）を、このアプリのビルドで変換する指定（AWS AI のアプリと同じ）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  transpilePackages: ["@study-shiken/ui", "@study-shiken/joho1-core", "@study-shiken/single-core"],
  /*
    ■ Service Worker（public/sw.js）の配り方（PWA。2026-11-29。Next.js の公式の手順〈progressive-web-apps.md〉に合わせた）
    Content-Type … JavaScript のファイルとして読ませる（違う種類と判断されると、Service Worker として登録できない）
    Cache-Control: no-cache, no-store, must-revalidate … ブラウザや途中のサーバーに sw.js を取っておかせない。
      新しい版を出したときに、利用者のブラウザが古い sw.js を使い続けないようにするためです。
    Content-Security-Policy … sw.js の中から読み込めるものを、このサイト自身（'self'）だけに絞る（よそのスクリプトを読み込ませない）。
    Service-Worker-Allowed（受け持つ範囲を広げるヘッダー）は、sw.js をサイトのいちばん上（/sw.js）に置いていて、
    受け持つ範囲も「/」なので、付けていません。
  */
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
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
