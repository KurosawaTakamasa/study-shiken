/*
  ================================================================
  SNS シェアの結果カード（M12。docs/spec/03-features.md 7章）
  ================================================================
  模擬試験・練習の結果を X や Instagram でシェアするための「結果カード」の、
  形・文面・確かめ方をまとめた、純粋な関数（DB や画面に触れない関数）のファイルです。
  カードを作る Lambda（createShareCard）と、カードを表示する画面（/share/[shareId]）の両方から使います。

  ■ カードに入れるもの・入れないもの
    入れる：モード（模擬試験・練習）、得点（模擬試験だけ）、正解数・問題数、連続学習日数、受験日まであと何日
    入れない：名前・メールアドレス・利用者ID などの個人情報（カードはだれでも見られる公開ページになるため）

  ■ カードの数値はサーバーが決める
    画面から「720点でした」と送られた数値をそのまま使うと、開発者ツールで書き換えて
    「1000点でした」という偽のカードが作れてしまいます。そのため、カードの数値は
      - ログインした人 … サーバーに保存された受験の記録（Attempt）
      - ゲスト        … 採点した Lambda が、秘密の鍵で署名して渡したトークン（02-data-model.md 2-5）
    から Lambda が取り出します（amplify/functions/create-share-card/handler.ts）。
*/

import { SCORING_RULES, type ExamMode } from "./grading";

/** カードを残しておく日数。過ぎたら DynamoDB の TTL（自動で消すしくみ）で消える */
export const SHARE_CARD_TTL_DAYS = 90;

/**
 * ゲストのシェア用トークンの有効期限（秒）。採点から1時間たつと、カードを作れなくなる。
 * いつまでも使えると、トークンを人に渡して、他人の結果のカードを作り続けられるため。
 */
export const SHARE_TOKEN_TTL_SEC = 60 * 60;

/**
 * 結果カードの画像の大きさ（1200×630。X の大きい画像つきカードの比率 1.91:1）。
 * Instagram 用も同じ横長の1種類だけ（2026-11-23 開発者の決定）。
 * 画像を作る src/lib/share-image.tsx と、画像を表示する画面の両方で使うので、ここに置く。
 */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const;

/** SNS の投稿に付けるハッシュタグ（# で始まる、話題をまとめるための言葉） */
export const SHARE_HASHTAGS = ["基本情報技術者試験", "科目B"] as const;

/** 結果カードの中身（DB の ShareCard と同じ項目。userId は持たない） */
export type ShareCardContent = {
  mode: ExamMode;
  /** 得点（模擬試験の1000点換算）。練習は点数にしないので null */
  score: number | null;
  correctCount: number;
  total: number;
  /** 連続学習日数（ログインした人だけ。ゲスト・途切れているときは null） */
  streak: number | null;
  /** 受験日まであと何日（ログインして受験日を設定した人だけ。それ以外は null） */
  daysToExam: number | null;
};

/** モードの表示名 */
export const SHARE_MODE_LABEL: Record<ExamMode, string> = { mock: "模擬試験", practice: "練習" };

/**
 * 正答率（%。小数点以下は四捨五入）。問題数が 0 なら 0。
 *
 * @param correctCount 正解数
 * @param total 問題数
 */
export function correctRate(correctCount: number, total: number): number {
  return total > 0 ? Math.round((correctCount / total) * 100) : 0;
}

/**
 * 模擬試験の満点（1000点）。練習は点数にしないので null。
 * 満点はカードに保存せず、採点の決まり（shared/grading.ts の SCORING_RULES）から求めます
 * （配点を変えたときに、古いカードと食い違わないようにするため）。
 */
export function shareMaxScore(mode: ExamMode): number | null {
  const rule = SCORING_RULES[mode];
  return rule.kind === "points" ? rule.maxScore : null;
}

/**
 * 結果をひとことで表す文。カードの画像・シェアのページ・投稿の文面で使う。
 *   模擬試験：「科目B模試で720点」
 *   練習    ：「科目Bの練習で12問中10問正解」
 */
export function shareHeadline(card: ShareCardContent): string {
  if (card.mode === "mock" && card.score !== null) return `科目B模試で${card.score}点`;
  return `科目Bの${SHARE_MODE_LABEL[card.mode]}で${card.total}問中${card.correctCount}問正解`;
}

/**
 * 投稿の文面の、最初に入れておく文（利用者は投稿の前に書き直せる。03-features.md 7章）。
 * 例：「基本情報技術者試験 科目B模試で720点でした！ #基本情報技術者試験 #科目B」
 * URL は X の投稿画面に別の引数（url）で渡すので、ここには入れない。
 */
export function defaultShareText(card: ShareCardContent): string {
  const tags = SHARE_HASHTAGS.map((t) => `#${t}`).join(" ");
  return `基本情報技術者試験 ${shareHeadline(card)}でした！ ${tags}`;
}

/**
 * X の投稿画面を開く URL（intent URL）。
 * intent URL ＝ 文面などを入れた状態で X の投稿画面を開くための、X が用意している URL。
 * X の API の鍵は要らず、投稿するかどうかは、利用者が X の画面で決める。
 *
 * @param text 投稿の文面
 * @param url シェアのページの URL（X が OGP の画像つきのカードにして表示する）
 */
export function xIntentUrl(text: string, url: string): string {
  // URLSearchParams は、日本語や # などを URL で使える形（%E5… など）に書き換えてくれる
  const params = new URLSearchParams({ text, url });
  return `https://x.com/intent/post?${params.toString()}`;
}

/*
  カードの ID の形。Lambda が HMAC（下の説明）の結果を base64url（英数字と - _ だけの書き方）にして、
  先頭の22文字（約128ビット）を使う。推測できる長さではないので、ID を知っている人だけがカードを開ける。
*/
const SHARE_ID_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/** カードの ID の形が正しいか（URL から来た値を、DB に問い合わせる前に確かめる） */
export function isShareId(value: string): boolean {
  return SHARE_ID_PATTERN.test(value);
}

/** 0 以上の整数か */
function isCount(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0;
}

/** 0 以上の整数か、null（undefined も null とみなす） */
function countOrNull(v: unknown): number | null | false {
  if (v === null || v === undefined) return null;
  return isCount(v) ? v : false;
}

/**
 * DB から読んだ値を、カードの中身として確かめる。形がおかしければ null。
 * DB の値は Lambda しか書かないが、表示する前に念のため形を確かめる（壊れた値で画面が落ちないように）。
 *
 * @param item DB（ShareCard）から読んだ1件
 * @returns カードの中身。おかしければ null
 */
export function parseShareCard(item: unknown): ShareCardContent | null {
  if (!item || typeof item !== "object") return null;
  const o = item as Record<string, unknown>;
  if (o.mode !== "mock" && o.mode !== "practice") return null;
  if (!isCount(o.correctCount) || !isCount(o.total) || o.total === 0 || o.correctCount > o.total) return null;
  const score = countOrNull(o.score);
  const streak = countOrNull(o.streak);
  const daysToExam = countOrNull(o.daysToExam);
  if (score === false || streak === false || daysToExam === false) return null;
  return { mode: o.mode, score, correctCount: o.correctCount, total: o.total, streak, daysToExam };
}
