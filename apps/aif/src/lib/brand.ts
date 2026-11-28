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
/** このアプリの名前（仮） */
export const APP_NAME = "AWS AI プラクティショナー模試";
/**
 * AWS とは関係がないことの表記（フッターに出す）。
 * AWS の名前を使う非公式の学習サイトなので、公式のものと誤解されないようにするためです。
 */
export const DISCLAIMER =
  "このサイトは、Amazon Web Services（AWS）とは関係のない非公式の学習サイトです。AWS および AWS 認定の名称は、Amazon.com, Inc. またはその関連会社の商標です。問題はこのサイトのオリジナルで、実際の試験問題ではありません。";

/*
  利用規約とプライバシーポリシーのページ。今は基本情報のサイトのものを使います（入口のサイト apps/portal と同じ）。
  規約の中の「本サービス」に AWS AI のアプリも含まれることを、公開（MX-9）の前に確かめる（docs/spec/10-multi-exam.md 9章）。
*/
export const TERMS_URL = "https://fe.study-shiken.com/legal/terms";
export const PRIVACY_URL = "https://fe.study-shiken.com/legal/privacy";
