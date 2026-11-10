/*
  ================================================================
  マイページの判断と集計（M9。受験日のカウントダウンは M11 から前倒し）
  ================================================================
  docs/spec/03-features.md 4-2・4-3。DB や画面に触れない純粋な関数なので、my-stats.test.ts で単体テストしています。

    tallyAnswers     … 解答の記録から、細かい分野別・難易度別の正答率を出す（苦手が一目で分かるように）
    wrongQuestions   … 間違えた問題の一覧（克服済みかどうかつき）
    reviewPolicy     … 過去の受験の「見直し」で、どこまで見せてよいか
    examCountdown    … 受験日まであと何日か（日本の日付で数える）
    parseExamDate    … 画面から届いた受験日の形を確かめる
    parseFontScale   … 画面から届いた文字の大きさ（%）を確かめる（M5）
*/

import { addDays, jstDate } from "./date";
import type { CategoryStat } from "./grading";
import type { HistoryRow, QuestionMeta } from "./single-mode";
import type { Difficulty, SubCategory } from "./types/question";

// ---------------------------------------------------------------
// 分野別・難易度別の正答率
// ---------------------------------------------------------------

/**
 * 解答の記録から、細かい分野別・難易度別の正答数と正答率を出す。
 * 同じ問題を何回解いても、解いた回数ぶん数えます（「その分野で、どれだけ正解できているか」を見るため）。
 * プールにない問題（廃棄した問題など）の記録は数えません。
 *
 * @param history その人の解答の記録
 * @param metas 問題の分類（id・分野・細かい分野・難易度）
 * @returns 細かい分野別と難易度別の成績。正答率の低い順（苦手な順）に並べる
 */
export function tallyAnswers(
  history: readonly Pick<HistoryRow, "questionId" | "correct">[],
  metas: readonly QuestionMeta[],
): { bySubCategory: CategoryStat<SubCategory>[]; byDifficulty: CategoryStat<`${Difficulty}`>[] } {
  const metaById = new Map(metas.map((m) => [m.id, m]));
  const sub = new Map<SubCategory, { total: number; correct: number }>();
  const diff = new Map<`${Difficulty}`, { total: number; correct: number }>();

  for (const row of history) {
    const m = metaById.get(row.questionId);
    if (!m) continue;
    for (const [map, key] of [
      [sub, m.subCategory],
      [diff, `${m.difficulty}` as const],
    ] as const) {
      const s = (map as Map<string, { total: number; correct: number }>).get(key) ?? { total: 0, correct: 0 };
      s.total += 1;
      if (row.correct) s.correct += 1;
      (map as Map<string, { total: number; correct: number }>).set(key, s);
    }
  }

  /** 正答率の低い順。同じなら解いた数の多い順（はっきり苦手なものを先に） */
  const toSorted = <K extends string>(map: Map<K, { total: number; correct: number }>): CategoryStat<K>[] =>
    [...map]
      .map(([key, s]) => ({ key, ...s, rate: s.correct / s.total }))
      .sort((a, b) => a.rate - b.rate || b.total - a.total || a.key.localeCompare(b.key));

  return { bySubCategory: toSorted(sub), byDifficulty: toSorted(diff) };
}

// ---------------------------------------------------------------
// 間違えた問題の一覧
// ---------------------------------------------------------------

/** 間違えた問題1問分 */
export type WrongQuestion = {
  questionId: string;
  theme: string;
  category: QuestionMeta["category"];
  subCategory: SubCategory;
  difficulty: Difficulty;
  wrongCount: number; //   まちがえた回数
  lastWrongAt: string; //  最後にまちがえた日時（ISO 形式）
  overcome: boolean; //    克服済み（まちがえた記録が、すべて克服済みになっている）
};

/**
 * 間違えた問題の一覧を作る。
 * 並び順：まだ克服していない問題 → 克服済み。その中では、最後にまちがえたのが新しい順。
 *
 * @param history その人の解答の記録
 * @param metas 問題の分類とテーマ（プールにない問題は一覧に出さない）
 */
export function wrongQuestions(
  history: readonly HistoryRow[],
  metas: readonly (QuestionMeta & { theme: string })[],
): WrongQuestion[] {
  const metaById = new Map(metas.map((m) => [m.id, m]));
  const byQuestion = new Map<string, { wrongCount: number; lastWrongAt: string; allOvercome: boolean }>();

  for (const row of history) {
    if (row.correct) continue;
    const s = byQuestion.get(row.questionId) ?? { wrongCount: 0, lastWrongAt: "", allOvercome: true };
    s.wrongCount += 1;
    if (row.answeredAt > s.lastWrongAt) s.lastWrongAt = row.answeredAt;
    if (!row.overcome) s.allOvercome = false;
    byQuestion.set(row.questionId, s);
  }

  const list: WrongQuestion[] = [];
  for (const [questionId, s] of byQuestion) {
    const m = metaById.get(questionId);
    if (!m) continue;
    list.push({
      questionId,
      theme: m.theme,
      category: m.category,
      subCategory: m.subCategory,
      difficulty: m.difficulty,
      wrongCount: s.wrongCount,
      lastWrongAt: s.lastWrongAt,
      overcome: s.allOvercome,
    });
  }
  return list.sort(
    (a, b) => Number(a.overcome) - Number(b.overcome) || b.lastWrongAt.localeCompare(a.lastWrongAt),
  );
}

// ---------------------------------------------------------------
// 過去の受験の見直し（getReview）で、どこまで見せるか
// ---------------------------------------------------------------

/**
 * 見せ方
 *   full    … 解答・正解・解説まで見せる
 *   summary … 得点と正誤だけ見せる（解説は見せない）
 *   denied  … 見せない（「有料会員になると全履歴を振り返れます」と案内する）
 */
export type ReviewLevel = "full" | "summary" | "denied";

/**
 * 過去の受験の見直しで、どこまで見せるかを決める（03-features.md 4-2、2026-11-09 開発者の決定）。
 *
 *   有料会員                       → すべての受験を full
 *   無料会員の、直近1回の受験       → 無料セットなら full、有料セットなら summary
 *                                    （解約したあとに、有料セットの解説を無料で見られる抜け道を作らないため）
 *   無料会員の、それより前の受験     → denied
 *
 * @param input.premium 今、有料会員か（サーバーで確かめたもの）
 * @param input.isLatest その受験が、本人の一番新しい受験か
 * @param input.setIsFree その受験のセットが無料セットか
 */
export function reviewPolicy(input: { premium: boolean; isLatest: boolean; setIsFree: boolean }): ReviewLevel {
  if (input.premium) return "full";
  if (!input.isLatest) return "denied";
  return input.setIsFree ? "full" : "summary";
}

// ---------------------------------------------------------------
// 受験日のカウントダウン
// ---------------------------------------------------------------

/** カウントダウンの表示の種類 */
export type Countdown =
  | { kind: "unset" } //                「受験日を設定しよう」
  | { kind: "days"; days: number } //   「受験日まであと○日」
  | { kind: "today" } //                「今日が受験日です」
  | { kind: "past" }; //                「お疲れさまでした」（新しい受験日の設定を促す）

/**
 * 受験日まであと何日かを、日本の日付で数える（03-features.md 4-3）。
 *
 * @param examDate 受験日 "YYYY-MM-DD"（未設定なら null）
 * @param now 今の時刻
 */
export function examCountdown(examDate: string | null | undefined, now: Date): Countdown {
  if (!examDate) return { kind: "unset" };
  const today = jstDate(now);
  if (examDate === today) return { kind: "today" };
  if (examDate < today) return { kind: "past" };
  const days = Math.round((Date.parse(`${examDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  return { kind: "days", days };
}

/** 受験日として受け付ける範囲（今日から何日先まで）。入力の誤り（西暦の打ち間違いなど）を防ぐため */
export const EXAM_DATE_MAX_DAYS = 2 * 365;

/**
 * 画面から届いた受験日を確かめる。
 *
 * @param value "YYYY-MM-DD" か、削除なら null・空文字
 * @param now 今の時刻（範囲の確認に使う）
 * @returns 確かめた受験日（削除なら null）
 * @throws 形が違う・存在しない日付・過去の日付・2年より先の日付ならエラー
 */
export function parseExamDate(value: unknown, now: Date): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("受験日の形が正しくありません（例：2027-04-18）");
  }
  // 2027-02-30 のような、存在しない日付を断る（Date に直して、同じ日付に戻るかで確かめる）
  const t = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== value) {
    throw new Error("存在しない日付です");
  }
  const today = jstDate(now);
  if (value < today) throw new Error("受験日には、今日より前の日付は選べません");
  if (value > addDays(today, EXAM_DATE_MAX_DAYS)) throw new Error("受験日は2年以内の日付を選んでください");
  return value;
}

// ---------------------------------------------------------------
// 文字の大きさ（M5。docs/spec/03-features.md 2-2）
// ---------------------------------------------------------------

/**
  文字の大きさ（%）として受け付ける範囲と刻み。
  画面側の src/lib/guest-storage.ts の FONT_SCALE_MIN・MAX・STEP と同じ値です。
  shared は Lambda からも使うため、画面側（src/）のファイルを読み込めないので、ここにも書いています。
  片方を変えるときは、もう片方も合わせて変えてください。
*/
export const FONT_SCALE_LIMITS = { min: 80, max: 150, step: 10 } as const;

/**
 * 画面から届いた文字の大きさ（%）を確かめる。
 * サーバー（updateMySettings）は画面を通さずに直接呼ぶこともできるので、
 * スライダーの範囲の外の値（例：9999）が保存されて、画面が崩れることがないよう、ここで断ります。
 *
 * @param value 80〜150 の10刻みの整数か、削除なら null・undefined
 * @returns 確かめた文字の大きさ（削除なら null）
 * @throws 数でない・整数でない・範囲の外・10刻みでないならエラー
 */
export function parseFontScale(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const { min, max, step } = FONT_SCALE_LIMITS;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max ||
    (value - min) % step !== 0
  ) {
    throw new Error(`文字の大きさは ${min}〜${max} の ${step} 刻みで指定してください`);
  }
  return value;
}
