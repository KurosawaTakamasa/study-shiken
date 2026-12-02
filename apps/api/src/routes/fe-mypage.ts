/*
  ================================================================
  基本情報のマイページ・結果の見直し（Cloudflare 移行の CF-4）
  ================================================================
  今の Lambda を、D1（SQL のデータベース）に書き直したものです。
    - getReview   … apps/fe/amplify/functions/get-review/handler.ts
    - getMyStats  … apps/fe/amplify/functions/get-my-stats/handler.ts
  あわせて、画面が今 AppSync のモデル（Attempt・UserStats）を直接読んでいる2つを、操作として足しました
  （apps/fe/src/lib/api.ts の listMyAttempts・fetchMyStreak の置きかえ。この API では、画面から表を直接読めないため）。

  操作（どれもログインが必要。ゲストは 401）：
    POST /v1/getReview       { attemptId } … 本人の過去の受験を、正解・解説つきで見直す（ReviewResponse）
    POST /v1/getMyStats      {}            … マイページの成績（MyStats）
    POST /v1/listMyAttempts  {}            … 本人の受験の一覧 [{ setId, correctCount, total, score, submittedAt }]（新しい順）
    POST /v1/getMyStreak     {}            … 本人の連続学習日数（まだ解いていなければ null）

  ■ だれの記録かは、ログインの印からだけ決める（CLAUDE.md ルール2）
    本人の ID は userIdOf(c) からだけ取り出し、SQL の WHERE userId = ? で絞ります。
    本文に userId などが入っていても使いません（使うと、他人の ID を名乗って、その人の記録を読めてしまうため）。

  ■ 他人の受験と、ない受験は、同じ答え（404「受験の記録が見つかりません」）にする
    「他人のものです」と区別して答えると、その ID の受験が存在することが分かってしまうためです。

  ■ 正解・解説を読むのは、本人の受験だと確かめたあと（CLAUDE.md ルール1）
    getReview は、受験が本人のものだと確かめてから、初めて getKeys（正解・解説）を呼びます。
    確かめる前に読まないのは、確かめ忘れ1つで他人の解答や解説が漏れてしまうのを防ぐためです。
    getMyStats・listMyAttempts・getMyStreak は、正解・解説を一切読みません
    （成績の集計には、解答の記録にある「正解したかどうか」だけで足りるため）。

  ■ 2026-11-16 に有料プランをやめたので、本人の受験ならどれでも見直せ、成績も全部の項目を返します
    （それまでの「無料会員は直近1回だけ」の版は、ブランチ paid-version に残しています）。
*/

import { Hono } from "hono";

import { grade, type ExamMode, type GradeResult } from "../../../fe/shared/grading";
import { tallyAnswers, wrongQuestions } from "../../../fe/shared/my-stats";
import type { QuestionMeta } from "../../../fe/shared/single-mode";
import { summarizeSingleStats } from "../../../fe/shared/single-stats";
import type { StreakState } from "../../../fe/shared/streak";
import type { AttemptRow, MyStats, ReviewResponse } from "../../../fe/shared/types/mypage";
import { CHOICES, type Choice, type QuestionBody, type QuestionKey } from "../../../fe/shared/types/question";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { toBool } from "../lib/db";
import { ApiError } from "../lib/errors";
import { getBodies, getExamSet, getKeys, listQuestionMetas, type ExamSetItem } from "../lib/fe-content";
import { listHistory, listOwnAttempts } from "../lib/fe-records";
import { readStreak } from "../lib/streak";
import { readBody } from "../lib/request";

export const feMypageRoutes = new Hono<AppEnv>();

/** 他人の受験か、存在しない受験かを区別しないための、共通の文言 */
const NOT_FOUND_MESSAGE = "受験の記録が見つかりません";

// ---------------------------------------------------------------
// getReview（過去の受験の見直し）
// ---------------------------------------------------------------

/** 表 Attempt から読む、見直しに使う項目 */
type AttemptForReview = {
  id: string;
  setId: string;
  mode: ExamMode;
  durationSec: number;
  late: number | null; //  0・1（SQLite には真偽の型がないため）。古い記録では NULL
  submittedAt: string;
};

/** 1問ごとの記録（AnswerHistory）のうち、見直しで使うもの */
type AnswerRecord = { chosen: Choice | null; correct: boolean };

/**
 * 過去の受験を、提出したときと同じ形（採点結果・問題本文・正解・解説）で返す。
 *   1. 本人の受験か確かめる（違えば、ないときと同じ 404）
 *   2. セットと、その受験の1問ごとの記録を読み、問題の並び順を決める
 *   3. 本人の受験と分かったので、ここで初めて正解・解説を読み、保存した解答を今の正解で採点し直す
 *
 * 受け取るもの：{ attemptId }（受験 ID）
 * 返すもの：ReviewResponse（結果画面でそのまま表示できる形）
 */
feMypageRoutes.post("/getReview", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const attemptId = body.attemptId;
  /*
    今の AppSync は、引数の型（attemptId: String!）を Lambda の手前で確かめていました。
    この API には手前の確かめがないので、ここで「空でない文字列か」を確かめ、違えば 400 にします
    （数値やオブジェクトを、そのまま SQL の値として渡さないため）。空の文字列は、今は「見つかりません」でしたが、
    受験 ID として意味がないので、入力の誤り（400）として先に断ります。
  */
  if (typeof attemptId !== "string" || attemptId === "") {
    throw new ApiError(400, "受験IDが正しくありません");
  }

  // 1. 本人の受験だけを読む。他人のものでも、ないものでも、同じ答えにする
  const attempt = await getOwnAttempt(c.env.DB, attemptId, userId);
  if (!attempt) throw new ApiError(404, NOT_FOUND_MESSAGE);

  // 2. セット（同梱のファイル）と、1問ごとの記録（D1）を読む
  const set = getExamSet(attempt.setId);
  const records = await listAnswerRecords(c.env.DB, attempt.id, userId);
  const questionIds = orderOfQuestions(set, records);
  const title = set?.title ?? attempt.setId;

  /*
    3. 本人の受験だと分かったので、ここで初めて正解・解説を読む。
       プールから外した問題（廃棄など）は飛ばす（allowMissing）。正解は、本文が見つかった問題の分だけ読む。
       採点をやり直すのは、提出直後の結果画面と同じ形（分野別の正答率など）を、保存していない項目まで作り直すため。
  */
  const bodies = getBodies(questionIds, true);
  const keys = getKeys(bodies.map((b) => b.id));
  const answers = bodies.map((b) => records.get(b.id)?.chosen ?? null);
  const result = gradeSet(attempt.mode, bodies, keys, answers);

  const review: ReviewResponse = {
    level: "full",
    attemptId: attempt.id,
    setId: attempt.setId,
    title,
    late: toBool(attempt.late) ?? false,
    result,
    bodies,
    keys,
    durationSec: attempt.durationSec,
    submittedAt: attempt.submittedAt,
  };
  return c.json(review);
});

/**
 * 本人の受験の記録を1件読む。
 * WHERE に「id が一致」と「userId が本人」の両方を書くので、他人の受験は「ない」ときと同じく undefined になります。
 *
 * @param db D1 のデータベース
 * @param attemptId 受験 ID（画面から届いた値。? で渡すので、SQL として読まれることはない）
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @returns 本人の受験。なければ undefined
 */
async function getOwnAttempt(db: D1Database, attemptId: string, userId: string): Promise<AttemptForReview | undefined> {
  const row = await db
    .prepare("SELECT id, setId, mode, durationSec, late, submittedAt FROM Attempt WHERE id = ? AND userId = ?")
    .bind(attemptId, userId)
    .first<AttemptForReview>();
  return row ?? undefined;
}

/**
 * その受験の、1問ごとの記録を読む（索引 answerHistoriesByAttemptId で attemptId から探す）。
 * 受験は本人のものと確かめ済みですが、万一ほかの人の記録が混ざっても使わないように、userId でも絞ります。
 * （今の Lambda は DynamoDB の Query を「続きがなくなるまで」くり返していましたが、SQL は1回で全部読めます）
 *
 * @param db D1 のデータベース
 * @param attemptId 受験 ID（本人のものと確かめ済み）
 * @param userId 本人の ID
 * @returns 問題 ID → 選んだ答えと正誤
 */
async function listAnswerRecords(db: D1Database, attemptId: string, userId: string): Promise<Map<string, AnswerRecord>> {
  const { results } = await db
    .prepare("SELECT questionId, chosen, correct FROM AnswerHistory WHERE attemptId = ? AND userId = ?")
    .bind(attemptId, userId)
    .all<{ questionId: string; chosen: string | null; correct: number }>();
  const records = new Map<string, AnswerRecord>();
  for (const r of results) {
    records.set(r.questionId, { chosen: toChoice(r.chosen), correct: toBool(r.correct) === true });
  }
  return records;
}

/**
 * 保存されている「選んだ答え」を、選択肢の記号（ア〜コ）か null に直す。
 * 記号以外の値が入っていたら（データの誤りなど）、未解答として扱います。
 */
function toChoice(value: unknown): Choice | null {
  return (CHOICES as readonly unknown[]).includes(value) ? (value as Choice) : null;
}

/**
 * 問題を並べる順番を決める。
 * ふつうはセットの出題順（questionIds）。セットがなくなっていたら、記録にある問題を ID の順に並べます
 * （記録には出題順が残っていないため。並びを毎回同じにするために ID で並べ替える）。
 *
 * @param set 受験したセット（なくなっていれば undefined）
 * @param records その受験の1問ごとの記録
 * @returns 問題 ID の一覧（この順に表示する）
 */
function orderOfQuestions(set: ExamSetItem | undefined, records: Map<string, AnswerRecord>): string[] {
  if (set) return set.questionIds;
  return [...records.keys()].sort((a, b) => a.localeCompare(b));
}

/**
 * セットの解答を採点する（今の Lambda の部品 _lib/grading.ts の gradeSet を移したもの。
 * amplify は移行のあとに消すので、import せずにここに置きます）。
 * 採点そのものの計算（得点・合格ライン・分野別）は apps/fe/shared/grading.ts の grade にあり、単体テスト済みです。
 *
 * @param mode 採点の仕方（模擬試験は1000点換算、練習は正解数）
 * @param bodies 問題本文（出題順）
 * @param keys 正解・解説（bodies と同じ順）
 * @param answers 解答（出題順）
 * @returns 採点結果
 */
function gradeSet(mode: ExamMode, bodies: QuestionBody[], keys: QuestionKey[], answers: (Choice | null)[]): GradeResult {
  const items = bodies.map((b, i) => {
    // 本文と正解の順番がずれていたら、まちがった正解で採点してしまうので、ここで止める
    if (keys[i].id !== b.id) throw new Error(`問${i + 1} の本文と正解が対応していません`);
    return { questionId: b.id, category: b.category, subCategory: b.subCategory, answer: keys[i].answer };
  });
  return grade(items, answers, mode);
}

// ---------------------------------------------------------------
// getMyStats（マイページの成績）
// ---------------------------------------------------------------

/**
 * マイページの成績を返す。
 *   attempts      … 受験の履歴（新しい順）
 *   mockTrend     … 模擬試験の得点の推移（古い順）
 *   bySubCategory … 細かい分野別の正答率（苦手な順）
 *   byDifficulty  … 難易度別の正答率（苦手な順）
 *   wrong         … 間違えた問題の一覧
 *   answeredCount … これまでに解いた問題の数（のべ）
 *   single        … 1問ずつの記録（1問ずつモードの解答だけの集計。apps/fe/shared/single-stats.ts）
 *
 * 受け取るもの：なし（だれの成績かは、ログインの印で決める）
 * 返すもの：MyStats
 * 集計の計算は、今の Lambda と同じ apps/fe/shared の関数に任せます。ここは「本人の記録を D1 から読む」だけです。
 */
feMypageRoutes.post("/getMyStats", async (c) => {
  const userId = userIdOf(c);
  // 受験の履歴と解答の記録を、同時に読む（Promise.all ＝ 全部が終わるのを待つ。順に待つより速い）
  const [attempts, history] = await Promise.all([listAttemptRows(c.env.DB, userId), listHistory(c.env.DB, userId)]);
  const metas = questionMetasWithTheme();
  const { bySubCategory, byDifficulty } = tallyAnswers(history, metas);

  const stats: MyStats = {
    attempts,
    mockTrend: mockTrendOf(attempts),
    bySubCategory,
    byDifficulty,
    wrong: wrongQuestions(history, metas),
    answeredCount: history.length,
    // 同じ解答の記録（本人の分だけ）から、mode が "single" の行だけを数える。新しく DB を読む必要はない
    single: summarizeSingleStats(history, metas),
  };
  return c.json(stats);
});

/**
 * 本人の受験をすべて、新しい順に読み、画面に出す形（AttemptRow）にする。
 * セット名（title）は同梱のファイルから引きます。セットが見つからない（なくなった）ときは setId を代わりに出します。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @returns 受験の一覧（新しい順）
 */
async function listAttemptRows(db: D1Database, userId: string): Promise<AttemptRow[]> {
  const items = await listOwnAttempts(db, userId);
  return items.map((a) => ({
    attemptId: a.id,
    setId: a.setId,
    title: getExamSet(a.setId)?.title ?? a.setId,
    mode: a.mode,
    correctCount: a.correctCount,
    total: a.total,
    score: typeof a.score === "number" ? a.score : null,
    durationSec: a.durationSec,
    submittedAt: a.submittedAt,
  }));
}

/**
 * 模擬試験の得点の推移を作る（グラフ用に、古い順）。練習（practice）は得点がないので入れません。
 *
 * @param attempts 受験の一覧（新しい順）
 * @returns 模擬試験の受験の、得点とセット名（古い順）
 */
function mockTrendOf(attempts: readonly AttemptRow[]): MyStats["mockTrend"] {
  return attempts
    .filter((a): a is AttemptRow & { score: number } => a.mode === "mock" && a.score !== null)
    .map((a) => ({ attemptId: a.attemptId, submittedAt: a.submittedAt, score: a.score, title: a.title }))
    .reverse(); // 新しい順で読んだので、逆にして古い順にする
}

/**
 * すべての問題の「分類とテーマ」を返す（苦手分野の集計と、間違えた問題の一覧に使う）。
 * 今の Lambda は Question の表を端から読んでいましたが、ここでは同梱のファイルから引きます。
 * 本文（getBodies）には正解・解説が入っていないので、ここで読んでも正解が漏れることはありません。
 *
 * @returns 問題の id・分野・細かい分野・難易度・テーマ（id の順）
 */
function questionMetasWithTheme(): (QuestionMeta & { theme: string })[] {
  const metas = listQuestionMetas();
  const bodies = getBodies(metas.map((m) => m.id));
  return metas.map((m, i) => ({ ...m, theme: bodies[i].theme }));
}

// ---------------------------------------------------------------
// listMyAttempts・getMyStreak（画面が今モデルを直接読んでいるものの置きかえ）
// ---------------------------------------------------------------

/** listMyAttempts の1件（apps/fe/src/lib/api.ts の MyAttempt と同じ形） */
type MyAttempt = Pick<AttemptRow, "setId" | "correctCount" | "total" | "score" | "submittedAt">;

/**
 * 本人の受験の一覧を返す（セットの一覧で「何回目・前回の得点」を出すのに使う）。
 * 今は画面が Attempt のモデルを直接 list していました（認可ルール「本人だけ」で絞られていた）。
 * この API では、同じ絞り込みを WHERE userId = ?（listOwnAttempts）で行います。
 *
 * 受け取るもの：なし
 * 返すもの：[{ setId, correctCount, total, score, submittedAt }]（新しい順。score は練習なら null）
 */
feMypageRoutes.post("/listMyAttempts", async (c) => {
  const userId = userIdOf(c);
  const items = await listOwnAttempts(c.env.DB, userId);
  const list: MyAttempt[] = items.map((a) => ({
    setId: a.setId,
    correctCount: a.correctCount,
    total: a.total,
    score: typeof a.score === "number" ? a.score : null,
    submittedAt: a.submittedAt,
  }));
  return c.json(list);
});

/**
 * 本人の連続学習日数を返す。
 * 今は画面が UserStats のモデルを、自分の sub を id にして直接 get していました。
 * この API では id を画面から受け取らず、ログインの印の ID で読みます（他人の UserStats を指定できないように）。
 * 誤り報告の制限の値など、UserStats のほかの項目は返しません（readStreak が要る3つだけを読む）。
 *
 * 受け取るもの：なし
 * 返すもの：{ currentStreak, longestStreak, lastStudyDate }。まだ1問も解いていなければ null
 */
feMypageRoutes.post("/getMyStreak", async (c) => {
  const userId = userIdOf(c);
  const streak: StreakState | null = await readStreak(c.env.DB, userId);
  return c.json(streak);
});
