import type { NextConfig } from "next";

import { BASE_PATH } from "./src/lib/brand";

/** dev（確かめ用）の Worker へ出す組み立てかどうか（package.json の deploy:dev が NEXT_PUBLIC_SITE_ENV=dev を入れる） */
const IS_DEV_SITE = process.env.NEXT_PUBLIC_SITE_ENV === "dev";

const nextConfig: NextConfig = {
  /*
    ■ 住所の頭（basePath。2026-12-21。docs/spec/23-path-migration.md の PM-3）
    このサイトは study-shiken.com/aif/ にある。basePath を "/aif" にすると、Next.js が、ページ・/_next/ の部品・画像・
    next/link のリンクに、自動で "/aif" を付ける。Cloudflare では、study-shiken.com/aif と study-shiken.com/aif/* を
    この Worker に回している（wrangler.jsonc の routes）。
  */
  basePath: BASE_PATH,
  /*
    dev ブランチのビルドだけ、入口のサイトの URL を dev のものにする（src の brand の PORTAL_ORIGIN。2026-11-29）。
    AWS_BRANCH は Amplify Hosting がビルドのときに入れるブランチの名前。手元では入らないので、何も足さない。
  */
  // NEXT_PUBLIC_BASE_PATH … basePath と同じ値を、共通の部品（packages/ui/src/base-path.ts）にも渡す。
  //   Next.js が自動で付けない場所（fetch("/api/…")、Service Worker の登録、manifest の URL）に、部品が自分で付けるため。
  env: {
    NEXT_PUBLIC_BASE_PATH: BASE_PATH,
    ...(process.env.AWS_BRANCH === "dev" ? { NEXT_PUBLIC_PORTAL_ORIGIN: "https://dev.study-shiken.com" } : {}),
  },
  /*
    共通の部品のパッケージ（packages/ui・packages/aif-core。中身は TypeScript のまま）を、このアプリのビルドで変換する指定（MX-4・MX-7 後半）。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
  */
  // @study-shiken/roadmap（試験の地図）も同じく変換する（G-4。2026-12-06。共通の部品の「次のステップ」〈NextSteps〉が読むため）
  // @study-shiken/cert-ui・cert-core（AWS 認定と共通の部品）は、X の「今日の1問」の答えのページ（/q/<ID>。2026-12-06 の S-2）のため
  transpilePackages: ["@study-shiken/ui", "@study-shiken/aif-core", "@study-shiken/roadmap", "@study-shiken/cert-ui", "@study-shiken/cert-core"],
  /*
    ■ Service Worker（public/sw.js）の配り方（PWA。2026-11-29。Next.js の公式の手順〈progressive-web-apps.md〉に合わせた）
    Content-Type … JavaScript のファイルとして読ませる（違う種類と判断されると、Service Worker として登録できない）
    Cache-Control: no-cache, no-store, must-revalidate … ブラウザや途中のサーバーに sw.js を取っておかせない。
      新しい版を出したときに、利用者のブラウザが古い sw.js を使い続けないようにするためです。
    Content-Security-Policy … sw.js の中から読み込めるものを、このサイト自身（'self'）だけに絞る（よそのスクリプトを読み込ませない）。
    Service-Worker-Allowed（受け持つ範囲を広げるヘッダー）は、sw.js をサイトのいちばん上（/aif/sw.js）に置いていて、
    受け持つ範囲も「/aif/」なので、付けていません。下の source の "/sw.js" には、Next.js が basePath を付けて /aif/sw.js として扱う。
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
    /*
      inlineCss ＝ CSS を別のファイル（<link>）で読ませず、HTML の <head> の中（<style>）に書き込む Next.js の指定（2026-11-29 の表示の速さの点検で足した）。
      別のファイルだと、ブラウザは HTML を読んでから CSS を取りに行き、届くまで画面を描けません（Lighthouse の「描画を止めるリソース」）。
      このサイトの CSS は Tailwind の使った分だけで小さい（約 6KB）ので、HTML に入れても重くならず、初めて来た人（検索から来た人）の表示が速くなります
      （node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/inlineCss.md。試験的な機能で、本番のビルドだけで効く）。
    */
    inlineCss: true,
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
