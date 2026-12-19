/*
  ================================================================
  PWA の設定（manifest の中身と色）。3つのアプリで共通（2026-11-29）
  ================================================================
  PWA（Progressive Web App）＝ ホーム画面に追加して、アプリのように使える Web サイト。
  ブラウザは「Web アプリ マニフェスト」（/manifest.webmanifest）という JSON を読んで、
  ホーム画面に出す名前・アイコン・起動したときの色や表示のしかたを決めます。

  各アプリの src/app/manifest.ts（Next.js の決まった名前のファイル）が、この関数で manifest の中身を作ります。
  名前と説明だけがアプリごとに違い、色・アイコン・表示のしかたは3つのアプリで同じなので、ここにまとめています。
  アイコンの画像は apps/fe/scripts/make-pwa-icons.mjs で作り、各アプリの public/ に置いています。
*/

import type { MetadataRoute } from "next";

import { withBasePath } from "./base-path";

/**
 * ブラウザの上の帯（アドレスバーなど）と、ホーム画面から起動したときの上の帯の色。
 * ヘッダーと同じ紺色（各アプリの globals.css の --color-navy）。layout.tsx の viewport.themeColor にも使う。
 */
export const PWA_THEME_COLOR = "#1f3a68";

/**
 * ホーム画面から起動した直後、ページが出るまでの背景の色（スプラッシュ画面）。
 * ページの背景（globals.css の --color-bg）と同じにして、起動のときに色がちらつかないようにする。
 */
export const PWA_BACKGROUND_COLOR = "#eef1f5";

/**
 * オフラインのときの案内のページの URL（public/sw.js の OFFLINE_URL と同じ道）。
 * next/link や router に渡す値なので、住所の頭（basePath）は付けない（Next.js が付ける）。
 */
export const OFFLINE_PATH = "/offline";

/** manifest を作るときに、アプリごとに渡す値 */
export type PwaManifestInput = {
  /** ホーム画面の追加の画面や、インストールの確認に出る正式な名前 */
  name: string;
  /** ホーム画面のアイコンの下に出る短い名前（長いと「…」で切れるので、全角6〜7文字くらいまで） */
  shortName: string;
  /** アプリの説明 */
  description: string;
};

/**
 * Web アプリ マニフェストの中身を作る。
 *
 * @param input アプリの名前と説明
 * @returns Next.js の manifest.ts が返す形（MetadataRoute.Manifest）
 */
export function buildPwaManifest(input: PwaManifestInput): MetadataRoute.Manifest {
  return {
    name: input.name,
    short_name: input.shortName,
    description: input.description,
    /*
      id ＝ アプリを見分けるための値。start_url を将来変えても、同じアプリとして扱われるように明記しておく。
      start_url ＝ ホーム画面から起動したときに開くページ。scope ＝ アプリとして扱う URL の範囲（サイト全体）。
      manifest の中の URL には Next.js が住所の頭（basePath）を付けないので、withBasePath で付ける。
      試験のサイト（例："/clf"）では "/clf/" になり、study-shiken.com の下のほかの試験とは別のアプリとして入る。
    */
    id: withBasePath("/"),
    start_url: withBasePath("/"),
    scope: withBasePath("/"),
    // standalone ＝ ブラウザのアドレスバーなどを出さず、アプリのように画面いっぱいで開く
    display: "standalone",
    background_color: PWA_BACKGROUND_COLOR,
    theme_color: PWA_THEME_COLOR,
    lang: "ja",
    dir: "ltr",
    /*
      アイコン。Chrome がインストールできると判断するには、192×192 と 512×512 が必要です。
      purpose: "maskable" の画像は、Android が丸などの形に切り抜いてよい画像（周りに余白を取ってある）。
      ふつうの画像（purpose: "any"）と分けて書くのは、1枚を両方に使うと、どちらかで見た目が悪くなるためです。
    */
    icons: [
      { src: withBasePath("/pwa-icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: withBasePath("/pwa-icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: withBasePath("/pwa-icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
