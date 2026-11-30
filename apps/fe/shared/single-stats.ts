/*
  ================================================================
  マイページの「1問ずつの記録」の集計（2026-11-30 開発者の依頼）
  ================================================================
  開発者の依頼：「1問ずつ解いたものも、マイページで正答率や間違った問題をもう一度解くなどの機能をつける。
  基本情報でも AWS でもその他の問題でも全て共通でいきます」。4つのサイトで同じ形にします（docs/spec/10-multi-exam.md 9-17）。

  マイページのほかの欄（分野別・難易度別の正答率、間違えた問題）は、模擬試験・練習・1問ずつのすべての解答を合わせて数えます。
  この欄は、1問ずつモード（/single）で解いた記録（AnswerHistory の mode が "single" の行）だけを数えます。
  「1問ずつでどれだけ進んだか」を、受験の成績と混ぜずに見られるようにするためです。

    summarizeSingleStats … 1問ずつの解答の記録から、次をまとめる
      - 解いた数（のべ）・正解の数・正答率
      - 解いた問題の種類の数と、出してよい問題の総数（「135問中 45問を解いた」）
      - 細かい分野別の正答率（苦手な順。「苦手」の印は shared/my-stats.ts の isWeak と同じ決まり）
      - 間違えた問題の一覧（1問ずつで最後に解いたときに不正解だった問題。あとで正解すれば一覧から消える）

  ■ 使わないもの
    正解・解説（QuestionKey）は使いません。集計には、解答の記録にある「正解したかどうか」だけで足ります
    （CLAUDE.md の「絶対に守るルール」1。この集計をする Lambda getMyStats には QuestionKey を読む権限もない）。

  DB や画面に触れない純粋な関数なので、single-stats.test.ts で単体テストしています。
*/

import type { CategoryStat } from "./grading";
import { tallyAnswers } from "./my-stats";
import { latestByQuestion, type HistoryRow, type QuestionMeta } from "./single-mode";
import type { Category, Difficulty, SubCategory } from "./types/question";

/** 1問ずつモードの記録を表す mode の値（submit-single/handler.ts が書く値） */
export const SINGLE_MODE = "single";

/** 1問ずつで、最後に解いたときに不正解だった問題1問分 */
export type SingleWrongItem = {
  questionId: string;
  theme: string; //            問題の題（テーマ）
  category: Category;
  subCategory: SubCategory;
  difficulty: Difficulty;
  lastAnsweredAt: string; //   最後に解いた日時（ISO 形式）
};

/** マイページの「1問ずつの記録」の欄に出すもの（Lambda getMyStats の返り値 MyStats の single） */
export type SingleStats = {
  answered: number; //     解いた数（のべ。同じ問題を2回解けば2と数える）
  correct: number; //      正解の数（のべ）
  rate: number | null; //  正答率（%。四捨五入した整数）。1問も解いていなければ null（0% と出すと、全部まちがえたように見えるため）
  solvedCount: number; //  解いた問題の種類の数（同じ問題は1と数える）
  poolTotal: number; //    出してよい問題の総数（1問ずつモードで出る問題の数）
  bySubCategory: CategoryStat<SubCategory>[]; // 細かい分野別の正答率（苦手な順）
  wrong: SingleWrongItem[]; //                    間違えた問題（最後に解いたのが新しい順）
};

/**
 * 1問ずつモードの解答の記録から、マイページの「1問ずつの記録」をまとめる。
 *
 * プールにない問題（廃棄した問題など）の記録は、どの数にも入れません
 * （「135問中 140問を解いた」のような、おかしな数にならないように）。
 *
 * @param history その人の解答の記録（すべてのモードが混ざっていてよい。mode が "single" の行だけを使う）
 * @param metas 出してよい問題の分類とテーマ（この数が「出してよい問題の総数」になる）
 * @returns 1問ずつの記録のまとめ
 */
export function summarizeSingleStats(
  history: readonly (HistoryRow & { mode?: string | null })[],
  metas: readonly (QuestionMeta & { theme: string })[],
): SingleStats {
  const metaById = new Map(metas.map((m) => [m.id, m]));
  // 1問ずつで解いた、プールにある問題の記録だけを取り出す
  const rows = history.filter((r) => r.mode === SINGLE_MODE && metaById.has(r.questionId));

  const answered = rows.length;
  const correct = rows.filter((r) => r.correct).length;

  // 問題ごとの、1問ずつで最後に解いた記録（shared/single-mode.ts の latestByQuestion。出す順番の計算と同じ「最後」の決め方）
  const latest = latestByQuestion(rows);
  const wrong: SingleWrongItem[] = [];
  for (const [questionId, row] of latest) {
    if (row.correct) continue; // 最後に正解していれば、一覧から外す（あとで正解したら消える）
    const m = metaById.get(questionId)!; // rows はプールにある問題だけなので、必ず見つかる
    wrong.push({
      questionId,
      theme: m.theme,
      category: m.category,
      subCategory: m.subCategory,
      difficulty: m.difficulty,
      lastAnsweredAt: row.answeredAt,
    });
  }
  // 最後に解いたのが新しい順（同じ時刻なら ID の順。毎回同じ並びにするため）
  wrong.sort((a, b) => b.lastAnsweredAt.localeCompare(a.lastAnsweredAt) || a.questionId.localeCompare(b.questionId));

  return {
    answered,
    correct,
    rate: answered === 0 ? null : Math.round((correct / answered) * 100),
    solvedCount: latest.size,
    poolTotal: metas.length,
    // 分野別の数え方は、マイページのほかの欄と同じ関数（shared/my-stats.ts の tallyAnswers）に任せる
    bySubCategory: tallyAnswers(rows, metas).bySubCategory,
    wrong,
  };
}
