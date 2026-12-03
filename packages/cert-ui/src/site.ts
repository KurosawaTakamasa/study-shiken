/*
  ================================================================
  サイトの設定（CertSite）：AWS 認定 CLF・SAA・AIB のサイトごとに違う「名前・URL・説明」をまとめたもの
  ================================================================
  packages/cert-ui の部品（解答画面・結果・マイページなど）は、CLF・SAA・AIB の3つのサイトで同じものを使います
  （docs/spec/13-aws-clf-saa.md 3-2 の案B）。サイトごとに違うのは、試験（分野・時間など）と、名前・URL・説明の文だけです。
    - 試験の値 … packages/cert-core の試験の設定（ExamSpec。exam-spec.ts）。この設定では試験の ID（exam）だけを持ち、
                  中身は getExamSpec(exam) で読みます（同じ値を2か所に書かないため）
    - 名前・URL・説明 … この CertSite。各アプリの src/lib/site.ts で1つ作ります

  ■ ブラウザに渡してよい値だけを入れる
    この設定は、ブラウザで動く部品（"use client"）にも props（部品に渡す値）として渡します。
    そのため、文字と数と true/false だけの、ただのデータにしています（関数や正解・解説は入れない）。
    props で渡す値は、サーバーからブラウザへ JSON のような形で送られるので、関数は渡せず、正解を入れるとブラウザに見えてしまうためです。
*/

import { getExamSpec, type ExamId, type ExamSpec } from "@study-shiken/cert-core/exam-spec";

/** サイトの名前（すべての試験で共通。apps/aif・apps/portal の SITE_NAME と同じ） */
export const SITE_NAME = "スタディしけん";

/**
 * 記事の書き手・運営者の肩書き（2026-11-23 開発者の決定：名前は出さず、肩書きだけを出す）。
 * apps/aif/src/lib/brand.ts・apps/portal の AUTHOR_TITLE と同じ文。
 */
export const AUTHOR_TITLE = "専門学校で情報処理技術者試験の授業を担当する教員";

/**
 * AWS とは関係がないことの表記（フッターに出す）。AWS AI のサイト（apps/aif/src/lib/brand.ts の DISCLAIMER）と同じ文。
 * AWS の名前を使う非公式の学習サイトなので、公式のものと誤解されないようにするためです。
 */
export const DISCLAIMER =
  "このサイトは、Amazon Web Services（AWS）とは関係のない非公式の学習サイトです。AWS および AWS 認定の名称は、Amazon.com, Inc. またはその関連会社の商標です。問題はこのサイトのオリジナルで、実際の試験問題ではありません。";

/** 1つのサイトの設定 */
export type CertSite = {
  /** 試験の ID（"clf" | "saa" | "aib"）。API にも毎回この値を渡す（apps/api/src/routes/cert-exam.ts の requireExam） */
  exam: ExamId;
  /** このサイトの正規の URL（例：https://clf.study-shiken.com。canonical・sitemap に使う） */
  siteOrigin: string;
  /** アプリの名前（例：「AWS クラウドプラクティショナー模試」。試験の設定の siteName と同じ） */
  appName: string;
  /** ホーム画面のアイコンの下に出る短い名前（PWA の short_name。長いと「…」で切れるので短くしたもの） */
  shortName: string;
  /** 画面に出す試験の名前（例：「AWS 認定 クラウドプラクティショナー」） */
  examLabel: string;
  /** サイトの説明（検索結果の説明と、PWA の説明に使う） */
  description: string;
  /** SNS のカードの画像の代わりの文（og:image:alt） */
  ogImageAlt: string;
  /** 公式の試験のページ（別のタブで開く。「AWS の公式サイト」と分かる文字で出す） */
  officialUrl: string;
  /** 入口のサイト（試験を選ぶページ）の URL */
  portalOrigin: string;
  /**
   * 検索に載せてよいか。公開の前は false（すべてのページに noindex を付け、sitemap を知らせない）。
   * 公開するとき（13-aws-clf-saa.md の AWS-11。開発者の指示があってから）に true にする。
   */
  indexable: boolean;
  /**
   * トップの「試験のかたち」の1行目（問題数と時間）を、このサイトだけの文に差しかえるとき指定する（省略できる）。
   * 省略すると「問題数は65問（うち15問は採点されない問題…）」の文になる（CLF・SAA の試験ガイドの値）。
   * AIB（2026-12-03）は、ベータ試験の 85問・170分で、採点されない問題の数が試験ガイドに書かれていないため、この値で差しかえる
   * （CLF・SAA の画面を変えずに、AIB だけ正しい事実を出すため）。
   */
  examFormatNote?: string;
};

/**
 * サイトの設定から、試験の設定を読む（短く書くための関数）。
 *
 * @param site サイトの設定
 * @returns 試験の設定（分野・時間・問題数・合格の目安など）
 */
export function specOf(site: Pick<CertSite, "exam">): ExamSpec {
  return getExamSpec(site.exam);
}

/**
 * 利用規約のページの URL。スタディしけんのすべてのサイトで共通の文書で、入口のサイトに1か所だけ置いている
 * （apps/aif/src/lib/brand.ts の TERMS_URL と同じ考え方）。
 *
 * @param site サイトの設定
 */
export function termsUrl(site: Pick<CertSite, "portalOrigin">): string {
  return `${site.portalOrigin}/legal/terms`;
}

/**
 * プライバシーポリシーのページの URL（利用規約と同じく、入口のサイトに1か所だけ）。
 *
 * @param site サイトの設定
 */
export function privacyUrl(site: Pick<CertSite, "portalOrigin">): string {
  return `${site.portalOrigin}/legal/privacy`;
}

/**
 * 入口のサイトの URL を決める。
 * dev に出すときだけ、package.json の deploy:dev が NEXT_PUBLIC_PORTAL_ORIGIN に dev の入口の URL を入れる
 * （dev のアカウントは本番とは別なので、本番の入口へ移るとログインし直しになるため。apps/aif と同じ）。
 * NEXT_PUBLIC_ で始まる環境変数は、ビルドのときに値がプログラムに書き込まれる（画面でも読める）。秘密の値ではない。
 *
 * @param fromEnv process.env.NEXT_PUBLIC_PORTAL_ORIGIN の値（各アプリの site.ts で読んで渡す）
 * @returns 入口のサイトの URL
 */
export function portalOriginFrom(fromEnv: string | undefined): string {
  return fromEnv || "https://study-shiken.com";
}
