import type { NextConfig } from "next";

/** dev（確かめ用）の Worker へ出す組み立てかどうか（package.json の deploy:dev が NEXT_PUBLIC_SITE_ENV=dev を入れる） */
const IS_DEV_SITE = process.env.NEXT_PUBLIC_SITE_ENV === "dev";

const nextConfig: NextConfig = {
  /*
    共通の部品のパッケージ（packages/ui）と、試験の地図のパッケージ（packages/roadmap。2026-12-06。中身はどちらも TypeScript のまま）を、
    このアプリのビルドで変換する指定（MX-4）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  transpilePackages: ["@study-shiken/ui", "@study-shiken/roadmap"],
  /*
    ■ www.study-shiken.com → study-shiken.com への転送（2026-11-29）
    同じページが2つの URL で見えると、検索エンジンが別のページと数えてしまうので、www のほうを転送します。
    has の type: "host" ＝ 「アクセスしてきたドメインが、この値のときだけ」という条件です。
    Amplify のアプリの転送ルールでは、サーバーで動くアプリの下のページ（/about など）が転送されなかったため、
    Next.js の設定で行います。permanent: true ＝ 恒久的な転送（308）。検索エンジンに「こちらに引っ越した」と伝える。
  */
  async redirects() {
    return [
      {
        source: "/sme", has: [{ type: "query", key: "subject" }],
        destination: "/sme/study", permanent: false,
      },
      // 年度別の過去問のページ（/sme/2025・/sme/2023r など）は 2026-12-26 に終わったので、診断士のトップへ送る
      { source: "/sme/:year(20\\d{2}r?)", destination: "/sme", permanent: true },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.study-shiken.com" }],
        destination: "https://study-shiken.com/:path*",
        permanent: true,
      },
    ];
  },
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
