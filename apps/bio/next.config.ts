/*
  Next.js の設定（高校生物 演習）。apps/aif の設定と同じ形です（docs/spec/11-biology.md 3-1）。
*/
import type { NextConfig } from "next";

import { INDEXABLE } from "./src/lib/brand";

const nextConfig: NextConfig = {
  /*
    共通の部品のパッケージ（packages/ui・packages/bio-core・packages/single-core〈1問ずつの記録。2026-11-30〉。中身は TypeScript のまま）を、このアプリのビルドで変換する指定。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  transpilePackages: ["@study-shiken/ui", "@study-shiken/bio-core", "@study-shiken/single-core"],
  /*
    ■ Service Worker（public/sw.js）の配り方（PWA。apps/aif と同じ。Next.js の公式の手順〈progressive-web-apps.md〉）
    Content-Type … JavaScript のファイルとして読ませる（違う種類と判断されると、Service Worker として登録できない）
    Cache-Control … sw.js を取っておかせない（新しい版を出したとき、古い sw.js が使われ続けないように）
    Content-Security-Policy … sw.js の中から読み込めるものを、このサイト自身だけに絞る

    ■ 公開の前（INDEXABLE が false）の X-Robots-Tag: noindex
    すべての応答に「検索に載せない」のヘッダーを付けます。ページの <meta name="robots"> は HTML にしか付かないので、
    画像（問題の図）など HTML でないファイルも検索に出ないようにするためです（src/lib/brand.ts の INDEXABLE）。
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
      ...(INDEXABLE ? [] : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]),
    ];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      /*
        CSS ファイルを Tailwind CSS で処理する設定です（apps/aif と同じ）。
        CSS Modules（〜.module.css）は除きます（Tailwind の処理のあとにクラス名が空になるのを防ぐため）。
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
