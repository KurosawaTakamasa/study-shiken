import type { NextConfig } from "next";

import { BASE_PATH } from "./shared/brand";

/** dev（確かめ用）の Worker へ出す組み立てかどうか（package.json の deploy:dev が NEXT_PUBLIC_SITE_ENV=dev を入れる） */
const IS_DEV_SITE = process.env.NEXT_PUBLIC_SITE_ENV === "dev";

const nextConfig: NextConfig = {
  /*
    ■ 住所の頭（basePath。2026-12-21。docs/spec/23-path-migration.md の PM-4）
    このサイトは study-shiken.com/fe/ にある。basePath を "/fe" にすると、Next.js が、ページ・/_next/ の部品・画像・
    next/link のリンク・router の移動に、自動で "/fe" を付ける。Cloudflare では、study-shiken.com/fe と study-shiken.com/fe/* を
    この Worker に回している（wrangler.jsonc の routes）。
  */
  basePath: BASE_PATH,
  /*
    dev ブランチのビルドだけ、入口のサイトの URL を dev のものにする（src の brand の PORTAL_ORIGIN。2026-11-29）。
    AWS_BRANCH は Amplify Hosting がビルドのときに入れるブランチの名前。手元では入らないので、何も足さない。
  */
  // NEXT_PUBLIC_BASE_PATH … basePath と同じ値を、共通の部品（packages/ui/src/base-path.ts）にも渡す。
  //   Next.js が自動で付けない場所（fetch("/api/…")、Service Worker の登録、manifest の URL、ゲストの記録の引き継ぎ）に、部品が自分で付けるため。
  env: {
    NEXT_PUBLIC_BASE_PATH: BASE_PATH,
    ...(process.env.AWS_BRANCH === "dev" ? { NEXT_PUBLIC_PORTAL_ORIGIN: "https://dev.study-shiken.com" } : {}),
  },
  /*
    共通の部品のパッケージ（packages/ui。中身は TypeScript のまま）を、このアプリのビルドで変換する指定（MX-4）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  // @study-shiken/roadmap（試験の地図）も同じく変換する（G-4。2026-12-06。共通の部品の「次のステップ」〈NextSteps〉が読むため）
  transpilePackages: ["@study-shiken/ui", "@study-shiken/roadmap"],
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
    下の source には、Next.js が basePath を付けて /fe/legal/terms として扱う（2026-12-21。前の fe.study-shiken.com/legal/terms は、
    転送用の Worker が study-shiken.com/fe/legal/terms へ送り、ここでさらに入口のページへ送る）。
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
    Service-Worker-Allowed（受け持つ範囲を広げるヘッダー）は、sw.js をサイトのいちばん上（/fe/sw.js）に置いていて、
    受け持つ範囲も「/fe/」なので、付けていません。下の source の "/sw.js" には、Next.js が basePath を付けて /fe/sw.js として扱う。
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
        ■ 「今日の1問」の画像（/q/[questionId]/x-image）は検索に載せない（2026-12-13 の SEO の直し）
        この URL は X に送る画像と、リンクのカード（OGP）の画像のためのもので、読む人のためのページではありません。
        Search Console で「クロール済み - インデックス未登録」に多く出ていたので、「載せなくてよい」とはっきり伝えます。
        noindex は検索に載せないお願いだけなので、X やリンクのカードが画像を取ってくるのには影響しません。
      */
      { source: "/q/:questionId/x-image", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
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
