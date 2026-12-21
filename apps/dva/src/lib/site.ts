/*
  ================================================================
  このサイトの設定（AWS デベロッパー アソシエイト模試。study-shiken.com/dva）
  ================================================================
  2026-12-21 に、SAA のサイト（apps/saa）を写して作りました（docs/spec/25-aws-dva.md）。
  画面の部品とページの中身は、CLF・SAA などのサイトと共有しています（packages/cert-ui）。
  このサイトだけの値（名前・URL・説明）は、ここ1か所にまとめます。変えるときは、ここだけを直せば済むようにするためです。
  試験の値（分野・時間・問題数・合格の目安）は、packages/cert-core/src/exam-spec.ts の DVA の設定にあります。

  この設定は、ブラウザの部品にも渡します（正解・解説などの秘密の値は入れない）。
*/

import { portalOriginFrom, type CertSite } from "@study-shiken/cert-ui/site";

/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * ほかの試験が 2026-12-20〜21 に移った形（study-shiken.com/<試験>/。docs/spec/23-path-migration.md）に、はじめからそろえる。
 * サブドメイン（dva.study-shiken.com）の時代はないので、転送用の Worker（apps/redirect）には何も足さない。
 */
export const BASE_PATH = "/dva";

/** このサイトの設定 */
export const SITE: CertSite = {
  exam: "dva",
  // サイトの住所（頭まで含める）。canonical・sitemap・構造化データの URL は、ここに道をつないで作る
  siteOrigin: `https://study-shiken.com${BASE_PATH}`,
  appName: "AWS デベロッパー アソシエイト模試",
  // ホーム画面のアイコンの下に出る短い名前（長いと「…」で切れるので短く）
  shortName: "AWS DVA 模試",
  // スマホのヘッダーでだけ使う短い表示名（packages/cert-ui/src/site.ts の headerShortName。「/」は折り返してよい位置）
  headerShortName: "デベロッパー/アソシエイト/模試",
  examLabel: "AWS 認定 デベロッパー アソシエイト",
  description:
    "AWS 認定 デベロッパー アソシエイト（DVA-C03）の無料の模擬試験（本番と同じ65問・130分）と、分野別の練習・1問ずつのモード。全問に解説つき。",
  ogImageAlt:
    "AWS デベロッパー アソシエイト模試｜スタディしけん。AWS 認定 デベロッパー アソシエイトの模擬試験（65問・130分）と分野別の練習。全問無料。",
  officialUrl: "https://aws.amazon.com/certification/certified-developer-associate/",
  /*
    入口のサイトの URL。dev に出すときだけ、package.json の deploy:dev が dev の入口の URL を入れる。
    process.env.NEXT_PUBLIC_… は、ビルドのときに値がプログラムに書き込まれる（この形のまま書く必要がある）。
  */
  portalOrigin: portalOriginFrom(process.env.NEXT_PUBLIC_PORTAL_ORIGIN),
  /*
    検索に載せてよいか。問題がまだなく、公開の前なので false（すべてのページに noindex が付き、sitemap を知らせない）。
    公開するとき（開発者の指示があってから。25-aws-dva.md の 6章）に true にする。tests/e2e/exam.ts の INDEXABLE も一緒に変える。
  */
  indexable: false,
};

/**
 * 題名の頭に付ける短い試験の名前（検索結果の題名に使う。例：「AWS DVA 模擬試験（65問・130分）」）。
 * 正式な名前は長く、検索結果の題名が切れる（全角で約30字まで）ので、よく使われる呼び名「DVA」にした（SAA と同じ考え）。
 */
export const SHORT_EXAM_NAME = "AWS DVA ";

/** 検索結果に出すトップの題名（試験コード・無料・模試を前に置く） */
export const HOME_TITLE = "AWS DVA（DVA-C03）無料模試・問題集";

/**
 * SNS のカードの画像に出す試験の名前（2行。左の欄に収まるよう、行ごとに字の大きさが変わる。cert-ui の og-image.tsx）。
 * 画像のフォントには、よく使う漢字（JIS 第1水準）とかなしか入っていないので、それ以外の字は使わない。
 */
export const OG_TITLE_LINES = ["デベロッパー", "アソシエイト 模擬試験"] as const;
