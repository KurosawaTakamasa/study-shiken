/*
  基本情報のマイページ・結果の見直し（getReview・getMyStats・listMyAttempts・getMyStreak）の結合テスト（CF-4）。
  今の apps/fe/tests/integration/mypage.test.ts・streak.test.ts（AWS の sandbox に対して流していたもの）のうち、
  この4つの操作の確かめを、D1 に対して流します。

  受験の記録は、ほかの組の操作（startSession・submitAttempt）に頼らず、表 Attempt・AnswerHistory・UserStats に
  api.db で直接行を入れて作ります（提出の操作そのものは、その操作のテストで確かめる）。
  正誤は、テストの側で同梱の正解（getKeys）と比べて決めます（正解を知っているのはテストの側だけ）。

  確かめること：
    1. getReview … 本人の受験は正解・解説つき（full）。他人の受験とない受験は同じ 404。ゲストは 401。
                   保存した解答で採点し直す・遅れて届いた印（late）・セットがなくなった受験・他人の記録が混ざっても使わない
    2. getMyStats … 履歴（新しい順）・得点の推移（模擬試験だけ・古い順）・分野別と難易度別（苦手な順）・間違えた問題・
                    のべの数・1問ずつの記録。本人の分だけ。正解・解説は混ざらない。ゲストは 401
    3. listMyAttempts … 本人の受験だけを新しい順に。5つの項目だけ
    4. getMyStreak … 本人の値だけ。まだ解いていなければ null。誤り報告の制限の値は返さない
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { MyStats, ReviewResponse } from "../../fe/shared/types/mypage";
import { getExamSet, getKeys } from "../src/lib/fe-content";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

const FIRST_SET = "mock-01"; //       模擬試験 第1回（20問）
const SECOND_SET = "mock-02"; //      模擬試験 第2回（20問）
const PRACTICE_SET = "practice-01"; // 練習（5問。得点なし）

/** 正解・解説（QuestionKey）にだけある項目の名前。これが JSON に含まれていたら、正解・解説が漏れている */
const KEY_FIELDS = /"answer"|"aim"|"choiceNotes"|"expl"|"traceTable"/;

/** セットの問題 ID の一覧（同梱のセットから） */
function questionIdsOf(setId: string): string[] {
  const set = getExamSet(setId);
  if (!set) throw new Error(`セット ${setId} がありません`);
  return set.questionIds;
}

/** 正解の記号（テストの答え合わせ用） */
function answerOf(questionId: string): string {
  return getKeys([questionId])[0].answer;
}

/** わざとまちがえる答え（正解がアならイ、それ以外ならア） */
function wrongAnswerOf(questionId: string): string {
  return answerOf(questionId) === "ア" ? "イ" : "ア";
}

let seq = 0;

/**
 * 表に、提出済みの受験（Attempt）と、その1問ごとの記録（AnswerHistory）を直接入れる。
 * 得点は、模擬試験なら「正解数 × 50」（20問で1000点。この操作は保存された得点をそのまま返すだけなので、仮の値でよい）。
 *
 * @param userId だれの受験か
 * @param setId セットの ID（同梱にないセットの ID も入れられる）
 * @param answers 出題順の答え（未解答は null）
 * @param submittedAt 提出した時刻（並び順を確かめるため、テストの側で決める）
 * @param opts.questionIds 問題の ID（省略ならセットの出題順）。opts.late は遅れて届いた印
 * @returns 受験 ID と得点
 */
async function insertAttempt(
  userId: string,
  setId: string,
  answers: (string | null)[],
  submittedAt: string,
  opts: { questionIds?: string[]; late?: 0 | 1 | null; mode?: "mock" | "practice" } = {},
): Promise<{ attemptId: string; score: number | null; correctCount: number }> {
  const ids = opts.questionIds ?? questionIdsOf(setId);
  const mode = opts.mode ?? getExamSet(setId)?.mode ?? "mock";
  const correct = ids.map((id, i) => answers[i] === answerOf(id));
  const correctCount = correct.filter(Boolean).length;
  const score = mode === "mock" ? correctCount * 50 : null;
  const attemptId = `att-${++seq}`;
  await api.db
    .prepare(
      `INSERT INTO Attempt (id, userId, setId, mode, correctCount, total, score, durationSec, byCategory, late, submittedAt, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 600, '[]', ?, ?, ?, ?)`,
    )
    .bind(attemptId, userId, setId, mode, correctCount, ids.length, score, opts.late ?? null, submittedAt, submittedAt, submittedAt)
    .run();
  await api.db.batch(
    ids.map((qid, i) =>
      api.db
        .prepare(
          `INSERT INTO AnswerHistory (id, userId, questionId, attemptId, mode, chosen, correct, answeredAt, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(`${attemptId}-${i}`, userId, qid, attemptId, mode, answers[i], correct[i] ? 1 : 0, submittedAt, submittedAt, submittedAt),
    ),
  );
  return { attemptId, score, correctCount };
}

/** 1問ずつモードで1問解いた記録を、表に直接入れる */
async function insertSingle(userId: string, questionId: string, chosen: string, answeredAt: string): Promise<boolean> {
  const correct = chosen === answerOf(questionId);
  await api.db
    .prepare(
      `INSERT INTO AnswerHistory (id, userId, questionId, attemptId, mode, chosen, correct, answeredAt, createdAt, updatedAt)
       VALUES (?, ?, ?, NULL, 'single', ?, ?, ?, ?, ?)`,
    )
    .bind(`single-${++seq}`, userId, questionId, chosen, correct ? 1 : 0, answeredAt, answeredAt, answeredAt)
    .run();
  return correct;
}

// ---------------------------------------------------------------
// getReview（過去の受験の見直し）
// ---------------------------------------------------------------

describe("getReview：だれが見られるか", () => {
  let attemptId: string;
  beforeAll(async () => {
    ({ attemptId } = await insertAttempt("rev-owner", FIRST_SET, Array(20).fill("ア"), "2026-11-01T00:00:00.000Z"));
  });

  it("ゲストは 401", async () => {
    const r = await api.call("getReview", { attemptId });
    expect(r.status).toBe(401);
  });

  it("受験 ID がない・文字列でないときは 400", async () => {
    expect((await api.call("getReview", {}, "rev-owner")).status).toBe(400);
    expect((await api.call("getReview", { attemptId: 123 }, "rev-owner")).status).toBe(400);
  });

  it("他人の受験 ID は「見つかりません」（404）で、得点や正解などの中身は返らない", async () => {
    const r = await api.call<Record<string, unknown>>("getReview", { attemptId }, "rev-other");
    expect(r.status).toBe(404);
    expect(r.json).toEqual({ error: "受験の記録が見つかりません" });
  });

  it("存在しない受験 ID も、他人の受験と同じ答え（区別できない）", async () => {
    const r = await api.call("getReview", { attemptId: "no-such-attempt-0000" }, "rev-other");
    expect(r.status).toBe(404);
    expect(r.json).toEqual({ error: "受験の記録が見つかりません" });
  });

  it("SQL の文に見える受験 ID を渡しても、ほかの受験は読めない（値は ? で渡している）", async () => {
    const r = await api.call("getReview", { attemptId: "' OR '1'='1" }, "rev-other");
    expect(r.status).toBe(404);
    expect(r.json).toEqual({ error: "受験の記録が見つかりません" });
  });

  it("本人なら読める（上の 404 が、本当に「他人だから」だと確かめる）", async () => {
    const r = await api.call<ReviewResponse>("getReview", { attemptId }, "rev-owner");
    expect(r.status).toBe(200);
    expect(r.json.attemptId).toBe(attemptId);
  });

  it("本文に userId を入れて他人を名乗っても、他人の受験は読めない", async () => {
    const r = await api.call("getReview", { attemptId, userId: "rev-owner" }, "rev-other");
    expect(r.status).toBe(404);
  });
});

describe("getReview と getMyStats：ログインした利用者", () => {
  const ME = "member";
  let first: Awaited<ReturnType<typeof insertAttempt>>; //    全部「ア」
  let second: Awaited<ReturnType<typeof insertAttempt>>; //   全部まちがえる
  let practice: Awaited<ReturnType<typeof insertAttempt>>; // 練習（得点なし）

  beforeAll(async () => {
    first = await insertAttempt(ME, FIRST_SET, Array(20).fill("ア"), "2026-11-02T00:00:00.000Z");
    second = await insertAttempt(ME, SECOND_SET, questionIdsOf(SECOND_SET).map(wrongAnswerOf), "2026-11-03T00:00:00.000Z");
    practice = await insertAttempt(ME, PRACTICE_SET, Array(5).fill("ア"), "2026-11-04T00:00:00.000Z");
  });

  it("直近でない前の受験も full（正解・解説あり）で、保存した解答で採点し直す", async () => {
    const r = await api.call<ReviewResponse>("getReview", { attemptId: first.attemptId }, ME);
    expect(r.status).toBe(200);
    expect(r.json.level).toBe("full");
    expect(r.json.attemptId).toBe(first.attemptId);
    expect(r.json.setId).toBe(FIRST_SET);
    expect(r.json.title).toBe(getExamSet(FIRST_SET)?.title);
    expect(r.json.late).toBe(false);
    expect(r.json.durationSec).toBe(600);
    expect(r.json.submittedAt).toBe("2026-11-02T00:00:00.000Z");
    // 問題はセットの出題順
    expect(r.json.bodies.map((b) => b.id)).toEqual(questionIdsOf(FIRST_SET));
    expect(r.json.keys.map((k) => k.id)).toEqual(questionIdsOf(FIRST_SET));
    // 正解・解説が本当に入っている（結果画面でそのまま表示できる）
    expect(r.json.keys[0].aim).toBeTruthy();
    expect(r.json.result.questions).toHaveLength(20);
    // 採点し直した正解数は、提出したときの正解数と同じ
    expect(r.json.result.correctCount).toBe(first.correctCount);
    expect(r.json.result.mode).toBe("mock");
  });

  it("全部まちがえた受験は正解数 0", async () => {
    const r = await api.call<ReviewResponse>("getReview", { attemptId: second.attemptId }, ME);
    expect(r.json.result.correctCount).toBe(0);
  });

  it("練習の受験は得点なし（score が null）", async () => {
    const r = await api.call<ReviewResponse>("getReview", { attemptId: practice.attemptId }, ME);
    expect(r.json.result.mode).toBe("practice");
    expect(r.json.result.score).toBeNull();
    expect(r.json.bodies).toHaveLength(5);
  });

  it("getMyStats：履歴は新しい順、得点の推移・分野別・難易度別・間違えた問題が入る。正解・解説は含まれない", async () => {
    const r = await api.call<MyStats>("getMyStats", {}, ME);
    expect(r.status).toBe(200);
    const s = r.json;
    // 有料プランをやめたので、有料会員かどうか（premium）はもう返さない
    expect(s).not.toHaveProperty("premium");

    // 履歴：3回が新しい順。セット名が付く
    expect(s.attempts.map((a) => a.attemptId)).toEqual([practice.attemptId, second.attemptId, first.attemptId]);
    expect(s.attempts[0]).toMatchObject({ setId: PRACTICE_SET, mode: "practice", score: null, total: 5 });
    expect(s.attempts[0].title).toBe(getExamSet(PRACTICE_SET)?.title);
    expect(s.attempts[1].score).toBe(second.score);

    // 得点の推移：模擬試験だけ・古い順。得点は提出したときの得点と同じ
    expect(s.mockTrend.map((t) => t.attemptId)).toEqual([first.attemptId, second.attemptId]);
    expect(s.mockTrend[0].score).toBe(first.score);
    expect(s.mockTrend[1].score).toBe(second.score);
    expect(s.mockTrend[0].title).toBe(getExamSet(FIRST_SET)?.title);

    // 分野別・難易度別の正答率：入っていて、苦手な順（正答率の低い順）
    expect(s.bySubCategory.length).toBeGreaterThan(0);
    expect(s.byDifficulty.length).toBeGreaterThan(0);
    for (const list of [s.bySubCategory, s.byDifficulty]) {
      const rates = list.map((x) => x.rate);
      expect(rates).toEqual([...rates].sort((a, b) => a - b));
    }

    // 間違えた問題：2回目で全部まちがえたので、その20問が入る（克服していないもの）。テーマも付く
    const wrongIds = new Set(s.wrong.map((w) => w.questionId));
    for (const id of questionIdsOf(SECOND_SET)) expect(wrongIds.has(id)).toBe(true);
    const w = s.wrong.find((x) => x.questionId === questionIdsOf(SECOND_SET)[0]);
    expect(w?.overcome).toBe(false);
    expect(w?.theme).toBeTruthy();

    // 解いた問題の数（のべ）：20＋20＋5 問
    expect(s.answeredCount).toBe(45);

    // 1問ずつの記録：受験の記録は数えない
    expect(s.single.answered).toBe(0);
    expect(s.single.poolTotal).toBeGreaterThan(0);

    // 正解・解説（QuestionKey）の中身が混ざっていない
    expect(JSON.stringify(s)).not.toMatch(KEY_FIELDS);
  });

  it("克服済み（overcome = 1）にした記録は、間違えた問題の一覧で克服済みになる", async () => {
    const qid = questionIdsOf(SECOND_SET)[0];
    await api.db
      .prepare("UPDATE AnswerHistory SET overcome = 1 WHERE userId = ? AND questionId = ? AND correct = 0")
      .bind(ME, qid)
      .run();
    const s = (await api.call<MyStats>("getMyStats", {}, ME)).json;
    expect(s.wrong.find((x) => x.questionId === qid)?.overcome).toBe(true);
    // 並び順：克服していない問題が先、克服済みはあと
    expect(s.wrong[s.wrong.length - 1].overcome).toBe(true);
  });

  it("他人の getMyStats には、この人の記録は入らない", async () => {
    const r = await api.call<MyStats>("getMyStats", { userId: ME }, "stats-other");
    expect(r.status).toBe(200);
    expect(r.json.attempts).toEqual([]);
    expect(r.json.answeredCount).toBe(0);
    expect(r.json.wrong).toEqual([]);
    expect(r.json.mockTrend).toEqual([]);
  });
});

describe("getReview：保存された記録の細かい場合", () => {
  const ME = "rev-detail";

  it("遅れて届いた印（late = 1）は true で返る", async () => {
    const { attemptId } = await insertAttempt(ME, FIRST_SET, Array(20).fill(null), "2026-11-05T00:00:00.000Z", { late: 1 });
    const r = await api.call<ReviewResponse>("getReview", { attemptId }, ME);
    expect(r.json.late).toBe(true);
    // 未解答は正解にならない
    expect(r.json.result.correctCount).toBe(0);
  });

  it("記号以外の答えが保存されていても、未解答として扱う", async () => {
    const ids = questionIdsOf(PRACTICE_SET);
    const { attemptId } = await insertAttempt(ME, PRACTICE_SET, ids.map(answerOf), "2026-11-06T00:00:00.000Z");
    await api.db.prepare("UPDATE AnswerHistory SET chosen = 'X' WHERE attemptId = ? AND questionId = ?").bind(attemptId, ids[0]).run();
    const r = await api.call<ReviewResponse>("getReview", { attemptId }, ME);
    expect(r.json.result.correctCount).toBe(4);
    expect(r.json.result.questions[0].chosen).toBeNull();
  });

  it("同じ受験 ID の記録に、ほかの人の記録が混ざっていても使わない", async () => {
    const ids = questionIdsOf(PRACTICE_SET);
    const { attemptId } = await insertAttempt(ME, PRACTICE_SET, Array(5).fill(null), "2026-11-07T00:00:00.000Z");
    // ほかの人の、正解の記録を、同じ受験 ID で入れる（データの誤りや、なりすましのつもりで）
    await api.db
      .prepare(
        `INSERT INTO AnswerHistory (id, userId, questionId, attemptId, mode, chosen, correct, answeredAt, createdAt, updatedAt)
         VALUES ('mixed-1', 'intruder', ?, ?, 'practice', ?, 1, 'x', 'x', 'x')`,
      )
      .bind(ids[0], attemptId, answerOf(ids[0]))
      .run();
    const r = await api.call<ReviewResponse>("getReview", { attemptId }, ME);
    expect(r.json.result.correctCount).toBe(0);
  });

  it("セットがなくなった受験は、記録にある問題を ID の順に並べ、セット名の代わりに setId を出す", async () => {
    const ids = [...questionIdsOf(PRACTICE_SET)].reverse();
    const { attemptId } = await insertAttempt(ME, "gone-set", ids.map(answerOf), "2026-11-08T00:00:00.000Z", {
      questionIds: ids,
      mode: "practice",
    });
    const r = await api.call<ReviewResponse>("getReview", { attemptId }, ME);
    expect(r.status).toBe(200);
    expect(r.json.title).toBe("gone-set");
    expect(r.json.bodies.map((b) => b.id)).toEqual([...ids].sort((a, b) => a.localeCompare(b)));
    expect(r.json.result.correctCount).toBe(5);
    // getMyStats の履歴でも、セット名の代わりに setId
    const s = (await api.call<MyStats>("getMyStats", {}, ME)).json;
    expect(s.attempts.find((a) => a.attemptId === attemptId)?.title).toBe("gone-set");
  });
});

// ---------------------------------------------------------------
// getMyStats の「1問ずつの記録」（single）
// ---------------------------------------------------------------

describe("getMyStats：1問ずつの記録（single）", () => {
  const ME = "single-member";
  const Q = () => questionIdsOf(PRACTICE_SET)[1];

  it("ゲストは 401", async () => {
    expect((await api.call("getMyStats", {})).status).toBe(401);
  });

  it("1問ずつで間違えると一覧に入り、あとで正解すると一覧から消える。受験の記録は数えない", async () => {
    const before = (await api.call<MyStats>("getMyStats", {}, ME)).json.single;
    expect(before.poolTotal).toBeGreaterThan(0);
    expect(before.answered).toBe(0);

    // 1問ずつで、わざと間違える → のべ +1、正解の数は同じ、一覧のいちばん上
    expect(await insertSingle(ME, Q(), wrongAnswerOf(Q()), "2026-11-10T00:00:00.000Z")).toBe(false);
    const wrongOnce = (await api.call<MyStats>("getMyStats", {}, ME)).json.single;
    expect(wrongOnce.answered).toBe(1);
    expect(wrongOnce.correct).toBe(0);
    expect(wrongOnce.wrong[0].questionId).toBe(Q());
    expect(wrongOnce.wrong[0]).toHaveProperty("theme");
    expect(wrongOnce.solvedCount).toBeLessThanOrEqual(wrongOnce.poolTotal);

    // 練習（受験）で解いても、1問ずつの記録の数は変わらない
    await insertAttempt(ME, PRACTICE_SET, Array(5).fill(null), "2026-11-10T01:00:00.000Z");
    expect((await api.call<MyStats>("getMyStats", {}, ME)).json.single.answered).toBe(1);

    // 正解する → のべ +1・正解 +1、一覧から消える
    expect(await insertSingle(ME, Q(), answerOf(Q()), "2026-11-10T02:00:00.000Z")).toBe(true);
    const fixed = (await api.call<MyStats>("getMyStats", {}, ME)).json.single;
    expect(fixed.answered).toBe(2);
    expect(fixed.correct).toBe(1);
    expect(fixed.wrong.map((w) => w.questionId)).not.toContain(Q());
    expect(fixed.rate).toBe(Math.round((fixed.correct / fixed.answered) * 100));
    expect(JSON.stringify(fixed)).not.toMatch(KEY_FIELDS);
  });

  it("本人の分だけ：ほかの人が1問ずつで解いても、自分の記録の数は変わらない", async () => {
    const before = (await api.call<MyStats>("getMyStats", {}, "single-other")).json.single;
    await insertSingle(ME, Q(), wrongAnswerOf(Q()), "2026-11-11T00:00:00.000Z");
    const after = (await api.call<MyStats>("getMyStats", {}, "single-other")).json.single;
    expect(after.answered).toBe(before.answered);
    expect(after.wrong).toEqual(before.wrong);
  });
});

// ---------------------------------------------------------------
// listMyAttempts（本人の受験の一覧）
// ---------------------------------------------------------------

describe("listMyAttempts", () => {
  const ME = "list-member";

  it("ゲストは 401", async () => {
    expect((await api.call("listMyAttempts", {})).status).toBe(401);
  });

  it("まだ受験していなければ空の一覧", async () => {
    const r = await api.call("listMyAttempts", {}, ME);
    expect(r).toEqual({ status: 200, json: [] });
  });

  it("本人の受験だけを、新しい順に、5つの項目だけで返す（練習の得点は null）", async () => {
    const a = await insertAttempt(ME, FIRST_SET, Array(20).fill("ア"), "2026-11-12T00:00:00.000Z");
    await insertAttempt(ME, PRACTICE_SET, Array(5).fill("ア"), "2026-11-13T00:00:00.000Z");
    await insertAttempt("list-other", SECOND_SET, Array(20).fill("ア"), "2026-11-14T00:00:00.000Z");

    const r = await api.call<Record<string, unknown>[]>("listMyAttempts", { userId: "list-other" }, ME);
    expect(r.status).toBe(200);
    expect(r.json).toHaveLength(2);
    expect(r.json[0]).toEqual({
      setId: PRACTICE_SET,
      correctCount: expect.any(Number),
      total: 5,
      score: null,
      submittedAt: "2026-11-13T00:00:00.000Z",
    });
    expect(r.json[1]).toEqual({
      setId: FIRST_SET,
      correctCount: a.correctCount,
      total: 20,
      score: a.score,
      submittedAt: "2026-11-12T00:00:00.000Z",
    });
  });
});

// ---------------------------------------------------------------
// getMyStreak（本人の連続学習日数）
// ---------------------------------------------------------------

describe("getMyStreak", () => {
  /** UserStats に直接行を入れる（「昨日まで5日続けた」などの状態を、1日待たずに作るため） */
  async function putStats(userId: string, values: { currentStreak?: number; longestStreak?: number; lastStudyDate?: string; reportDay?: string; reportCount?: number }) {
    await api.db
      .prepare(
        `INSERT INTO UserStats (id, userId, currentStreak, longestStreak, lastStudyDate, reportDay, reportCount, createdAt, updatedAt)
         VALUES (?1, ?1, ?2, ?3, ?4, ?5, ?6, 'x', 'x')`,
      )
      .bind(
        userId,
        values.currentStreak ?? null,
        values.longestStreak ?? null,
        values.lastStudyDate ?? null,
        values.reportDay ?? null,
        values.reportCount ?? null,
      )
      .run();
  }

  it("ゲストは 401", async () => {
    expect((await api.call("getMyStreak", {})).status).toBe(401);
  });

  it("まだ解いていなければ null", async () => {
    expect(await api.call("getMyStreak", {}, "streak-new")).toEqual({ status: 200, json: null });
  });

  it("誤り報告だけした人（UserStats はあるが、まだ解いていない）も null", async () => {
    await putStats("streak-reporter", { reportDay: "2026-12-01", reportCount: 3 });
    expect(await api.call("getMyStreak", {}, "streak-reporter")).toEqual({ status: 200, json: null });
  });

  it("本人の値を返す。誤り報告の制限の値は返さない", async () => {
    await putStats("streak-member", {
      currentStreak: 5,
      longestStreak: 8,
      lastStudyDate: "2026-12-01",
      reportDay: "2026-12-01",
      reportCount: 2,
    });
    const r = await api.call("getMyStreak", {}, "streak-member");
    expect(r).toEqual({ status: 200, json: { currentStreak: 5, longestStreak: 8, lastStudyDate: "2026-12-01" } });
  });

  it("ほかの人は、本文に id・userId を入れても、その人の値を読めない", async () => {
    const r = await api.call("getMyStreak", { id: "streak-member", userId: "streak-member" }, "streak-other");
    expect(r).toEqual({ status: 200, json: null });
  });
});
