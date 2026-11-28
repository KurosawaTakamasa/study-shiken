/*
  ================================================================
  入口のサイトの名前・URL・運営者の表記
  ================================================================
  サイトの名前「スタディしけん」・運営者の肩書き・問い合わせ先は、基本情報のアプリ（apps/fe/shared/brand.ts）と同じです。
  今は各アプリにコピーしています（MX-4 で packages にまとめる。docs/spec/10-multi-exam.md）。
  名前を1か所にまとめているのは、変えるときにここだけを直せば済むようにするためです。
*/

/** サイトの名前（すべての試験で共通） */
export const SITE_NAME = "スタディしけん";

/** 入口のサイトの URL（正規の URL・sitemap・構造化データに使う） */
export const SITE_ORIGIN = "https://study-shiken.com";

/** 入口の一言の説明（トップの見出しの下と、検索結果の説明に使う） */
export const TAGLINE = "資格試験の模擬試験と練習問題を、無料で解ける学習サイトです。解きたい試験を選んでください。";

/**
 * 運営者の肩書き（2026-11-23 開発者の決定：名前は出さず、肩書きだけを出す）。
 * 基本情報のアプリの AUTHOR_TITLE と同じ文です。
 */
export const AUTHOR_TITLE = "専門学校で情報処理技術者試験の授業を担当する教員";

/** 問い合わせ先（基本情報のアプリと同じ） */
export const CONTACT_EMAIL = "support@study-shiken.com";

/** 利用規約・プライバシーポリシー（今は基本情報のアプリのページへのリンク。文を写すと、直すときに2か所になるため） */
export const LEGAL_LINKS = [
  { label: "利用規約", href: "https://fe.study-shiken.com/legal/terms" },
  { label: "プライバシーポリシー", href: "https://fe.study-shiken.com/legal/privacy" },
] as const;

/**
 * 各試験の実施団体とは関係がないことの表記（フッターに出す）。
 * 試験の名前を使う非公式の学習サイトなので、公式のものと誤解されないようにするためです。
 */
export const DISCLAIMER =
  "このサイトは、各試験の実施団体（IPA〈独立行政法人情報処理推進機構〉・Amazon Web Services〈AWS〉）とは関係のない非公式の学習サイトです。AWS および AWS 認定の名称は、Amazon.com, Inc. またはその関連会社の商標です。";
