/*
  ================================================================
  SNS（X）での1日1問の自動配信（M1.5）：配信の予定の形・確認・投稿の流れ
  ================================================================
  docs/spec/05-operations.md 6章。毎朝、配信専用の問題（content/sns/、ID は sns-0001〜）を1問、
  X に画像つきで投稿します。答えと解説は、アプリの問題ページ（/q/sns-0001）で見てもらいます。

  このファイルは、X の API にも DB にも触れない「純粋な関数」だけを置いています。
    - 配信の予定（content/sns/queue.json）の形と、その確認（npm run content:check から使う）
    - 「今日はどれを投稿するか」の判断
    - 投稿の流れ（runDailyPost）。X の API・DB・画像の取得は、引数で受け取った関数を呼ぶだけ

  ■ なぜ、API や DB を引数で受け取るのか（依存性の注入）
    投稿の流れの中で直接 X の API を呼ぶと、テストのたびに本当に投稿されてしまいます。
    そこで、「画像を送る」「投稿する」「記録する」を関数として外から受け取る形にしました。
    本番（Lambda）では本物の関数を、単体テストでは「呼ばれたことを覚えるだけの偽物」を渡します。
    このように、使う部品を外から渡す作り方を「依存性の注入（DI）」といいます。

  ■ 配信してよい問題（CLAUDE.md「絶対に守るルール」6 と同じ考え方）
    開発者が確認した問題（status が reviewed か published）で、かつ、配信の予定で approved: true に
    なっているものだけを投稿します。問題プール（alg-・sec-）の問題は、ID の形が違うので予定に書けません
    （有料の問題を無料で公開しないため）。
*/

import { z } from "zod";

import { SNS_QUESTION_ID_PATTERN } from "./types/question-schema";
import type { QuestionBody, QuestionStatus } from "./types/question";

// ---------------------------------------------------------------
// 配信の予定（content/sns/queue.json）
// ---------------------------------------------------------------

/**
 * 配信の予定1件分。
 *   date       … 投稿する日（日本の日付。"2026-11-20"）
 *   questionId … 配信専用の問題の ID（"sns-0001"）
 *   xText      … X の本文（問題ページのリンクは、投稿するときに自動で後ろに付ける）
 *   altText    … 画像の代わりの文（代替テキスト。画面の読み上げを使う人に、画像の中身を伝える）
 *   approved   … 開発者が「投稿してよい」と確認したら true。false のものは投稿しない
 */
export type SnsQueueItem = {
  date: string;
  questionId: string;
  xText: string;
  altText: string;
  approved: boolean;
};

/** X の代替テキストの上限（X の API の決まり。2026-11-15 に公式ドキュメントで確認） */
export const X_ALT_TEXT_MAX = 1000;

/** 配信の予定1件分のスキーマ（スキーマ＝データの形の決まり。zod で、読み込んだ JSON がこの形かを確かめる） */
export const snsQueueItemSchema: z.ZodType<SnsQueueItem> = z.strictObject({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  questionId: z.string().regex(SNS_QUESTION_ID_PATTERN),
  xText: z.string().min(1),
  altText: z.string().min(1).max(X_ALT_TEXT_MAX),
  approved: z.boolean(),
});

/** 配信の予定の全体（1件分の配列） */
export const snsQueueSchema = z.array(snsQueueItemSchema);

// ---------------------------------------------------------------
// X の文字数
// ---------------------------------------------------------------

/** X の1投稿の上限。半角の英数字は1文字で 1、日本語などは1文字で 2 と数えて、合計 280 まで（＝全角だけなら140字） */
export const X_TEXT_MAX = 280;

/** X は、URL を長さに関係なく 23 として数える */
export const X_URL_LENGTH = 23;

/**
 * X の数え方で、文の長さを求める。
 * X は、文字の種類で重みを変えて数えます（英数字や一部の記号は 1、日本語・絵文字などは 2）。
 * 重みが 1 になる範囲は、X が公開している数え方の設定（twitter-text の version 3）のとおりです。
 *
 * @param text 数える文（URL は含めない。URL は X_URL_LENGTH を別に足す）
 * @returns X の数え方での長さ
 */
export function xTextLength(text: string): number {
  let length = 0;
  // for…of で文字列を回すと、絵文字のような「2つ分の符号でできた1文字」も1文字として取り出せる
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    const isLight =
      code <= 0x10ff || (code >= 0x2000 && code <= 0x200d) || (code >= 0x2010 && code <= 0x201f) || (code >= 0x2032 && code <= 0x2037);
    length += isLight ? 1 : 2;
  }
  return length;
}

// ---------------------------------------------------------------
// 投稿の本文とリンク
// ---------------------------------------------------------------

/*
  本文に問題ページのリンクを付けるかどうか。
  X の API は、URL を含む投稿の料金が高い（2026-11-15 の料金表で、1件 $0.200。URL なしは $0.015）ので、
  費用を抑えたくなったら、ここを false にするとリンクなしで投稿します（そのときは、本文で
  「答えはプロフィールのリンクから」のように案内する）。今はアプリに来てもらうことを優先して true です。
*/
export const X_POST_INCLUDES_LINK = true;

/**
 * 問題ページの URL を作る。
 * utm_〜 は「どこから来たか」を記録するための、URL の後ろに付ける情報（UTM パラメーター）です。
 *
 * @param origin サイトの URL の頭（例："https://fe.study-shiken.com"）
 * @param questionId 配信専用の問題の ID
 */
export function snsQuestionUrl(origin: string, questionId: string): string {
  return `${origin}/q/${questionId}?utm_source=x&utm_medium=social&utm_campaign=daily_q`;
}

/**
 * X に投稿する本文を作る（本文のあとに改行して、問題ページの URL を付ける）。
 *
 * @param item 配信の予定1件分
 * @param origin サイトの URL の頭
 */
export function buildXPostText(item: SnsQueueItem, origin: string): string {
  if (!X_POST_INCLUDES_LINK) return item.xText;
  return `${item.xText}\n${snsQuestionUrl(origin, item.questionId)}`;
}

/** 投稿する本文の、X の数え方での長さ（リンクを付けるときは、改行の 1 と URL の 23 を足す） */
export function xPostLength(item: SnsQueueItem): number {
  return xTextLength(item.xText) + (X_POST_INCLUDES_LINK ? 1 + X_URL_LENGTH : 0);
}

// ---------------------------------------------------------------
// 配信の予定の確認（npm run content:check）
// ---------------------------------------------------------------

/** 配信してよい問題の状態か（開発者が確認した reviewed か、投入済みの published） */
export function isPostableStatus(status: QuestionStatus | undefined): boolean {
  return status === "reviewed" || status === "published";
}

/**
 * 配信の予定に誤りがないかを確かめる。
 *
 * @param queue 配信の予定（スキーマの確認を通ったもの）
 * @param statusOf 問題ID → 問題の状態（その問題がなければ undefined）
 * @returns 誤りの説明の配列（なければ空）
 */
export function checkSnsQueue(queue: SnsQueueItem[], statusOf: (questionId: string) => QuestionStatus | undefined): string[] {
  const errors: string[] = [];
  const seenDates = new Set<string>();
  const seenQuestions = new Set<string>();

  for (const item of queue) {
    const label = `${item.date}（${item.questionId}）`;

    // 実在しない日付（2026-02-30 など）を見つける：Date に直して、同じ文字列に戻るかで確かめる
    const parsed = new Date(`${item.date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== item.date) {
      errors.push(`${label}：日付が正しくありません`);
    }

    // 1日1問：同じ日に2件あると、どちらを投稿するか決められない
    if (seenDates.has(item.date)) errors.push(`${label}：同じ日の予定が2件あります`);
    seenDates.add(item.date);

    // 同じ問題は1回だけ（投稿の記録が「問題ごとに1件」なので、2回目は投稿されない）
    if (seenQuestions.has(item.questionId)) errors.push(`${label}：同じ問題が2回、予定に入っています`);
    seenQuestions.add(item.questionId);

    const status = statusOf(item.questionId);
    if (status === undefined) {
      errors.push(`${label}：問題（content/sns/body/${item.questionId}.json）がありません`);
    } else if (item.approved && !isPostableStatus(status)) {
      // 開発者がまだ確認していない問題を、投稿してよいことにはできない
      errors.push(`${label}：approved が true ですが、問題の status が ${status} です（reviewed にしてから承認します）`);
    }

    const length = xPostLength(item);
    if (length > X_TEXT_MAX) {
      errors.push(`${label}：X の本文が長すぎます（${length}。上限は ${X_TEXT_MAX}。日本語は1文字で 2 と数えます）`);
    }
  }
  return errors;
}

// ---------------------------------------------------------------
// 問題の画像にできるかの確認
// ---------------------------------------------------------------

/*
  投稿の画像（src/lib/sns-image.tsx）は、1200×900 の1枚に「問題文・プログラム・解答群」を並べます。
  表や図のある問題、長いプログラムは1枚に収まらないので、配信専用の問題は、次の範囲で作ります。
  数字は、画像の大きさと文字の大きさから決めた目安です（収まるかどうかは、最後に画像を見て確かめる）。
*/

/** 画像に入れられる部品（文章・プログラムと、1行ずつ・横並びの解答群） */
const IMAGE_BLOCK_TYPES = ["lead", "p", "label", "setsumon", "code", "note", "list", "grid"];

/** 画像の大きさの目安 */
export const SNS_IMAGE_LIMITS = {
  /** プログラムの行数（全部のプログラムの合計） */
  codeLines: 14,
  /** プログラムの1行の幅（半角を 1、全角を 2 と数える） */
  codeLineWidth: 50,
  /** 問題文（プログラム以外の文章）の文字数の合計 */
  textChars: 130,
  /** 選択肢の数 */
  options: 6,
  /** 選択肢1つの幅（半角を 1、全角を 2 と数える） */
  optionWidth: 30,
};

/** 文字の幅を、半角を 1・全角を 2 として数える（プログラムの1行が枠に収まるかの目安に使う） */
function displayWidth(text: string): number {
  let width = 0;
  for (const char of text) width += (char.codePointAt(0) ?? 0) <= 0xff ? 1 : 2;
  return width;
}

/**
 * 配信専用の問題が、1枚の画像に収まる形かを確かめる。
 *
 * @param body 問題の本文
 * @returns 収まらない理由の配列（なければ空）
 */
export function snsImageProblems(body: QuestionBody): string[] {
  const problems: string[] = [];
  let codeLines = 0;
  let textChars = 0;

  for (const block of body.blocks) {
    if (!IMAGE_BLOCK_TYPES.includes(block.t)) {
      problems.push(`部品「${block.t}」は画像にできません（使えるのは、文章・プログラムと、list・grid の解答群）`);
      continue;
    }
    if (block.t === "code") {
      const lines = block.text.split("\n");
      codeLines += lines.length;
      for (const line of lines) {
        if (displayWidth(line) > SNS_IMAGE_LIMITS.codeLineWidth) {
          problems.push(`プログラムの行が長すぎます（半角 ${SNS_IMAGE_LIMITS.codeLineWidth} 文字分まで）：${line.trim()}`);
        }
      }
    } else if (block.t === "list" || block.t === "grid") {
      if (block.items.length > SNS_IMAGE_LIMITS.options) {
        problems.push(`選択肢が多すぎます（${SNS_IMAGE_LIMITS.options} 個まで）`);
      }
      for (const option of block.items) {
        if (displayWidth(option) > SNS_IMAGE_LIMITS.optionWidth) {
          problems.push(`選択肢が長すぎます（半角 ${SNS_IMAGE_LIMITS.optionWidth} 文字分まで）：${option}`);
        }
      }
    } else if ("text" in block && block.t !== "label") {
      textChars += block.text.length;
    }
  }

  if (codeLines > SNS_IMAGE_LIMITS.codeLines) {
    problems.push(`プログラムが長すぎます（${codeLines} 行。${SNS_IMAGE_LIMITS.codeLines} 行まで）`);
  }
  if (textChars > SNS_IMAGE_LIMITS.textChars) {
    problems.push(`問題文が長すぎます（${textChars} 文字。${SNS_IMAGE_LIMITS.textChars} 文字まで）`);
  }
  return problems;
}

// ---------------------------------------------------------------
// 投稿の流れ
// ---------------------------------------------------------------

/**
 * 投稿の記録（SnsPostLog）の ID。「SNS の名前#問題ID」（docs/spec/02-data-model.md の SnsPostLog）。
 * 同じ問題を同じ SNS に2回投稿しないための目印になります。
 */
export function snsPostLogId(questionId: string): string {
  return `x#${questionId}`;
}

/** 投稿の流れが外から受け取る部品（本番では本物、テストでは偽物を渡す） */
export type DailyPostDeps = {
  /** 今日の日付（日本の日付。"2026-11-20"） */
  today: string;
  /** 配信の予定 */
  queue: SnsQueueItem[];
  /** サイトの URL の頭（リンクに使う） */
  origin: string;
  /** 問題ID → 問題の状態 */
  statusOf: (questionId: string) => QuestionStatus | undefined;
  /**
   * 「これから投稿する」という記録を書く。すでに記録があれば false を返す（＝もう投稿した）。
   * 「なければ書く」を1回の操作で行う（DynamoDB の条件つき書き込み）ので、同時に2つ動いても片方しか true にならない。
   */
  claim: (logId: string, item: SnsQueueItem) => Promise<boolean>;
  /** 投稿できなかったときに、上の記録を消す（次に動かしたとき、もう一度試せるように） */
  release: (logId: string) => Promise<void>;
  /** 投稿できたら、記録に X の投稿の ID を書き足す */
  markPosted: (logId: string, postId: string) => Promise<void>;
  /** 問題の画像（PNG）を取ってくる */
  fetchImage: (questionId: string) => Promise<Uint8Array>;
  /** X の API */
  x: {
    /** 画像を送り、X が付けた画像の ID（media id）を返す */
    uploadImage: (image: Uint8Array) => Promise<string>;
    /** 画像に、代わりの文（代替テキスト）を付ける */
    setAltText: (mediaId: string, altText: string) => Promise<void>;
    /** 画像つきで投稿し、投稿の ID を返す */
    createPost: (text: string, mediaId: string) => Promise<string>;
  };
};

/**
 * 投稿の流れの結果。
 *   posted       … 投稿した
 *   no-item      … 今日の予定がない
 *   not-approved … 今日の予定はあるが、approved が false
 *   not-reviewed … 問題が、開発者の確認済み（reviewed）になっていない
 *   already      … もう投稿してある（同じ日に2回動かしたときなど）
 */
export type DailyPostResult =
  | { outcome: "posted"; questionId: string; postId: string }
  | { outcome: "no-item" }
  | { outcome: "not-approved"; questionId: string }
  | { outcome: "not-reviewed"; questionId: string }
  | { outcome: "already"; questionId: string };

/**
 * 今日の1問を投稿する。
 *
 * 手順：
 *   1. 配信の予定から、今日の日付のものを探す（なければ終わり）
 *   2. approved が true で、問題が確認済み（reviewed）であることを確かめる
 *   3. 「これから投稿する」という記録を書く（もう記録があれば、投稿済みなので終わり）
 *   4. 画像を取ってきて X に送り、代替テキストを付け、本文と一緒に投稿する
 *   5. 記録に投稿の ID を書き足す
 *
 * ■ 3 を投稿より先に行う理由（2回投稿しないため）
 *   先に投稿してから記録を書くと、投稿のあと・記録の前に止まったとき、次に動かすと同じ問題をもう一度
 *   投稿してしまいます。先に記録を書けば、最悪でも「記録はあるが投稿されていない」になるだけで、
 *   2回投稿されることはありません（宣伝の投稿は、抜けるより重なるほうが迷惑なため）。
 *   投稿する前に失敗したと分かっているときだけ、記録を消して、やり直せるようにしています。
 *
 * @param deps 今日の日付・配信の予定と、X の API・DB・画像の取得の関数
 * @returns 結果。X の API などが失敗したときは、エラーを投げます（呼び出した Lambda が開発者に知らせる）
 */
export async function runDailyPost(deps: DailyPostDeps): Promise<DailyPostResult> {
  const item = deps.queue.find((i) => i.date === deps.today);
  if (!item) return { outcome: "no-item" };
  const { questionId } = item;

  if (!item.approved) return { outcome: "not-approved", questionId };
  if (!isPostableStatus(deps.statusOf(questionId))) return { outcome: "not-reviewed", questionId };

  const logId = snsPostLogId(questionId);
  if (!(await deps.claim(logId, item))) return { outcome: "already", questionId };

  let postId: string;
  try {
    const image = await deps.fetchImage(questionId);
    const mediaId = await deps.x.uploadImage(image);
    await deps.x.setAltText(mediaId, item.altText);
    postId = await deps.x.createPost(buildXPostText(item, deps.origin), mediaId);
  } catch (e) {
    // ここに来るのは、投稿ができあがる前に失敗したとき。記録を消して、次に動かしたときにやり直せるようにする
    await deps.release(logId);
    throw e;
  }

  // 投稿はできている。ここで失敗しても記録は消さない（消すと、次に動かしたときにもう一度投稿してしまう）
  await deps.markPosted(logId, postId);
  return { outcome: "posted", questionId, postId };
}
