/*
  ================================================================
  サイトとアプリの名前（AWS AI プラクティショナー）
  ================================================================
  サイトの名前「スタディしけん」は、基本情報のアプリ（apps/fe/shared/brand.ts の SITE_NAME）と同じです。
  アプリの名前は仮置き（docs/spec/10-multi-exam.md 9章の要確認事項1。開発者が決めたら直す）。
  名前を1か所にまとめているのは、変えるときにここだけを直せば済むようにするためです。
*/

/** サイトの名前（すべての試験で共通） */
export const SITE_NAME = "スタディしけん";
/** このサイトの正規の URL（2026-11-29 に公開。正規の URL・sitemap・robots.txt に使う） */
export const SITE_ORIGIN = "https://aif.study-shiken.com";
/** このアプリの名前（仮） */
export const APP_NAME = "AWS AI プラクティショナー模試";
/**
 * AWS とは関係がないことの表記（フッターに出す）。
 * AWS の名前を使う非公式の学習サイトなので、公式のものと誤解されないようにするためです。
 */
export const DISCLAIMER =
  "このサイトは、Amazon Web Services（AWS）とは関係のない非公式の学習サイトです。AWS および AWS 認定の名称は、Amazon.com, Inc. またはその関連会社の商標です。問題はこのサイトのオリジナルで、実際の試験問題ではありません。";

/**
 * 記事の書き手・運営者の肩書き（2026-11-23 開発者の決定：名前は出さず、肩書きだけを出す）。
 * 基本情報のアプリ（apps/fe/shared/brand.ts）・入口（apps/portal/src/lib/brand.ts）の AUTHOR_TITLE と同じ文。
 */
export const AUTHOR_TITLE = "専門学校で情報処理技術者試験の授業を担当する教員";

/** 入口のサイト（試験を選ぶページ。2026-11-29。フッターからリンクする） */
export const PORTAL_ORIGIN = "https://study-shiken.com";

/*
  利用規約とプライバシーポリシーのページ。スタディしけんのすべてのサイトで共通の文書で、入口のサイトに1か所だけ置いています
  （2026-11-29 開発者の指示。文書の「本サービス」には、この AWS AI のアプリも含まれる。apps/portal/src/lib/brand.ts の LEGAL_SCOPE）。
*/
export const TERMS_URL = `${PORTAL_ORIGIN}/legal/terms`;
export const PRIVACY_URL = `${PORTAL_ORIGIN}/legal/privacy`;
