/*
  ================================================================
  SNS（X）での1日1問の自動配信（M1.5）：配信の予定の形・確認・投稿の流れ
  ================================================================
  docs/spec/05-operations.md 6章。毎朝、配信専用の問題（content/sns/、ID は sns-0001〜）を1問、
  X に画像つきで投稿します。答えと解説は、アプリの問題ページ（/q/sns-0001）で見てもらいます。

  このファイルは、X の API にも DB にも触れない「純粋な関数」だけを置いています。
    - 配信の予定（content/sns/queue.json）の形と、その確認（npm run content:check から使う）
    - 「今日はどれを投稿するか」の判断
    - 問題ページに、解説を最初から載せてよいか（配信の翌日から。isSnsExplanationPublic）
    - sitemap.xml に書く、問題ページを最後に変えた日（snsPageLastModified）
    - 一覧ページ（/q）に並べる、配信した問題（deliveredSnsItems）
    - 投稿の流れ（runDailyPost）。X の API・DB・画像の取得は、引数で受け取った関数を呼ぶだけ

  ■ なぜ、API や DB を引数で受け取るのか（依存性の注入）
    投稿の流れの中で直接 X の API を呼ぶと、テストのたびに本当に投稿されてしまいます。
    そこで、「画像を送る」「投稿する」「記録する」を関数として外から受け取る形にしました。
    本番（Lambda）では本物の関数を、単体テストでは「呼ばれたことを覚えるだけの偽物」を渡します。
    このように、使う部品を外から渡す作り方を「依存性の注入（DI）」といいます。

  ■ 配信してよい問題（CLAUDE.md「絶対に守るルール」6 と同じ考え方）
    開発者が確認した問題（status が reviewed か published）で、かつ、配信の予定で approved: true に
    なっているものだけを投稿します。問題プール（alg-・sec-）の問題は、ID の形が違うので予定に書けません
    （模擬試験・練習の問題を、セットの外で前もって見せないため）。
*/

import { z } from "zod";

import { addDays } from "./date";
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
// 問題ページに、解説を最初から載せてよいか（2026-11-16 の SEO の更新。開発者の了承）
// ---------------------------------------------------------------

/**
 * 配信の問題ページ（/q/[問題ID]）に、正解・解説を最初から（解答する前から）載せてよいかを決める。
 *
 * ■ なぜ載せるのか
 *   問題ページは、解答してから正解・解説が届く作りなので、検索エンジンからは問題文しか見えず、
 *   「中身の薄いページ」と見られやすい。解説まで HTML に入っていれば、1ページの内容が厚くなり、検索で見つけてもらいやすくなる。
 * ■ なぜ「配信の翌日から」なのか
 *   配信の当日は、X の投稿を見た人に、まず自分で解いてもらいたいため。翌日からは「過去の問題」として解説も読めるようにする。
 *   配信の問題（sns-）は、もともと無料で公開する問題なので、配信が終わったあとに解説を載せても、ほかの問題の答えが漏れることはない。
 *   画面では、解説は「解説を見る」を押すまで閉じておく（解く前にうっかり答えが目に入らないように）。
 *
 * @param queue 配信の予定（content/sns/queue.json。スキーマの確認を通ったもの）
 * @param questionId 問題ID（"sns-0001"）
 * @param today 今日の日付（日本の日付。"2026-11-20"。shared/date.ts の jstDate で作る）
 * @returns 予定に入っていて（approved: true）、配信の日が今日より前なら true。予定にない問題は false（まだ配信していないため）
 */
export function isSnsExplanationPublic(queue: SnsQueueItem[], questionId: string, today: string): boolean {
  // "YYYY-MM-DD" の形の文字列は、そのまま大小を比べると日付の前後と同じになる
  return queue.some((item) => item.questionId === questionId && item.approved && item.date < today);
}

/**
 * 配信の問題ページ（/q/[問題ID]）の中身を、最後に変えた日を返す。sitemap.xml の lastModified に使う（2026-11-18 の SEO の更新）。
 *
 * ■ 考え方（isSnsExplanationPublic と同じ決まりから決める）
 *   - 配信の当日：問題文だけのページが出た日 ＝ 配信の日
 *   - 配信の翌日から：解説が HTML に入った日 ＝ 配信の日の翌日（そのあとは、ページの中身は変わらない）
 *   - まだ配信していない・予定にない問題：正しい日付が決められないので、undefined（sitemap に日付を書かない）
 *   同じ問題が予定に2回あるときは、早いほうの日で決める（isSnsExplanationPublic も、どれか1つが過ぎていれば載せるため）。
 * ■ なぜ「今日」で決めずに、正しい日付にこだわるのか
 *   検索エンジンは lastModified を「中身が変わったかどうか」の手がかりにする。変わっていないのに新しい日付を書くと、
 *   このサイトの lastModified 全体が信用されなくなるため（src/app/sitemap.ts の説明）。
 *
 * @param queue 配信の予定（スキーマの確認を通ったもの）
 * @param questionId 問題ID（"sns-0001"）
 * @param today 今日の日付（日本の日付。"2026-11-20"）
 * @returns "YYYY-MM-DD"。決められないときは undefined
 */
export function snsPageLastModified(queue: SnsQueueItem[], questionId: string, today: string): string | undefined {
  // 承認済みの予定のうち、いちばん早い配信の日（"YYYY-MM-DD" は文字列のまま比べてよい）
  const first = queue
    .filter((item) => item.questionId === questionId && item.approved)
    .map((item) => item.date)
    .sort()[0];
  if (first === undefined || first > today) return undefined; // まだ配信していない（予定にない）
  if (first === today) return first; // 配信の当日（問題文だけ）
  return addDays(first, 1); // 配信の翌日に解説が入った
}

// ---------------------------------------------------------------
// 問題ページを検索に出してよいか（2026-11-21 の SEO の更新。開発者の決定）
// ---------------------------------------------------------------

/**
 * まだ検索に出さない問題ページに付ける、X-Robots-Tag（応答ヘッダー）の値。
 *
 * X-Robots-Tag ＝ HTML の <meta name="robots"> と同じ意味を、HTTP の応答ヘッダーで伝える書き方。
 *   noindex … このページを検索結果に載せない
 *   follow  … ただし、ページの中のリンク（記事・一覧へのリンク）はたどってよい
 */
export const SNS_UNPUBLISHED_X_ROBOTS_TAG = "noindex, follow";

/**
 * 配信の問題ページ（/q/[問題ID]）を、検索に出してよい（sitemap.xml に入れ、noindex を付けない）かを決める。
 *
 * ■ なぜ配信前のページを検索に出さないのか
 *   まだ解説が載っていないページは、問題文だけの「中身の薄いページ」です。Search Console で
 *   「検出 - インデックス未登録」「クロール済み - インデックス未登録」がたくさん出ていて、その多くが配信前の問題ページでした。
 *   中身の薄いページが多いと、サイト全体の読みに来る回数（クロール）が後回しにされやすいため、
 *   解説が載る日までは sitemap.xml に入れず、noindex にします。
 * ■ なぜ isSnsExplanationPublic と同じ決まりにするのか
 *   「解説がページに載った日」から検索に出せば、検索エンジンが読みに来たときには、いつも解説まで入った厚いページになるからです。
 *   決まりを2つに分けると、片方だけ直して食い違うおそれがあるので、同じ関数を呼びます。
 *
 * @param queue 配信の予定（スキーマの確認を通ったもの）
 * @param questionId 問題ID（"sns-0001"）
 * @param today 今日の日付（日本の日付。"2026-11-20"）
 * @returns 配信の翌日から true。配信の当日まで・予定にない問題は false
 */
export function isSnsPageIndexable(queue: SnsQueueItem[], questionId: string, today: string): boolean {
  return isSnsExplanationPublic(queue, questionId, today);
}

/**
 * 配信した（配信の日が今日まで）問題を、新しい順に返す。一覧ページ（/q）に並べるために使う。
 *
 * 今日の分も入れます（朝 7:30 に投稿する問題で、X から来た人も一覧から探せるように）。
 * まだ配信していない問題は入れません。一覧に出すと、これから投稿する問題を前もって見せてしまうためです。
 * 同じ問題が予定に2回あっても、1回だけ（早いほうの日）にします。
 *
 * @param queue 配信の予定（スキーマの確認を通ったもの）
 * @param today 今日の日付（日本の日付。"2026-11-20"）
 * @returns 予定の項目（承認済み・今日まで）を、配信の日の新しい順に
 */
export function deliveredSnsItems(queue: SnsQueueItem[], today: string): SnsQueueItem[] {
  const firstByQuestion = new Map<string, SnsQueueItem>();
  for (const item of queue) {
    if (!item.approved || item.date > today) continue;
    const seen = firstByQuestion.get(item.questionId);
    if (!seen || item.date < seen.date) firstByQuestion.set(item.questionId, item);
  }
  return [...firstByQuestion.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * 問題ページの下に出す「前に配信した問題・次に配信した問題・同じ分野の問題」を、配信した問題の中から選ぶ（2026-11-18 の SEO の更新：内部リンク）。
 *
 * ■ なぜ作るのか
 *   以前は、問題ページどうしのリンクがなく、問題ページへは一覧（/q）か X の投稿からしか来られなかった。
 *   問題ページから次の問題へ進めると、利用者は続けて解け、検索エンジンもページのつながりをたどりやすくなる。
 * ■ 配信した問題だけから選ぶ
 *   引数の delivered は、deliveredSnsItems で選んだもの（今日までに配信した問題）を渡す。
 *   まだ配信していない問題へのリンクを出すと、これから投稿する問題を前もって見せてしまうため。
 *   今のページの問題がまだ配信していない（開発サーバーなどで直接開いた）ときは、前・次は出さず、同じ分野の問題だけを返す。
 * ■ 「前・次」は配信の順（番号の順ではない）
 *   配信の予定は番号の順とは限らない（例：11-17 に No.5、11-18 に No.3）。そのため画面では「前の問題」ではなく
 *   「前に配信した問題」「次に配信した問題」と書き、番号の前後だと思われないようにする。
 *
 * ジェネリクス（<T extends …>）＝「id と subCategory を持っていれば、どんな形の値でも受け取れる」という書き方。
 * 受け取った値の形のまま（本文や配信の日を付けたまま）返せるので、呼び出す側で探し直さなくてよい。
 *
 * @param delivered 配信した問題（配信の新しい順。deliveredSnsItems と同じ並び）
 * @param questionId 今のページの問題ID
 * @param subCategory 今のページの問題の細かい分野（"array" など）
 * @param sameFieldCount 同じ分野の問題を、いくつまで返すか
 * @returns prev ＝ 1つ前に配信した問題、next ＝ 1つあとに配信した問題（なければ undefined）、
 *          sameField ＝ 同じ分野の問題（新しい順。今の問題・前・次は除く）
 */
export function pickRelatedSnsQuestions<T extends { id: string; subCategory: string }>(
  delivered: T[],
  questionId: string,
  subCategory: string,
  sameFieldCount: number,
): { prev: T | undefined; next: T | undefined; sameField: T[] } {
  const index = delivered.findIndex((q) => q.id === questionId);
  // 並びは新しい順なので、1つ後ろ（index + 1）が「前に配信した問題」、1つ前（index - 1）が「あとに配信した問題」
  const prev = index >= 0 ? delivered[index + 1] : undefined;
  const next = index > 0 ? delivered[index - 1] : undefined;
  // 同じリンクが2回並ばないよう、前・次に出した問題は「同じ分野」から外す
  const shown = new Set([questionId, prev?.id, next?.id]);
  const sameField = delivered.filter((q) => q.subCategory === subCategory && !shown.has(q.id)).slice(0, sameFieldCount);
  return { prev, next, sameField };
}

/**
 * 記事の最後に並べる「今日の1問」を、配信した問題の中から、新しい順に count 問まで選ぶ（2026-11-18 の SEO の更新：内部リンク）。
 *
 * ■ 分野の指定
 *   記事ごとに「この記事に合う分野」（subCategories）を指定できる。指定したときは、その分野の問題だけを選ぶ。
 *   指定しないときは、分野を問わず、新しく配信したものから選ぶ。
 *   合う問題が1つもないときは空の配列を返す（記事の部品は、そのとき何も出さない）。
 *
 * @param delivered 配信した問題（配信の新しい順。deliveredSnsItems と同じ並び）
 * @param count いくつまで返すか
 * @param subCategories 出す細かい分野（"array" など）。省略したときは、分野を問わない
 * @returns 選んだ問題（新しい順のまま）
 */
export function pickLatestDelivered<T extends { subCategory: string }>(
  delivered: T[],
  count: number,
  subCategories?: readonly string[],
): T[] {
  return delivered.filter((q) => !subCategories || subCategories.includes(q.subCategory)).slice(0, count);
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

/**
 * 画像の大きさの目安。
 * プログラムのある問題（アルゴリズム）は、左に問題文とプログラム、右に選択肢を並べます。
 * プログラムのない問題（セキュリティの事例の問題）は、上に問題文、下に選択肢を、画像の幅いっぱいに並べるので、
 * 問題文と選択肢を長く書けます（textOnly のほうの数字）。
 */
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
  /** プログラムのない問題：問題文の文字数の合計・選択肢の数・選択肢1つの幅 */
  textOnly: { textChars: 300, options: 4, optionWidth: 80 },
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

  // プログラムがあるかどうかで、並べ方（と、書ける長さ）が変わる
  const hasCode = body.blocks.some((block) => block.t === "code");
  const limits = hasCode ? SNS_IMAGE_LIMITS : { ...SNS_IMAGE_LIMITS, ...SNS_IMAGE_LIMITS.textOnly };

  for (const block of body.blocks) {
    if (!IMAGE_BLOCK_TYPES.includes(block.t)) {
      problems.push(`部品「${block.t}」は画像にできません（使えるのは、文章・プログラムと、list・grid の解答群）`);
      continue;
    }
    if (block.t === "code") {
      const lines = block.text.split("\n");
      codeLines += lines.length;
      for (const line of lines) {
        if (displayWidth(line) > limits.codeLineWidth) {
          problems.push(`プログラムの行が長すぎます（半角 ${limits.codeLineWidth} 文字分まで）：${line.trim()}`);
        }
      }
    } else if (block.t === "list" || block.t === "grid") {
      if (block.items.length > limits.options) {
        problems.push(`選択肢が多すぎます（${limits.options} 個まで）`);
      }
      for (const option of block.items) {
        if (displayWidth(option) > limits.optionWidth) {
          problems.push(`選択肢が長すぎます（半角 ${limits.optionWidth} 文字分まで）：${option}`);
        }
      }
    } else if ("text" in block && block.t !== "label") {
      textChars += block.text.length;
    }
  }

  if (codeLines > limits.codeLines) {
    problems.push(`プログラムが長すぎます（${codeLines} 行。${limits.codeLines} 行まで）`);
  }
  if (textChars > limits.textChars) {
    problems.push(`問題文が長すぎます（${textChars} 文字。${limits.textChars} 文字まで）`);
  }
  return problems;
}

// ---------------------------------------------------------------
// 検証役の結果（content/sns/verify/<問題ID>/）
// ---------------------------------------------------------------

/*
  配信する問題は、1問ごとに、問題を作った担当とは別の「検証役」が確かめます（2026-11-15、開発者の決定）。
    アルゴリズム … 擬似言語のプログラムを Python に書き直して実際に動かし、
                    すべての選択肢について「実行結果と一致するか」を判定する（content/sns/verify/<問題ID>/python.py）
    セキュリティ … プログラムがないので、本文だけを読んで、すべての選択肢の正誤を判定する
  検証役は正解を見ません。正解と同じ選択肢「だけ」が当てはまると判定したときに、合格とします。
  （最初は Python・Java・Rust の3人で確かめる案でしたが、開発者の決定で Python の1回にしました。
    最初の8問は3つの言語で確かめ、すべて一致しています。）
*/

/** 検証役の名前。アルゴリズムは "python"、セキュリティは "review" */
export const SNS_VERIFIERS = {
  algorithm: ["python"],
  security: ["review"],
} as const;

/** 検証役1人分の結果（content/sns/verify/<問題ID>/<検証役>.json） */
export type SnsVerifyResult = {
  questionId: string;
  /** 検証役の名前（"python" か "review"） */
  language: string;
  /** 実行結果（セキュリティでは、判断の要点） */
  computed: string;
  /** 当てはまった選択肢の記号。ちょうど1つに決まらなかったら null */
  answer: string | null;
  /** すべての選択肢について、当てはまるかどうか */
  options: { choice: string; text: string; matches: boolean }[];
  /** 問題文の不備の指摘（なければ空文字） */
  notes: string;
};

/** 検証役1人分の結果のスキーマ */
export const snsVerifyResultSchema: z.ZodType<SnsVerifyResult> = z.strictObject({
  questionId: z.string().regex(SNS_QUESTION_ID_PATTERN),
  language: z.string().min(1),
  computed: z.string(),
  answer: z.string().nullable(),
  options: z.array(z.strictObject({ choice: z.string(), text: z.string(), matches: z.boolean() })).min(2),
  notes: z.string(),
});

/**
 * 1問について、検証役の結果があって、正解と合っているかを確かめる。
 *
 * @param body 問題の本文（分野と選択肢の数を見る）
 * @param correctAnswer 正解の記号（key ファイルの answer）
 * @param results 検証役の結果（検証役の名前 → 結果。ファイルがなければ、その名前は入っていない）
 * @returns 合格でない理由の配列（合格なら空）
 */
export function snsVerifyProblems(
  body: QuestionBody,
  correctAnswer: string,
  results: Record<string, SnsVerifyResult | undefined>,
): string[] {
  const problems: string[] = [];
  for (const verifier of SNS_VERIFIERS[body.category]) {
    const result = results[verifier];
    if (!result) {
      problems.push(`検証役 ${verifier} の結果（content/sns/verify/${body.id}/${verifier}.json）がありません`);
      continue;
    }
    if (result.questionId !== body.id || result.language !== verifier) {
      problems.push(`検証役 ${verifier} の結果の questionId・language が、ファイルの場所と合っていません`);
    }
    // すべての選択肢を判定していること（一部だけを見て「合っている」としていないこと）
    if (result.options.length !== body.optionCount) {
      problems.push(`検証役 ${verifier} が判定した選択肢の数（${result.options.length}）が、問題の選択肢の数（${body.optionCount}）と違います`);
    }
    // 当てはまる選択肢が、正解の1つだけであること（2つ以上なら、答えが1つに決まらない問題）
    const matched = result.options.filter((o) => o.matches).map((o) => o.choice);
    if (matched.length !== 1 || matched[0] !== correctAnswer || result.answer !== correctAnswer) {
      problems.push(
        `検証役 ${verifier} の結果が正解（${correctAnswer}）と合いません（当てはまった選択肢：${matched.join("・") || "なし"}）`,
      );
    }
    // 検証役が不備を指摘していたら、直すか、指摘を解消してからでないと配信しない
    if (result.notes.trim() !== "") problems.push(`検証役 ${verifier} が不備を指摘しています：${result.notes}`);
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
