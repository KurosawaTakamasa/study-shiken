/*
  Next.js の設定（高校生物 演習）。apps/aif の設定と同じ形です（docs/spec/11-biology.md 3-1）。
*/
import type { NextConfig } from "next";

import { BASE_PATH, INDEXABLE } from "./src/lib/brand";

/** dev（確かめ用）の Worker へ出す組み立てかどうか（package.json の deploy:dev が NEXT_PUBLIC_SITE_ENV=dev を入れる） */
const IS_DEV_SITE = process.env.NEXT_PUBLIC_SITE_ENV === "dev";

const nextConfig: NextConfig = {
  /*
    ■ 住所の頭（basePath。2026-12-21。docs/spec/23-path-migration.md の PM-4）
    このサイトは study-shiken.com/bio/ にある。basePath を "/bio" にすると、Next.js が、ページ・/_next/ の部品・画像・
    next/link のリンクに、自動で "/bio" を付ける。Cloudflare では、study-shiken.com/bio と study-shiken.com/bio/* を
    この Worker に回している（wrangler.jsonc の routes）。
  */
  basePath: BASE_PATH,
  // NEXT_PUBLIC_BASE_PATH … basePath と同じ値を、共通の部品（packages/ui/src/base-path.ts）にも渡す。
  //   Next.js が自動で付けない場所（fetch("/api/…")、Service Worker の登録、manifest の URL、ゲストの記録の引き継ぎ）に、部品が自分で付けるため。
  env: { NEXT_PUBLIC_BASE_PATH: BASE_PATH },
  /*
    共通の部品のパッケージ（packages/ui・packages/bio-core・packages/single-core〈1問ずつの記録。2026-11-30〉。中身は TypeScript のまま）を、このアプリのビルドで変換する指定。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  // @study-shiken/roadmap（試験の地図）も同じく変換する（G-4。2026-12-06。共通の部品の「次のステップ」〈NextSteps〉が読むため）
  transpilePackages: ["@study-shiken/ui", "@study-shiken/bio-core", "@study-shiken/single-core", "@study-shiken/roadmap"],
  /*
    ■ Service Worker（public/sw.js）の配り方（PWA。apps/aif と同じ。Next.js の公式の手順〈progressive-web-apps.md〉）
    Content-Type … JavaScript のファイルとして読ませる（違う種類と判断されると、Service Worker として登録できない）
    Cache-Control … sw.js を取っておかせない（新しい版を出したとき、古い sw.js が使われ続けないように）
    Content-Security-Policy … sw.js の中から読み込めるものを、このサイト自身だけに絞る
    下の source の "/sw.js" には、Next.js が basePath を付けて /bio/sw.js として扱う（2026-12-21）

    ■ 公開の前（INDEXABLE が false）の X-Robots-Tag: noindex
    すべての応答に「検索に載せない」のヘッダーを付けます。ページの <meta name="robots"> は HTML にしか付かないので、
    画像（問題の図）など HTML でないファイルも検索に出ないようにするためです（src/lib/brand.ts の INDEXABLE）。

    ■ dev（確かめ用）の組み立てでも、同じ X-Robots-Tag: noindex, nofollow を付ける（2026-12-02 の SEO の確認で直した）
    dev の Worker（https://study-shiken-bio-dev.<workers.dev の名前>）が検索に載らないようにするためです（理由は src/app/robots.ts）。
    NEXT_PUBLIC_SITE_ENV は、package.json の deploy:dev が dev へ出すビルドのときだけ "dev" を入れる値。本番の組み立てでは入りません。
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
      ...(INDEXABLE && !IS_DEV_SITE ? [] : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]),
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
