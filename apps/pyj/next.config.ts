/*
  Next.js の設定（Python 3 実践試験 模試。形は G検定のアプリ apps/gk/next.config.ts と同じ。2026-12-15 の PY-4）。
  入口のサイトの URL は、dev に出すときだけ package.json の deploy:dev が環境変数で入れる（src/lib/site.ts の portalOrigin）。
*/
import type { NextConfig } from "next";

import { BASE_PATH, SITE } from "./src/lib/site";

/**
 * 検索に載せないか。公開の前（SITE.indexable が false）と、dev（確かめ用）へ出す組み立てのときは載せない。
 * NEXT_PUBLIC_SITE_ENV は、package.json の deploy:dev が dev へ出すビルドのときだけ "dev" を入れる値（AWS AI のアプリと同じ）。
 */
const NOINDEX = !SITE.indexable || process.env.NEXT_PUBLIC_SITE_ENV === "dev";

const nextConfig: NextConfig = {
  /*
    ■ 住所の頭（basePath。2026-12-21。docs/spec/23-path-migration.md の PM-3）
    このサイトは study-shiken.com/python-jissen/ にある。basePath を "/python-jissen" にすると、Next.js が、ページ・/_next/ の部品・画像・
    next/link のリンクに、自動で "/python-jissen" を付ける。Cloudflare では、study-shiken.com/python-jissen と study-shiken.com/python-jissen/* を
    この Worker に回している（wrangler.jsonc の routes）。
    env の NEXT_PUBLIC_BASE_PATH … 同じ値を、共通の部品（packages/ui/src/base-path.ts）にも渡す。
      Next.js が自動で付けない場所（fetch("/api/…")、Service Worker の登録、manifest の URL）に、部品が自分で付けるため。
  */
  basePath: BASE_PATH,
  env: { NEXT_PUBLIC_BASE_PATH: BASE_PATH },
  /*
    共通の部品のパッケージ（中身は TypeScript のまま）を、このアプリのビルドで変換する指定。
    npm workspaces のパッケージは node_modules からリンクされるので、指定しないと Next.js が変換しない。
      packages/ui        … すべてのサイトで共通の部品（ボタン・ログイン画面・API の取り次ぎなど）
      packages/cert-ui   … AWS 認定（CLF・SAA・AIB）・支援士・G検定・Python 3 実践試験で共有する画面の部品とページの中身（AWS-8）
      packages/cert-core … 試験の設定・採点・回の組み方（AWS-6。Python 3 実践試験の設定 PYJ もここ）
      packages/aif-core  … cert-core が解説の部品の形を借りている（packages/cert-core/src/explanation.ts）
  */
  // @study-shiken/roadmap（試験の地図）も同じく変換する（G-4。2026-12-06。共通の部品の「次のステップ」〈NextSteps〉が読むため）
  transpilePackages: ["@study-shiken/ui", "@study-shiken/cert-ui", "@study-shiken/cert-core", "@study-shiken/aif-core", "@study-shiken/roadmap"],
  /*
    ■ Service Worker（public/sw.js）の配り方（PWA。2026-11-29。Next.js の公式の手順〈progressive-web-apps.md〉に合わせた）
    Content-Type … JavaScript のファイルとして読ませる（違う種類と判断されると、Service Worker として登録できない）
    Cache-Control: no-cache, no-store, must-revalidate … ブラウザや途中のサーバーに sw.js を取っておかせない。
      新しい版を出したときに、利用者のブラウザが古い sw.js を使い続けないようにするためです。
    Content-Security-Policy … sw.js の中から読み込めるものを、このサイト自身（'self'）だけに絞る（よそのスクリプトを読み込ませない）。
    Service-Worker-Allowed（受け持つ範囲を広げるヘッダー）は、sw.js をサイトのいちばん上（/sw.js）に置いていて、
    受け持つ範囲も「/」なので、付けていません。

    ■ 公開の前と dev の X-Robots-Tag: noindex（上の NOINDEX。Python 3 実践試験は公開〈PY-6〉まで site.ts の indexable が false なので、いつも付く）
    すべての応答に「検索に載せない」のヘッダーを付けます。ページの <meta name="robots"> は HTML にしか付かないので、
    OGP 画像など HTML でないファイルも検索に出ないようにするためです（高校生物のアプリ apps/bio と同じ）。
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
      ...(!NOINDEX ? [] : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]),
    ];
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
    /*
      inlineCss ＝ CSS を別のファイル（<link>）で読ませず、HTML の <head> の中（<style>）に書き込む Next.js の指定（2026-11-29 の表示の速さの点検で足した）。
      別のファイルだと、ブラウザは HTML を読んでから CSS を取りに行き、届くまで画面を描けません（Lighthouse の「描画を止めるリソース」）。
      このサイトの CSS は Tailwind の使った分だけで小さい（AWS AI で約 6KB）ので、HTML に入れても重くならず、初めて来た人（検索から来た人）の表示が速くなります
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
