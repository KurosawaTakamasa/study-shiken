import type { NextConfig } from "next";

import { BASE_PATH } from "./src/lib/brand";

/** dev（確かめ用）の Worker へ出す組み立てかどうか（package.json の deploy:dev が NEXT_PUBLIC_SITE_ENV=dev を入れる） */
const IS_DEV_SITE = process.env.NEXT_PUBLIC_SITE_ENV === "dev";

const nextConfig: NextConfig = {
  /*
    ■ 住所の頭（basePath。2026-12-21。docs/spec/23-path-migration.md の PM-4）
    このサイトは study-shiken.com/joho1/ にある。basePath を "/joho1" にすると、Next.js が、ページ・/_next/ の部品・画像・
    next/link のリンクに、自動で "/joho1" を付ける。Cloudflare では、study-shiken.com/joho1 と study-shiken.com/joho1/* を
    この Worker に回している（wrangler.jsonc の routes）。
  */
  basePath: BASE_PATH,
  // NEXT_PUBLIC_BASE_PATH … basePath と同じ値を、共通の部品（packages/ui/src/base-path.ts）にも渡す。
  //   Next.js が自動で付けない場所（fetch("/api/…")、Service Worker の登録、manifest の URL、ゲストの記録の引き継ぎ）に、部品が自分で付けるため。
  env: { NEXT_PUBLIC_BASE_PATH: BASE_PATH },
  /*
    共通の部品のパッケージ（packages/ui・packages/joho1-core・packages/single-core〈1問ずつの記録。2026-11-30〉。中身は TypeScript のまま）を、このアプリのビルドで変換する指定（AWS AI のアプリと同じ）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  // @study-shiken/roadmap（試験の地図）も同じく変換する（G-4。2026-12-06。共通の部品の「次のステップ」〈NextSteps〉が読むため）
  transpilePackages: ["@study-shiken/ui", "@study-shiken/joho1-core", "@study-shiken/single-core", "@study-shiken/roadmap"],
  /*
    ■ Service Worker（public/sw.js）の配り方（PWA。2026-11-29。Next.js の公式の手順〈progressive-web-apps.md〉に合わせた）
    Content-Type … JavaScript のファイルとして読ませる（違う種類と判断されると、Service Worker として登録できない）
    Cache-Control: no-cache, no-store, must-revalidate … ブラウザや途中のサーバーに sw.js を取っておかせない。
      新しい版を出したときに、利用者のブラウザが古い sw.js を使い続けないようにするためです。
    Content-Security-Policy … sw.js の中から読み込めるものを、このサイト自身（'self'）だけに絞る（よそのスクリプトを読み込ませない）。
    Service-Worker-Allowed（受け持つ範囲を広げるヘッダー）は、sw.js をサイトのいちばん上（/joho1/sw.js）に置いていて、
    受け持つ範囲も「/joho1/」なので、付けていません。下の source の "/sw.js" には、Next.js が basePath を付けて /joho1/sw.js として扱う。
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
      /*
        ■ dev（確かめ用）の組み立てだけ、すべての応答に「X-Robots-Tag: noindex, nofollow」を付ける（2026-12-02 の SEO の確認で直した）
        X-Robots-Tag ＝ HTML の <meta name="robots"> と同じ意味を、HTTP の応答ヘッダーで伝える書き方。
        ヘッダーなら、HTML でないファイル（画像など）にも付きます。dev の Worker が検索に載らないようにするためです（理由は src/app/robots.ts）。
        NEXT_PUBLIC_SITE_ENV は、package.json の deploy:dev が dev へ出すビルドのときだけ "dev" を入れる値。
        本番の組み立てでは入らないので、この行は空になり、本番の応答は今までと変わりません。
      */
      ...(IS_DEV_SITE ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : []),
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
