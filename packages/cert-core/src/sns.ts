/*
  ================================================================
  X の「今日の1問」を、基本情報 科目B 以外の試験にも広げる（S-2。docs/spec/18-sns-multi-exam.md）
  ================================================================
  毎朝 7:30 の基本情報（apps/fe）に加えて、夜 21:00 の枠で、ほかの試験の「配信のための問題」を1問ずつ投稿します。
  対象は 支援士（sc）・CLF・SAA・AWS AI（aif）・AIB の5つ（情報Ⅰ・生物は入れない。2026-12-06 開発者の決定）。
  このファイルは、その決まりを集めた「純粋な関数とデータ」だけを置いています（ファイル・DB・X の API には触れない）。
  使う所は3つです。
    - API の Worker の定期実行（apps/api/src/scheduled/sns-daily-post.ts）… 曜日の割りふり・予定の形・投稿してよい状態
    - 各試験のサイトの答えのページ（/q/<ID>。packages/cert-ui の SNS の部品）… 本文の形・採点・解説を載せてよい日
    - 生成ファイルを作るスクリプト（packages/cert-core/scripts/build-sns.ts）… 問題のファイルを本文だけ・正解だけに分ける

  ■ 配信の問題は、練習・模擬試験の問題と別のもの（計画書の決定3）
    配信の問題は、X で出して、答えのページで正解と解説を公開します。練習・模擬試験の問題を使うと、
    セットの中で解くはずの問題の正解が公開されてしまうので、配信のためだけの問題（ID は <試験>-sns-0001）を新しく作ります。
    答えのページは、この ID の形の問題だけを受け付けます（isSnsQuestionId）。

  ■ 問題のファイルの形は、試験ごとの今の形のまま
    支援士は packages/sc-content の形（記号 ア〜エ・表とコードの blocks）、CLF・SAA・AIB は cert-core の形、
    AWS AI は aif-core の形（cert-core とほぼ同じ。コードや表はない）です。
    ここで1つの形（SnsBody・SnsKey）にそろえるので、答えのページと画像は5つの試験で同じ部品を使えます。
*/

import { domainName as aifDomainName } from "@study-shiken/aif-core/domains";

import { domainName, getExamSpec } from "./exam-spec";
import type { CertExplBlock } from "./explanation";
import { isCorrect } from "./grading";
import { scBodyToQuestion, scKeyToQuestion } from "./sc-format";
import {
  checkCode,
  checkQuestionBlocks,
  CODE_LANGS,
  KANA_LABELS,
  LABELS,
  type CodeBlock,
  type Label,
  type QuestionBlock,
  type QuestionStatus,
} from "./types";

// ---------------------------------------------------------------
// 試験と曜日
// ---------------------------------------------------------------

/** 夜の枠で配信する試験（計画書 1章の決定6。情報Ⅰ・生物は入れない） */
export const SNS_EXAMS = ["sc", "clf", "aif", "saa", "aib", "gk", "pyj", "dva"] as const;
/** 夜の枠で配信する試験の ID の型 */
export type SnsExamId = (typeof SNS_EXAMS)[number];

/**
 * 投稿の枠（1日のうちの、投稿する時刻）。基本情報の朝 7:30 は別のしくみ（apps/fe/shared/sns.ts）なので、ここには入れない。
 *   evening … 夜 21:00（毎日。曜日で試験を回す）
 *   noon    … 昼 12:00（水曜だけ。DVA。2026-12-27 に追加）
 */
export type SnsSlot = "evening" | "noon";

/**
 * 枠と曜日ごとの試験（計画書 18 の 3章。0 ＝ 日曜 … 6 ＝ 土曜。null の日は投稿しない）。
 *
 * ■ DVA を昼に置いた理由
 *   夜は7つの曜日が7つの試験で埋まっています。夜の試験を1週おきにすると、ほかの試験の投稿が減ってしまいます。
 *   また、AWS の試験（火・木）と同じ夜に2つ続けて流すと読まれにくいので、間の水曜の昼休みにしました。
 */
export const SNS_EXAM_BY_WEEKDAY: Record<SnsSlot, readonly (SnsExamId | null)[]> = {
  evening: [
    "pyj", // 日：Python 3 エンジニア認定実践試験（2026-12-27 に追加）
    "sc", //  月：情報処理安全確保支援士
    "clf", // 火：AWS クラウドプラクティショナー
    "aif", // 水：AWS AI プラクティショナー
    "saa", // 木：AWS ソリューションアーキテクト アソシエイト
    "aib", // 金：AWS AI Business Strategist
    "gk", //  土：G検定（2026-12-27 に追加）
  ],
  noon: [null, null, null, "dva", null, null, null], // 水：AWS デベロッパー アソシエイト
};

/**
 * 日本の日付（"2026-12-07"）から、その日のその枠に配信する試験を返す。
 *
 * "YYYY-MM-DD" を UTC の 0時として Date にすると、getUTCDay() がその日付の曜日になります
 * （日本の日付の文字列から直接曜日を出すので、動いている機械の時刻の設定〈タイムゾーン〉に左右されない）。
 *
 * @param slot 枠（夜 か 昼）
 * @param jstDay 日本の日付（apps/fe/shared/date.ts の jstDate で作ったもの）
 * @returns 試験の ID。投稿しない曜日なら null
 */
export function snsExamOn(slot: SnsSlot, jstDay: string): SnsExamId | null {
  const weekday = new Date(`${jstDay}T00:00:00Z`).getUTCDay();
  return SNS_EXAM_BY_WEEKDAY[slot][weekday] ?? null;
}

/** 画面・画像に出す試験の名前（長い名前は、画像の帯に収まる長さにしている） */
export const SNS_EXAM_LABELS: Record<SnsExamId, string> = {
  sc: "情報処理安全確保支援士試験",
  clf: "AWS 認定 クラウドプラクティショナー",
  aif: "AWS 認定 AI プラクティショナー",
  saa: "AWS 認定 ソリューションアーキテクト アソシエイト",
  aib: "AWS 認定 AI Business Strategist",
  gk: "G検定（ジェネラリスト検定）",
  pyj: "Python 3 エンジニア認定実践試験",
  dva: "AWS 認定 デベロッパー アソシエイト",
};

/**
 * 試験ごとのアクセントの色（packages/ui/src/brand.css の --color-exam-◯◯ と同じ値。docs/design/brand.md 8章）。
 * 画像（PNG）の中では CSS の変数が使えないので、値をここに書きます。
 *   line … 線・帯など、文字でないものの色
 *   ink  … 文字に使う濃い色（白の背景で 4.5:1 以上）
 */
export const SNS_EXAM_COLORS: Record<SnsExamId, { line: string; ink: string }> = {
  sc: { line: "#8a4fd0", ink: "#6e36b3" },
  clf: { line: "#2b9ad8", ink: "#14709f" },
  aif: { line: "#c4479b", ink: "#a3337f" },
  saa: { line: "#4a62d8", ink: "#3249b8" },
  aib: { line: "#7fa11c", ink: "#546c0b" },
  gk: { line: "#d4a017", ink: "#7d5c00" },
  pyj: { line: "#b5762f", ink: "#8a5418" },
  dva: { line: "#6b7f95", ink: "#4c5d6e" },
};

/**
 * 試験ごとのハッシュタグ（xText の最後に付ける。docs/spec/18-sns-multi-exam.md 4章の決まり）。
 * 投稿の文（xText）は問題を作る担当が書くので、ここにあるタグが入っているかを checkSnsQueue で確かめます。
 * タグは、その試験を勉強している人が検索する言葉にします（多すぎると宣伝に見えるので2つまで）。
 */
export const SNS_HASHTAGS: Record<SnsExamId, readonly string[]> = {
  sc: ["#情報処理安全確保支援士", "#情報セキュリティ"],
  clf: ["#AWS認定", "#クラウドプラクティショナー"],
  aif: ["#AWS認定", "#AIプラクティショナー"],
  saa: ["#AWS認定", "#ソリューションアーキテクト"],
  aib: ["#AWS認定", "#AIBusinessStrategist"],
  gk: ["#G検定", "#ディープラーニング"],
  pyj: ["#Python", "#Python3エンジニア認定実践試験"],
  dva: ["#AWS認定", "#デベロッパーアソシエイト"],
};

/**
 * 配信の問題の ID の形（"sc-sns-0001" のように、<試験>-sns-<4桁>）。
 *
 * @param exam 試験の ID
 * @returns ID の形の正規表現
 */
export function snsQuestionIdPattern(exam: SnsExamId): RegExp {
  return new RegExp(`^${exam}-sns-\\d{4}$`);
}

/**
 * 配信の問題の ID かどうか。答えのページ・画像・採点は、この形の ID だけを受け付けます。
 * 練習・模擬試験の問題（sc-a2-0001・clf-0001 など）は形が違うので false になります
 * （ID を順に試して、セットの問題を前もって見られないようにするため）。
 *
 * @param exam 試験の ID
 * @param id 調べる ID（URL などから届いた値なので、文字列でないことも考える）
 */
export function isSnsQuestionId(exam: SnsExamId, id: unknown): id is string {
  return typeof id === "string" && snsQuestionIdPattern(exam).test(id);
}

/**
 * 選択肢の記号（支援士は ア〜エ、ほかの試験は A〜E）。
 *
 * @param exam 試験の ID
 */
export function snsLabels(exam: SnsExamId): readonly Label[] {
  return exam === "sc" ? KANA_LABELS : LABELS;
}

/**
 * 分野の名前（答えのページの「分類」に出す）。AWS AI は aif-core の分野、ほかは cert-core の試験の設定の分野。
 *
 * @param exam 試験の ID
 * @param domain 分野の番号
 */
export function snsDomainName(exam: SnsExamId, domain: number): string {
  return exam === "aif" ? aifDomainName(domain) : domainName(getExamSpec(exam), domain);
}

// ---------------------------------------------------------------
// 問題の形（本文・正解）
// ---------------------------------------------------------------

/**
 * 配信の問題の本文（ブラウザに送ってよい部分）。
 * cert-core の QuestionBody とほぼ同じ形です（試験の ID に aif を足し、過去問の出典 source は持たない）。
 */
export type SnsBody = {
  id: string; //            sc-sns-0001 の形
  exam: SnsExamId;
  domain: number;
  topic: string;
  level: "basic" | "advanced";
  status: QuestionStatus;
  question: string;
  code?: CodeBlock;
  blocks?: QuestionBlock[];
  choices: string[];
  answerCount: number;
};

/**
 * 配信の問題の正解・解説（サーバーだけが読み、採点のあとか、配信の翌日からだけ画面に出す部分）。
 * 作業の記録（factCheck など）は、サイトに要らないので持たない。
 */
export type SnsKey = {
  id: string;
  answer: Label[];
  explanation: string;
  expl?: CertExplBlock[];
  choiceNotes?: [Label, string][];
};

/** 投稿してよい（本番で出してよい）状態か。開発者が確認した reviewed と、公開済みの published（CLAUDE.md のルール6） */
export function isPostableSnsStatus(status: string | undefined): boolean {
  return status === "reviewed" || status === "published";
}

/** JSON から読んだ値を、項目の名前で読めるようにする（オブジェクトでなければ空のオブジェクト） */
const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * 問題のファイルの body 1つを、配信の問題の本文の形に直す。
 *
 * ■ 項目を1つずつ選んで写す理由（正解をブラウザに送らないため。CLAUDE.md のルール1）
 *   ...raw のように丸ごと写すと、body に正解のメモのような知らない項目が混ざっていたとき、それも画面に届いてしまいます。
 *   決まった名前の項目だけを写せば、知らない項目は付いてきません（sc-format.ts と同じ考え方）。
 *
 * @param exam 試験の ID
 * @param raw body のファイルの中身（JSON から読んだ値）
 * @returns 本文。支援士で科目A-2 でない問題は null（今は科目A-2 だけを扱う）
 */
export function toSnsBody(exam: SnsExamId, raw: unknown): SnsBody | null {
  if (exam === "sc") {
    // 支援士は sc-content の形。回を組むときと同じ変換（sc-format.ts）を使い、記号・blocks の扱いをそろえる
    const q = scBodyToQuestion(raw);
    if (!q) return null;
    return {
      id: q.id,
      exam,
      domain: q.domain,
      topic: q.topic,
      level: q.level,
      status: q.status,
      question: q.question,
      ...(q.blocks ? { blocks: q.blocks } : {}),
      choices: q.choices,
      answerCount: q.answerCount,
    };
  }
  const b = asRecord(raw);
  return {
    id: String(b.id),
    exam,
    domain: Number(b.domain),
    topic: String(b.topic ?? ""),
    level: b.level as SnsBody["level"],
    status: b.status as QuestionStatus,
    question: String(b.question ?? ""),
    ...(b.code !== undefined ? { code: b.code as CodeBlock } : {}),
    ...(b.blocks !== undefined ? { blocks: b.blocks as QuestionBlock[] } : {}),
    choices: Array.isArray(b.choices) ? (b.choices as string[]) : [],
    answerCount: Number(b.answerCount ?? 1),
  };
}

/**
 * 問題のファイルの key 1つを、配信の問題の正解・解説の形に直す（作業の記録は写さない）。
 *
 * @param exam 試験の ID
 * @param raw key のファイルの中身（JSON から読んだ値）
 */
export function toSnsKey(exam: SnsExamId, raw: unknown): SnsKey {
  const k = exam === "sc" ? scKeyToQuestion(raw) : (asRecord(raw) as Partial<SnsKey>);
  return {
    id: String(k.id),
    answer: Array.isArray(k.answer) ? k.answer : [],
    explanation: String(k.explanation ?? ""),
    ...(Array.isArray(k.expl) ? { expl: k.expl } : {}),
    ...(Array.isArray(k.choiceNotes) ? { choiceNotes: k.choiceNotes } : {}),
  };
}

/**
 * 本文と正解の組が、画面に出せる形かを確かめる（生成ファイルを作るときに使う）。
 * 文の書き方などの細かい決まりは、試験ごとの形式チェック（sc-content・cert-content）が見ます。
 * ここで止めるのは「画面や採点が壊れるもの」（ID の形・記号・選択肢の数・表やコードの形）だけです。
 *
 * @param body 本文
 * @param key 正解・解説（なければ undefined）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkSnsPair(body: SnsBody, key: SnsKey | undefined): string[] {
  const errors: string[] = [];
  const at = body.id;
  if (!isSnsQuestionId(body.exam, body.id)) errors.push(`${at}：ID は ${body.exam}-sns-0001 の形にしてください`);
  if (!["draft", "reviewed", "published"].includes(body.status)) errors.push(`${at}：status が正しくありません（${body.status}）`);
  const labels = snsLabels(body.exam);
  if (body.choices.length < 2 || body.choices.length > labels.length) errors.push(`${at}：選択肢の数が正しくありません（${body.choices.length}）`);
  if (!Number.isInteger(body.answerCount) || body.answerCount < 1 || body.answerCount >= body.choices.length) {
    errors.push(`${at}：answerCount が正しくありません（${body.answerCount}）`);
  }
  const langs = body.exam === "aif" ? CODE_LANGS : getExamSpec(body.exam).codeLangs;
  if (body.code !== undefined) errors.push(...checkCode(body.code, langs).map((e) => `${at}：${e}`));
  if (body.blocks !== undefined) errors.push(...checkQuestionBlocks(body.blocks, langs).map((e) => `${at}：${e}`));
  if (!key) {
    errors.push(`${at}：正解・解説のファイル（key）がありません`);
    return errors;
  }
  const usable = labels.slice(0, body.choices.length);
  if (key.answer.length !== body.answerCount || !key.answer.every((a) => usable.includes(a))) {
    errors.push(`${at}：正解の記号が正しくありません（${key.answer.join("・")}）`);
  }
  if (key.explanation.trim() === "") errors.push(`${at}：解説（explanation）が空です`);
  return errors;
}

/**
 * 問題のフォルダから読んだ body・key を、サイトに取り込む2つの生成ファイルの中身にする
 * （本文だけ・正解だけ。apps/fe の bodies.generated.json・keys.generated.json と同じ考え方）。
 *
 * ■ なぜ2つに分けた生成ファイルを作るのか
 *   サイトが動く Cloudflare Workers にはディスクがないので、問題のファイルは import でプログラムに取り込みます。
 *   本文と正解を1つのファイルにすると、本文だけを使う所（ブラウザに届く部品・Proxy）にも正解が入ってしまうので分けます。
 *   正解のファイルは、サイトのサーバーだけが読みます（各アプリの src/lib/sns-keys.server.ts。import "server-only"）。
 *
 * @param exam 試験の ID
 * @param rawBodies body のファイルの中身（ID の順）
 * @param rawKeys key のファイルの中身
 * @returns 本文の並び・正解の並び（どちらも ID の順）と、誤りの説明の並び
 */
export function buildSnsFiles(
  exam: SnsExamId,
  rawBodies: readonly unknown[],
  rawKeys: readonly unknown[],
): { bodies: SnsBody[]; keys: SnsKey[]; errors: string[] } {
  const errors: string[] = [];
  const bodies: SnsBody[] = [];
  for (const raw of rawBodies) {
    const exams = asRecord(raw).exam;
    if (exams !== exam) {
      errors.push(`${String(asRecord(raw).id)}：exam が ${exam} ではありません`);
      continue;
    }
    const body = toSnsBody(exam, raw);
    if (body) bodies.push(body);
    else errors.push(`${String(asRecord(raw).id)}：今は科目A-2（subject が "a2"）の問題だけを配信できます`);
  }
  bodies.sort((a, b) => a.id.localeCompare(b.id));
  const keyById = new Map(rawKeys.map((raw) => toSnsKey(exam, raw)).map((k) => [k.id, k]));
  const ids = new Set<string>();
  for (const body of bodies) {
    if (ids.has(body.id)) errors.push(`${body.id}：同じ ID が2つあります`);
    ids.add(body.id);
    errors.push(...checkSnsPair(body, keyById.get(body.id)));
  }
  for (const id of keyById.keys()) if (!ids.has(id)) errors.push(`${id}：正解・解説だけがあり、本文（body）がありません`);
  const keys = bodies.map((b) => keyById.get(b.id)).filter((k): k is SnsKey => k !== undefined);
  return { bodies, keys, errors };
}

// ---------------------------------------------------------------
// 配信の予定（apps/<試験>/content/sns/queue.json）
// ---------------------------------------------------------------

/**
 * 配信の予定1件分（基本情報の apps/fe/shared/sns.ts の SnsQueueItem と同じ形）。
 *   date       … 投稿する日（日本の日付。"2026-12-07"）
 *   questionId … 配信の問題の ID（"sc-sns-0001"）
 *   xText      … X の本文（答えのページのリンクは、投稿するときに自動で後ろに付ける）
 *   altText    … 画像の代わりの文（画面の読み上げを使う人に、画像の中身を伝える）
 *   approved   … 開発者が「投稿してよい」と確かめたら true。false のものは投稿しない
 */
export type SnsQueueItem = { date: string; questionId: string; xText: string; altText: string; approved: boolean };

/** X の代替テキストの上限（X の API の決まり。apps/fe/shared/sns.ts の X_ALT_TEXT_MAX と同じ） */
export const X_ALT_TEXT_MAX = 1000;

/**
 * 読み込んだ queue.json が決まった形かを確かめて、予定の並びとして返す。
 * 形が違えば、例外を投げて止めます（形の違う予定で投稿したり、ページを作ったりしないため）。
 *
 * @param raw queue.json の中身（JSON から読んだ値）
 * @param exam 試験の ID（questionId の形を確かめる）
 * @returns 予定の並び
 * @throws 形が違うとき
 */
export function parseSnsQueue(raw: unknown, exam: SnsExamId): SnsQueueItem[] {
  if (!Array.isArray(raw)) throw new Error(`${exam} の配信の予定（queue.json）が配列ではありません`);
  return raw.map((v, i) => {
    const r = asRecord(v);
    const keys = Object.keys(r).sort().join(",");
    const ok =
      keys === "altText,approved,date,questionId,xText" &&
      typeof r.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
      isSnsQuestionId(exam, r.questionId) &&
      typeof r.xText === "string" &&
      r.xText.length > 0 &&
      typeof r.altText === "string" &&
      r.altText.length > 0 &&
      r.altText.length <= X_ALT_TEXT_MAX &&
      typeof r.approved === "boolean";
    if (!ok) throw new Error(`${exam} の配信の予定（queue.json）の ${i + 1} 件めの形が正しくありません`);
    return { date: r.date, questionId: r.questionId, xText: r.xText, altText: r.altText, approved: r.approved } as SnsQueueItem;
  });
}

/** X の1投稿の上限（日本語は1文字で 2、英数字は 1 と数えて 280 まで。apps/fe/shared/sns.ts の X_TEXT_MAX と同じ） */
export const X_TEXT_MAX = 280;
/** 投稿のときに後ろに付ける「改行＋URL」の長さ（X は URL を長さに関係なく 23 と数える。改行が 1） */
const LINK_LENGTH = 1 + 23;

/**
 * X の数え方で、文の長さを求める（apps/fe/shared/sns.ts の xTextLength と同じ数え方。twitter-text の version 3）。
 * cert-core から apps/fe を読み込まないよう、同じ決まりをここにも書いています。
 *
 * @param text 数える文（URL は含めない）
 */
export function xTextLength(text: string): number {
  let length = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    const isLight =
      code <= 0x10ff || (code >= 0x2000 && code <= 0x200d) || (code >= 0x2010 && code <= 0x201f) || (code >= 0x2032 && code <= 0x2037);
    length += isLight ? 1 : 2;
  }
  return length;
}

/**
 * 配信の予定に誤りがないかを確かめる（生成ファイルを作るスクリプトから使う）。
 *
 * @param queue 配信の予定（parseSnsQueue を通ったもの）
 * @param exam 試験の ID
 * @param statusOf 問題の ID → 問題の状態（問題がなければ undefined）
 * @returns 誤りの説明の並び（なければ空）
 */
export function checkSnsQueue(queue: readonly SnsQueueItem[], exam: SnsExamId, statusOf: (id: string) => string | undefined): string[] {
  const errors: string[] = [];
  const dates = new Set<string>();
  const questions = new Set<string>();
  for (const item of queue) {
    const label = `${item.date}（${item.questionId}）`;
    const parsed = new Date(`${item.date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== item.date) errors.push(`${label}：日付が正しくありません`);
    // どの枠も、その試験の曜日にしか動かない。違う曜日の予定は、いつまでも投稿されないので気づけるようにする
    if (snsExamOn("evening", item.date) !== exam && snsExamOn("noon", item.date) !== exam) errors.push(`${label}：${exam} を配信する曜日ではありません（計画書 18 の 3章）`);
    if (dates.has(item.date)) errors.push(`${label}：同じ日の予定が2件あります`);
    dates.add(item.date);
    // 投稿の記録（SnsPostLog）は「問題ごとに1件」なので、同じ問題の2回めは投稿されない
    if (questions.has(item.questionId)) errors.push(`${label}：同じ問題が2回、予定に入っています`);
    questions.add(item.questionId);
    const status = statusOf(item.questionId);
    if (status === undefined) errors.push(`${label}：問題（content/sns/body/${item.questionId}.json）がありません`);
    else if (item.approved && !isPostableSnsStatus(status)) errors.push(`${label}：approved が true ですが、問題の status が ${status} です`);
    for (const tag of SNS_HASHTAGS[exam]) if (!item.xText.includes(tag)) errors.push(`${label}：xText にハッシュタグ ${tag} がありません`);
    const length = xTextLength(item.xText) + LINK_LENGTH;
    if (length > X_TEXT_MAX) errors.push(`${label}：X の本文が長すぎます（${length}。上限は ${X_TEXT_MAX}）`);
  }
  return errors;
}

/**
 * 答えのページに、正解・解説を最初から（解く前から）載せてよいか。基本情報（apps/fe/shared/sns.ts の isSnsExplanationPublic）と同じ決まりです。
 *   - 配信の当日まで … 載せない（X の投稿を見た人に、まず自分で解いてもらうため）
 *   - 配信の翌日から … 載せる（「過去の問題」として、検索から来た人も解説を読めるように）
 *
 * @param queue 配信の予定
 * @param questionId 問題の ID
 * @param today 今日の日付（日本の日付）
 * @returns 承認済みの予定にあって、配信の日が今日より前なら true
 */
export function isSnsExplanationPublic(queue: readonly SnsQueueItem[], questionId: string, today: string): boolean {
  // "YYYY-MM-DD" の文字列は、そのまま大小を比べると日付の前後と同じになる
  return queue.some((item) => item.questionId === questionId && item.approved && item.date < today);
}

// ---------------------------------------------------------------
// 採点
// ---------------------------------------------------------------

/**
 * 答えのページで送られた答えを採点する（サーバーの関数から使う）。
 *
 * ■ 届いた値を信じない
 *   サーバーの関数（Server Action）は、画面を通さずにだれでも、どんな値でも送れます。
 *   そこで、答えが「その問題の選択肢の記号」の並びで、数が正解の数と同じであることを、ここで必ず確かめます。
 *
 * @param body 問題の本文
 * @param key 正解・解説
 * @param selected 送られた答え（記号の並びのはずだが、何が届くか分からない）
 * @returns 形が正しければ { ok: true, correct }、違えば { ok: false }
 */
export function gradeSnsChoice(body: SnsBody, key: SnsKey, selected: unknown): { ok: true; correct: boolean; selected: Label[] } | { ok: false } {
  if (!Array.isArray(selected)) return { ok: false };
  const usable: readonly string[] = snsLabels(body.exam).slice(0, body.choices.length);
  const unique = [...new Set(selected)];
  if (unique.length !== body.answerCount || unique.length !== selected.length) return { ok: false };
  if (!unique.every((s) => typeof s === "string" && usable.includes(s))) return { ok: false };
  const chosen = unique as Label[];
  return { ok: true, correct: isCorrect(chosen, key.answer), selected: chosen };
}
