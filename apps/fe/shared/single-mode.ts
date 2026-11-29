/*
  ================================================================
  1問ずつモードと「間違えた問題の解き直し」の判断
  ================================================================
  docs/spec/03-features.md の3章：
    - 1問ずつモード：分野（category）・細かい分野（subCategory）・難易度（difficulty）で絞り込み、
      条件に合う問題を1問ずつ出す。未解答 → 前回まちがえた → 前回正解した、の順に優先する
    - 解き直し：まちがえた問題のうち、まだ「克服済み」でないものを集めて出す。
      解き直して正解したら、その問題のまちがいの記録を「克服済み」（overcome = true）にする

  対象はプール全体です（2026-11-08 開発者の決定。02-data-model.md 3章）。

  ■ ここに書くもの・書かないもの
    ここにあるのは「どの問題を、どの順に出すか」を決める計算だけです（純粋な関数）。
    DB を読む・書く処理は Lambda（getQuestions・submitSingle・getRetryQuestions）にあります。
    計算を分けておくと、DB がなくても single-mode.test.ts で細かい場合分けを確かめられます。

  ■ 解答の記録（AnswerHistory）
    模擬試験・練習・1問ずつのどれで解いても、1問ごとに1行の記録が残ります。
    同じ問題を何回も解けば、記録も何行にもなります。「前回」は、いちばん新しい記録のことです。
*/

import { z } from "zod";

import {
  ALGORITHM_SUB_CATEGORIES,
  CATEGORIES,
  DIFFICULTIES,
  SECURITY_SUB_CATEGORIES,
  SUB_CATEGORIES_BY_CATEGORY,
  type Category,
  type Difficulty,
  type SubCategory,
} from "./types/question";

/** 1回の呼び出しで画面に返す問題の数（全部を一度に返すと、通信が重くなるため） */
export const SINGLE_BATCH_SIZE = 10;

// ---------------------------------------------------------------
// 絞り込みの条件
// ---------------------------------------------------------------

/** 絞り込みの条件。null（または省略）は「すべて」 */
export type QuestionFilter = {
  category: Category | null;
  subCategory: SubCategory | null;
  difficulty: Difficulty | null;
};

/** 絞り込みに使う、問題の情報（本文のうち分類だけ） */
export type QuestionMeta = {
  id: string;
  category: Category;
  subCategory: SubCategory;
  difficulty: Difficulty;
};

/** 細かい分野のすべての値（アルゴリズムとセキュリティの分を並べたもの。問題本文のスキーマと同じ書き方） */
const ALL_SUB_CATEGORIES = [...ALGORITHM_SUB_CATEGORIES, ...SECURITY_SUB_CATEGORIES] as const;

/*
  画面から届く条件の形のルール（zod）。
  条件は画面から自由に送れるので、決まった値以外は受け付けません。
  （例えば、知らない分野の名前を送っても、DB の検索に変な値が混ざらないようにする）
*/
const filterSchema = z.object({
  category: z.enum(CATEGORIES).nullish(),
  subCategory: z.enum(ALL_SUB_CATEGORIES).nullish(),
  difficulty: z
    .number()
    .int()
    .refine((d): d is Difficulty => (DIFFICULTIES as readonly number[]).includes(d))
    .nullish(),
});

/**
 * 画面から届いた絞り込みの条件を確かめる。
 *
 * @param value 条件（{ category, subCategory, difficulty }。どれも省略・null 可）
 * @returns 確かめた条件（省略された項目は null）
 * @throws 決まった値以外が入っていればエラー。分野と細かい分野の組合せがおかしいときもエラー
 */
export function parseFilter(value: unknown): QuestionFilter {
  const parsed = filterSchema.safeParse(value ?? {});
  if (!parsed.success) throw new Error("絞り込みの条件が正しくありません");
  const f: QuestionFilter = {
    category: parsed.data.category ?? null,
    subCategory: parsed.data.subCategory ?? null,
    difficulty: (parsed.data.difficulty as Difficulty | null | undefined) ?? null,
  };
  // 例：分野が「セキュリティ」なのに、細かい分野が「配列」になっている
  if (
    f.category &&
    f.subCategory &&
    !SUB_CATEGORIES_BY_CATEGORY[f.category].includes(f.subCategory)
  ) {
    throw new Error("分野と細かい分野の組合せが正しくありません");
  }
  return f;
}

/**
 * 問題が条件に合うか。
 *
 * @param q 問題の分類
 * @param f 条件
 */
export function matchesFilter(q: QuestionMeta, f: QuestionFilter): boolean {
  return (
    (f.category === null || q.category === f.category) &&
    (f.subCategory === null || q.subCategory === f.subCategory) &&
    (f.difficulty === null || q.difficulty === f.difficulty)
  );
}

// ---------------------------------------------------------------
// 出す順番
// ---------------------------------------------------------------

/** 解答の記録1行分（AnswerHistory のうち、ここで使う項目） */
export type HistoryRow = {
  id: string;
  questionId: string;
  correct: boolean;
  answeredAt: string; // ISO 形式の日時。文字の順に並べると、時刻の順になる
  overcome?: boolean | null;
};

/** 問題ごとの、その人の状況 */
export type QuestionProgress = "unanswered" | "wrong" | "correct";

/**
 * 問題ごとに、いちばん新しい記録を取り出す。
 *
 * @param history その人の解答の記録（順番は問わない）
 * @returns 問題ID → いちばん新しい記録
 */
export function latestByQuestion(history: readonly HistoryRow[]): Map<string, HistoryRow> {
  const latest = new Map<string, HistoryRow>();
  for (const row of history) {
    const prev = latest.get(row.questionId);
    if (!prev || row.answeredAt > prev.answeredAt) latest.set(row.questionId, row);
  }
  return latest;
}

/**
 * 1問ずつモードで出す順番を決める。
 *
 * 優先する順：
 *   1. 未解答（一度も解いていない）… ID の順
 *   2. 前回まちがえた               … まちがえたのが古い順（間があいたものから解き直す）
 *   3. 前回正解した                 … 解いたのが古い順
 *
 * @param questions 条件に合う問題
 * @param history その人の解答の記録
 * @returns 出す順に並べた問題IDと、それぞれの状況
 */
export function orderForSingle(
  questions: readonly QuestionMeta[],
  history: readonly HistoryRow[],
): { id: string; progress: QuestionProgress }[] {
  const latest = latestByQuestion(history);
  const rank: Record<QuestionProgress, number> = { unanswered: 0, wrong: 1, correct: 2 };

  return questions
    .map((q) => {
      const row = latest.get(q.id);
      const progress: QuestionProgress = !row ? "unanswered" : row.correct ? "correct" : "wrong";
      return { id: q.id, progress, answeredAt: row?.answeredAt ?? "" };
    })
    .sort(
      (a, b) =>
        rank[a.progress] - rank[b.progress] || a.answeredAt.localeCompare(b.answeredAt) || a.id.localeCompare(b.id),
    )
    .map(({ id, progress }) => ({ id, progress }));
}

// ---------------------------------------------------------------
// 出し方（2026-11-29 開発者の依頼「ランダム・未解答・間違えた問題と、どのような問題を解くか選べるように」）
// ---------------------------------------------------------------

/** 出し方（画面の選択肢と、Lambda が受け取る値）。AWS AI のアプリ（packages/aif-core/src/single.ts）とそろえている */
export const SINGLE_ORDERS = [
  { id: "recommended", label: "おすすめ順（未解答 → 間違えた → 正解した）" },
  { id: "random", label: "ランダム" },
  { id: "unanswered", label: "未解答の問題だけ" },
  { id: "wrong", label: "前回間違えた問題だけ" },
] as const;

/** 出し方の型 */
export type SingleOrder = (typeof SINGLE_ORDERS)[number]["id"];

/**
 * 画面から届いた出し方を確かめる（画面から届く値は書き換えられるので、知っている値だけを受け付ける）。
 *
 * @param raw 届いた値
 * @returns 出し方。省略なら "recommended"、知らない値なら null（Lambda はエラーにする）
 */
export function parseSingleOrder(raw: unknown): SingleOrder | null {
  if (raw === null || raw === undefined || raw === "") return "recommended";
  return SINGLE_ORDERS.some((o) => o.id === raw) ? (raw as SingleOrder) : null;
}

/**
 * 並びを、でたらめな順に並べかえた新しい並びを返す（フィッシャー–イェーツのシャッフル）。
 * 後ろから1つずつ「まだ決まっていない部分のどれか」と入れかえる方法で、どの並びも同じ確率で出ます。
 *
 * @param list 元の並び（書き換えない）
 * @param random 0 以上 1 未満の数を返す関数（ふつうは Math.random。テストでは決まった数を返す関数）
 * @returns 並べかえた新しい並び
 */
export function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * おすすめ順の並び（orderForSingle の結果）を、選んだ出し方に合わせて並べかえる・絞る。
 *
 * @param ordered orderForSingle の結果
 * @param order 出し方
 * @param random ランダムのときに使う関数
 * @returns 出す順の並び（未解答だけ・間違えただけのときは、当てはまるものだけ）
 */
export function applySingleOrder<T extends { progress: QuestionProgress }>(
  ordered: readonly T[],
  order: SingleOrder,
  random: () => number = Math.random,
): T[] {
  switch (order) {
    case "random":
      return shuffle(ordered, random);
    case "unanswered":
      return ordered.filter((x) => x.progress === "unanswered");
    case "wrong":
      return ordered.filter((x) => x.progress === "wrong");
    default:
      return [...ordered];
  }
}

// ---------------------------------------------------------------
// 間違えた問題の解き直し
// ---------------------------------------------------------------

/**
 * 解き直しの対象（まちがえたまま、まだ克服していない問題）を、出す順に返す。
 *
 * 「まちがえた記録のうち、overcome が true でないものが1行でもある問題」が対象です。
 * 解き直して正解すると、submitSingle がその問題のまちがいの記録をすべて overcome = true にするので、
 * 対象から外れます。そのあとまた別のところでまちがえれば、新しい記録で再び対象になります。
 *
 * 順番は、まちがえたのが古い順（最後にまちがえた日時で比べる）。
 *
 * @param history その人の解答の記録
 * @returns 問題IDの一覧
 */
export function retryQuestionIds(history: readonly HistoryRow[]): string[] {
  const lastWrongAt = new Map<string, string>();
  for (const row of history) {
    if (row.correct || row.overcome) continue;
    const prev = lastWrongAt.get(row.questionId);
    if (!prev || row.answeredAt > prev) lastWrongAt.set(row.questionId, row.answeredAt);
  }
  return [...lastWrongAt]
    .sort(([idA, a], [idB, b]) => a.localeCompare(b) || idA.localeCompare(idB))
    .map(([id]) => id);
}

/**
 * 正解したときに「克服済み」にする記録を選ぶ。
 *
 * @param history その人の解答の記録
 * @param questionId 正解した問題
 * @returns overcome = true に書き換える記録の id（まちがえていて、まだ克服済みでないもの）
 */
export function rowsToOvercome(history: readonly HistoryRow[], questionId: string): string[] {
  return history.filter((r) => r.questionId === questionId && !r.correct && !r.overcome).map((r) => r.id);
}
