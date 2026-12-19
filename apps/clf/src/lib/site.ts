/*
  ================================================================
  このサイトの設定（AWS 認定 クラウドプラクティショナー模試。clf.study-shiken.com）
  ================================================================
  画面の部品とページの中身は、SAA のサイトと共有しています（packages/cert-ui。docs/spec/13-aws-clf-saa.md 3-2 の案B）。
  このサイトだけの値（名前・URL・説明）は、ここ1か所にまとめます。変えるときは、ここだけを直せば済むようにするためです。
  試験の値（分野・時間・問題数・合格の目安）は、packages/cert-core/src/exam-spec.ts の CLF の設定にあります。
  名前と URL は開発者の決定（13-aws-clf-saa.md 1章の Q2）。

  この設定は、ブラウザの部品にも渡します（正解・解説などの秘密の値は入れない）。
*/

import { portalOriginFrom, type CertSite } from "@study-shiken/cert-ui/site";

/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * 2026-12-20 に clf.study-shiken.com から study-shiken.com/clf/ へ移した（docs/spec/23-path-migration.md の PM-2）。
 * 古い住所は、転送用の Worker（apps/redirect）が 301 で新しい住所へ送る。
 */
export const BASE_PATH = "/clf";

/** このサイトの設定 */
export const SITE: CertSite = {
  exam: "clf",
  // サイトの住所（頭まで含める）。canonical・sitemap・構造化データの URL は、ここに道をつないで作る
  siteOrigin: `https://study-shiken.com${BASE_PATH}`,
  appName: "AWS クラウドプラクティショナー模試",
  // ホーム画面のアイコンの下に出る短い名前（長いと「…」で切れるので短く）
  shortName: "AWS CLF 模試",
  // スマホのヘッダーでだけ使う短い表示名（2026-12-06 開発者の決定。packages/cert-ui/src/site.ts の headerShortName）
  headerShortName: "クラウド/プラクティショナー/模試",
  examLabel: "AWS 認定 クラウドプラクティショナー",
  description:
    "AWS 認定 クラウドプラクティショナー（CLF-C02）の無料の模擬試験（本番と同じ65問・90分）と、分野別の練習・1問ずつのモード。全問に解説つき。",
  ogImageAlt: "AWS クラウドプラクティショナー模試｜スタディしけん。AWS 認定 クラウドプラクティショナーの模擬試験（65問・90分）と分野別の練習。全問無料。",
  officialUrl: "https://aws.amazon.com/certification/certified-cloud-practitioner/",
  /*
    入口のサイトの URL。dev に出すときだけ、package.json の deploy:dev が dev の入口の URL を入れる。
    process.env.NEXT_PUBLIC_… は、ビルドのときに値がプログラムに書き込まれる（この形のまま書く必要がある）。
  */
  portalOrigin: portalOriginFrom(process.env.NEXT_PUBLIC_PORTAL_ORIGIN),
  /*
    検索に載せてよいか。2026-12-03 に開発者の指示で公開したので true（AWS-11）。
    false にすると、すべてのページに noindex が付き、検索に載らなくなる。
  */
  indexable: true,
};

/** 題名の頭に付ける短い試験の名前（検索結果の題名に使う。例：「AWS クラウドプラクティショナー模擬試験 第1回」） */
export const SHORT_EXAM_NAME = "AWS クラウドプラクティショナー";

/** 検索結果に出すトップの題名（試験の名前・試験コード・無料・模試を前に置く） */
export const HOME_TITLE = "AWS クラウドプラクティショナー（CLF-C02）無料模試";

/**
 * SNS のカードの画像に出す試験の名前（2行。左の欄に収まるよう、行ごとに字の大きさが変わる。cert-ui の og-image.tsx）。
 * 画像のフォントには、よく使う漢字（JIS 第1水準）とかなしか入っていないので、それ以外の字は使わない。
 */
export const OG_TITLE_LINES = ["クラウドプラクティショナー", "模擬試験"] as const;
