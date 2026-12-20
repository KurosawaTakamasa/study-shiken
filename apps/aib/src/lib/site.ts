/*
  ================================================================
  このサイトの設定（AWS AI ビジネスストラテジスト模試。aib.study-shiken.com）
  ================================================================
  画面の部品とページの中身は、CLF・SAA のサイトと共有しています（packages/cert-ui。docs/spec/13-aws-clf-saa.md 3-2 の案B）。
  作りを CLF・SAA と同じにしたのは、開発者の指示「最優先でデプロイまで」に合わせ、試した部品をそのまま使うためです（docs/spec/16-aws-aib.md 1章）。
  このサイトだけの値（名前・URL・説明）は、ここ1か所にまとめます。変えるときは、ここだけを直せば済むようにするためです。
  試験の値（分野・時間・問題数・合格の目安）は、packages/cert-core/src/exam-spec.ts の AIB の設定にあります。
  名前と URL は docs/spec/16-aws-aib.md 1章の決定 1。

  この設定は、ブラウザの部品にも渡します（正解・解説などの秘密の値は入れない）。
*/

import { portalOriginFrom, type CertSite } from "@study-shiken/cert-ui/site";

/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * 2026-12-21 に aib.study-shiken.com から study-shiken.com/aib/ へ移した（docs/spec/23-path-migration.md の PM-3）。
 * 古い住所は、転送用の Worker（apps/redirect）が 301 で新しい住所へ送る。
 */
export const BASE_PATH = "/aib";

/** このサイトの設定 */
export const SITE: CertSite = {
  exam: "aib",
  // サイトの住所（頭まで含める）。canonical・sitemap・構造化データの URL は、ここに道をつないで作る
  siteOrigin: `https://study-shiken.com${BASE_PATH}`,
  appName: "AWS AI ビジネスストラテジスト模試",
  // ホーム画面のアイコンの下に出る短い名前（長いと「…」で切れるので短く）
  shortName: "AWS AIB 模試",
  // スマホのヘッダーでだけ使う短い表示名（2026-12-06 開発者の決定。packages/cert-ui/src/site.ts の headerShortName）
  headerShortName: "AI ビジネス/ストラテジスト模試",
  examLabel: "AWS 認定 AI Business Strategist",
  description:
    "AWS 認定 AI Business Strategist（AIB-C01）の無料の模擬試験（ベータ試験と同じ85問・170分）と、分野別の練習・1問ずつのモード。全問に解説つき。",
  ogImageAlt:
    "AWS AI ビジネスストラテジスト模試｜スタディしけん。AWS 認定 AI Business Strategist の模擬試験（85問・170分）と分野別の練習。全問無料。",
  officialUrl: "https://aws.amazon.com/certification/certified-ai-business-strategist/",
  /*
    入口のサイトの URL。dev に出すときだけ、package.json の deploy:dev が dev の入口の URL を入れる。
    process.env.NEXT_PUBLIC_… は、ビルドのときに値がプログラムに書き込まれる（この形のまま書く必要がある）。
  */
  portalOrigin: portalOriginFrom(process.env.NEXT_PUBLIC_PORTAL_ORIGIN),
  /*
    検索に載せてよいか。開発者の指示「最優先でデプロイまで」（2026-12-03）で公開するので true（CLF・SAA と同じ）。
    false にすると、すべてのページに noindex が付き、検索に載らなくなる。
  */
  indexable: true,
  /*
    トップの「試験のかたち」の1行目（共有の部品の既定の文は CLF・SAA の「65問・うち15問は採点されない」なので、差しかえる）。
    official-facts.md 1章・5章：ベータ試験は 85問・170分。採点されない問題の数は試験ガイドに書かれていない。
  */
  examFormatNote: "ベータ試験（2026年12月3日の時点）は、問題数が85問、時間は170分（試験ガイドには130分と書かれています）。",
};

/**
 * 題名の頭に付ける短い試験の名前（検索結果の題名に使う。例：「AWS AIB 模擬試験 第1回」）。
 * 正式な名前（AI Business Strategist）は長く、検索結果の題名が切れる（全角で約30字まで）ので、試験コードの頭「AIB」にした（SAA と同じ考え方）。
 */
export const SHORT_EXAM_NAME = "AWS AIB ";

/** 検索結果に出すトップの題名（試験コード・無料・模試を前に置く） */
export const HOME_TITLE = "AWS AI Business Strategist（AIB-C01）無料模試";

/**
 * SNS のカードの画像に出す試験の名前（2行。左の欄に収まるよう、行ごとに字の大きさが変わる。cert-ui の og-image.tsx）。
 * 画像のフォントには、よく使う漢字（JIS 第1水準）とかなしか入っていないので、それ以外の字は使わない。
 */
export const OG_TITLE_LINES = ["AI ビジネスストラテジスト", "模擬試験"] as const;
