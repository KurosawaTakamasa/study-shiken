import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
    dev ブランチのビルドだけ、入口のサイトの URL を dev のものにする（src の brand の PORTAL_ORIGIN。2026-11-29）。
    AWS_BRANCH は Amplify Hosting がビルドのときに入れるブランチの名前。手元では入らないので、何も足さない。
  */
  env: process.env.AWS_BRANCH === "dev" ? { NEXT_PUBLIC_PORTAL_ORIGIN: "https://dev.study-shiken.com" } : {},
  /*
    共通の部品のパッケージ（packages/ui。中身は TypeScript のまま）を、このアプリのビルドで変換する指定（MX-4）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  transpilePackages: ["@study-shiken/ui"],
  /*
    ■ 正解・解説のファイルを、組み立ての結果に入れない（Cloudflare 移行の CF-8。CLAUDE.md のルール1）
    開発用の /preview（本番では 404）が正解・解説（content/questions/key）を読むので、Next.js の「使うファイルの追跡」
    （output file tracing）が、組み立ての結果（.open-next の中）に key のファイルを写していました。
    Worker のプログラムにも、だれでも取れるファイルにも入らないことは確かめてありますが、念のため、追跡から外します。
  */
  outputFileTracingExcludes: { "*": ["content/questions/key/**"] },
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
