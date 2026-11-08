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
  CATEGORIES,
  DIFFICULTIES,
  SUB_CATEGORIES_BY_CATEGORY,
  UNCLASSIFIED,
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

/** 細かい分野のすべての値（未分類を含む）。z.enum に渡すため、先頭に1つ以上ある配列の型にする */
const ALL_SUB_CATEGORIES: [SubCategory, ...SubCategory[]] = [
  UNCLASSIFIED,
  ...CATEGORIES.flatMap((c) => SUB_CATEGORIES_BY_CATEGORY[c]),
];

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
    f.subCategory !== UNCLASSIFIED &&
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
