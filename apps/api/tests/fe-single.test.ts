/*
  基本情報の「1問ずつ」「解き直し」「今日のおすすめ問題」の操作（routes/fe-single.ts）の結合テスト（CF-4）。
  今の tests/integration（AWS の sandbox に対して流していたもの）のうち、次の確かめを D1 に対して流します。
    - authz.test.ts の「1問ずつモード・解き直し（M3）」
    - daily-question.test.ts（今日のおすすめ問題）
    - streak.test.ts のうち、submitSingle が連続学習日数を更新するところ
    - mypage.test.ts のうち、1問ずつの記録が本人の分だけになるところ
  さらに、今の AppSync の認可ルールが受け持っていたこと（ゲストは呼べない）と、
  「本文の userId を使わない」「他人の記録を変えない」「採点しない操作に正解・解説が混ざらない」を確かめます。

  問題・正解は、API に同梱したファイル（src/content/fe-pool.json）から、テストの側でも lib/fe-content.ts で読んで比べます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { DAILY_MIN_HISTORY, DAILY_NOT_ACCEPTED_MESSAGE, dailyPool, dailyPoolSetIds, pickPoolQuestion } from "../../fe/shared/daily-question";
import { addDays, jstDate } from "../../fe/shared/date";
import { CHOICES } from "../../fe/shared/types/question";
import { getBodies, getExamSet, getKeys, listQuestionMetas } from "../src/lib/fe-content";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 正解・解説（QuestionKey にだけある項目）。採点の前の結果に、これが1つも入っていないことを確かめる */
const KEY_FIELDS = /"answer"|"aim"|"expl"|"choiceNotes"|"traceTable"/;

const METAS = listQuestionMetas();

/** 条件に合う問題の数（同梱の問題から数える） */
function countMetas(pred: (m: (typeof METAS)[number]) => boolean): number {
  return METAS.filter(pred).length;
}

/** 問題の正解の記号 */
function answerOf(id: string): string {
  return getKeys([id])[0].answer;
}

/** 問題の、まちがいの記号（正解でない、選択肢の範囲の記号） */
function wrongOf(id: string): string {
  return answerOf(id) === "ア" ? "イ" : "ア";
}

/** 今日の日付（日本） */
const today = () => jstDate(new Date());

/** 範囲（模擬試験 第1〜3回）の問題 */
const POOL = dailyPool(dailyPoolSetIds().map((id) => getExamSet(id)!));

/** 範囲の外（ゲストが解けない第4回）の問題 */
const OUTSIDE_POOL = getExamSet("mock-04")!.questionIds.find((id) => !POOL.includes(id))!;

/** 本人の AnswerHistory の行を、表から直接読む */
async function historyRows(userId: string) {
  const { results } = await api.db
    .prepare("SELECT id, userId, questionId, attemptId, mode, chosen, correct, overcome FROM AnswerHistory WHERE userId = ? ORDER BY answeredAt")
    .bind(userId)
    .all<Record<string, unknown>>();
  return results;
}

/** 「昨日解いた」記録を、表に直接書く（テストのために1日待てないため） */
async function putYesterdayHistory(userId: string, rows: { questionId: string; correct: boolean }[]) {
  // 日本の昨日の正午（UTC の 3 時）。どの時刻にテストを動かしても「昨日」になる
  const answeredAt = `${addDays(today(), -1)}T03:00:00.000Z`;
  const now = new Date().toISOString();
  await api.db.batch(
    rows.map((r, i) =>
      api.db
        .prepare(
          `INSERT INTO AnswerHistory (id, userId, questionId, attemptId, mode, chosen, correct, answeredAt, overcome, createdAt, updatedAt)
           VALUES (?, ?, ?, NULL, 'single', 'ア', ?, ?, 0, ?, ?)`,
        )
        .bind(`yesterday-${userId}-${i}`, userId, r.questionId, r.correct ? 1 : 0, answeredAt, now, now),
    ),
  );
}

/** 本人の UserStats を、表から直接読む */
async function readStats(userId: string) {
  return api.db
    .prepare("SELECT currentStreak, longestStreak, lastStudyDate, reportDay, reportCount FROM UserStats WHERE id = ?")
    .bind(userId)
    .first<Record<string, unknown>>();
}

/** 本人の UserStats を、指定した値にする（「昨日解いた」状態などを作るため） */
async function putStats(userId: string, v: { currentStreak?: number; longestStreak?: number; lastStudyDate?: string; reportDay?: string; reportCount?: number }) {
  const now = new Date().toISOString();
  await api.db
    .prepare(
      `INSERT OR REPLACE INTO UserStats (id, userId, currentStreak, longestStreak, lastStudyDate, reportDay, reportCount, createdAt, updatedAt)
       VALUES (?1, ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)`,
    )
    .bind(userId, v.currentStreak ?? null, v.longestStreak ?? null, v.lastStudyDate ?? null, v.reportDay ?? null, v.reportCount ?? null, now)
    .run();
}

type Graded = { questionId: string; correct: boolean; chosen: string; answer: string; key: { id: string; answer: string; aim?: string }; overcame: boolean };
type Questions = {
  total: number;
  counts: { unanswered: number; wrong: number; correct: number };
  questions: { body: Record<string, unknown>; progress: string }[];
  pool: { subCategory: Record<string, number>; difficulty: Record<string, number> };
};
type Retry = { total: number; questions: { id: string }[] };

// ---------------------------------------------------------------
// だれが呼べるか
// ---------------------------------------------------------------

describe("ゲスト", () => {
  it("getQuestions・getRetryQuestions・submitSingle は呼べない（401）。記録も作られない", async () => {
    expect((await api.call("getQuestions", {})).status).toBe(401);
    expect((await api.call("getRetryQuestions", {})).status).toBe(401);
    const r = await api.call("submitSingle", { questionId: "sec-0001", chosen: "ア", userId: "user-a" });
    expect(r.status).toBe(401);
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
    const n = await api.db.prepare("SELECT COUNT(*) AS n FROM AnswerHistory").first<{ n: number }>();
    expect(n?.n).toBe(0);
  });
});

// ---------------------------------------------------------------
// getQuestions
// ---------------------------------------------------------------

describe("getQuestions（1問ずつモードの問題）", () => {
  it("分野・難易度で絞り込める。最大10問。正解・解説は含まれない", async () => {
    const r = await api.call<Questions>("getQuestions", { category: "security", difficulty: 1 }, "q-user");
    expect(r.status).toBe(200);
    const expected = countMetas((m) => m.category === "security" && m.difficulty === 1);
    expect(expected).toBeGreaterThan(0);
    expect(r.json.total).toBe(expected);
    expect(r.json.counts).toEqual({ unanswered: expected, wrong: 0, correct: 0 });
    expect(r.json.questions.length).toBe(Math.min(expected, 10));
    for (const q of r.json.questions) {
      expect(q.body.category).toBe("security");
      expect(q.body.difficulty).toBe(1);
      expect(q.progress).toBe("unanswered");
    }
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
  });

  it("条件なしならプール全体。先頭の10問は ID の順（未解答どうしは ID の順）", async () => {
    const r = await api.call<Questions>("getQuestions", {}, "q-user");
    expect(r.json.total).toBe(METAS.length);
    expect(r.json.questions.map((q) => q.body.id)).toEqual(METAS.slice(0, 10).map((m) => m.id));
  });

  it("細かい分野・難易度の一覧で絞れ、分類ごとの数（pool）も返る", async () => {
    const r = await api.call<Questions>("getQuestions", { subCategories: ["array", "crypto"], difficulties: [1, 2] }, "q-user");
    expect(r.status).toBe(200);
    const expected = countMetas((m) => ["array", "crypto"].includes(m.subCategory) && [1, 2].includes(m.difficulty));
    expect(r.json.total).toBe(expected);
    for (const q of r.json.questions) {
      expect(["array", "crypto"]).toContain(q.body.subCategory);
      expect([1, 2]).toContain(q.body.difficulty);
    }
    expect(r.json.pool.subCategory.array).toBe(countMetas((m) => m.subCategory === "array"));
    expect(r.json.pool.difficulty["3"]).toBe(countMetas((m) => m.difficulty === 3));
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
  });

  it("知らない値・空の一覧・決まっていない分野・分野と細かい分野の食い違いは 400", async () => {
    for (const body of [
      { subCategories: ["array", "unknown"] },
      { difficulties: [1, 4] },
      { subCategories: [] },
      { category: "network" },
      { subCategories: "array" }, // 一覧でない
    ]) {
      const r = await api.call<{ error: string }>("getQuestions", body, "q-user");
      expect(r.status, JSON.stringify(body)).toBe(400);
      expect(r.json.error).toMatch(/条件/);
    }
    const mixed = await api.call<{ error: string }>("getQuestions", { category: "security", subCategory: "array" }, "q-user");
    expect(mixed.status).toBe(400);
    expect(mixed.json.error).toMatch(/組合せ/);
  });

  it("知らない出し方は 400", async () => {
    const r = await api.call<{ error: string }>("getQuestions", { order: "hard-first" }, "q-user");
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch(/出し方/);
  });

  it("解いた結果が順番に出る：未解答 → まちがえた → 正解した。未解答だけ・まちがえただけ・ランダムでも絞れる", async () => {
    const user = "order-user";
    const filter = { subCategories: ["crypto"] };
    const ids = METAS.filter((m) => m.subCategory === "crypto").map((m) => m.id);
    // 1問目を正解、2問目をまちがえる
    expect((await api.call<Graded>("submitSingle", { questionId: ids[0], chosen: answerOf(ids[0]) }, user)).json.correct).toBe(true);
    expect((await api.call<Graded>("submitSingle", { questionId: ids[1], chosen: wrongOf(ids[1]) }, user)).json.correct).toBe(false);

    const rec = await api.call<Questions>("getQuestions", filter, user);
    expect(rec.json.counts).toEqual({ unanswered: ids.length - 2, wrong: 1, correct: 1 });
    const progress = rec.json.questions.map((q) => q.progress);
    // 未解答が先頭に並ぶ（10問より多い未解答があれば、10問すべてが未解答）
    expect(progress[0]).toBe("unanswered");
    expect(rec.json.questions.map((q) => q.body.id)).not.toContain(ids[0]);

    const wrong = await api.call<Questions>("getQuestions", { ...filter, order: "wrong" }, user);
    expect(wrong.json.questions.map((q) => q.body.id)).toEqual([ids[1]]);
    expect(wrong.json.total).toBe(ids.length); // 数は条件に合う問題全体のまま

    const un = await api.call<Questions>("getQuestions", { ...filter, order: "unanswered" }, user);
    expect(un.json.questions.every((q) => q.progress === "unanswered")).toBe(true);

    const random = await api.call<Questions>("getQuestions", { ...filter, order: "random" }, user);
    expect(random.status).toBe(200);
    expect(random.json.questions.length).toBe(Math.min(ids.length, 10));
    expect(JSON.stringify(random.json)).not.toMatch(KEY_FIELDS);
  });

  it("未解答の問題の順番（2026-12-06）：shuffle は true・false・省略だけ。ランダムでも未解答が先頭のまま", async () => {
    const user = "shuffle-user";
    const filter = { subCategories: ["crypto"] };
    const ids = METAS.filter((m) => m.subCategory === "crypto").map((m) => m.id);
    expect((await api.call<Graded>("submitSingle", { questionId: ids[0], chosen: wrongOf(ids[0]) }, user)).json.correct).toBe(false);

    // おすすめ順＋ランダム：未解答 → まちがえた の順は変わらない（10問より多い未解答があれば、10問すべてが未解答）
    const rec = await api.call<Questions>("getQuestions", { ...filter, order: "recommended", shuffle: true }, user);
    expect(rec.status).toBe(200);
    const progress = rec.json.questions.map((q) => q.progress);
    const firstWrong = progress.indexOf("wrong");
    if (firstWrong >= 0) expect(progress.slice(firstWrong).every((p) => p !== "unanswered")).toBe(true);
    expect(progress[0]).toBe("unanswered");

    const un = await api.call<Questions>("getQuestions", { ...filter, order: "unanswered", shuffle: true }, user);
    expect(un.json.questions.every((q) => q.progress === "unanswered")).toBe(true);
    // 間違えただけでは使わない（渡してもエラーにはせず、いつもどおり）
    const wrong = await api.call<Questions>("getQuestions", { ...filter, order: "wrong", shuffle: true }, user);
    expect(wrong.json.questions.map((q) => q.body.id)).toEqual([ids[0]]);

    for (const shuffle of ["1", 1, "true", {}]) {
      const r = await api.call<{ error: string }>("getQuestions", { ...filter, shuffle }, user);
      expect(r.status, JSON.stringify(shuffle)).toBe(400);
      expect(r.json.error).toMatch(/順番/);
    }
  });

  it("他人の記録は使われない（ほかの人の状況は、すべて未解答のまま）", async () => {
    const r = await api.call<Questions>("getQuestions", { subCategories: ["crypto"] }, "order-user-2");
    expect(r.json.counts.wrong + r.json.counts.correct).toBe(0);
  });
});

// ---------------------------------------------------------------
// submitSingle・getRetryQuestions
// ---------------------------------------------------------------

describe("submitSingle（1問ずつの採点）", () => {
  it("採点のあとに正解・解説が返り、解答の記録が1行足される（mode は single、受験はなし）", async () => {
    const id = "sec-0001";
    const r = await api.call<Graded>("submitSingle", { questionId: id, chosen: answerOf(id) }, "s-user");
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ questionId: id, correct: true, chosen: answerOf(id), answer: answerOf(id), overcame: false });
    expect(r.json.key.id).toBe(id);
    expect(r.json.key.answer).toBe(answerOf(id));
    const rows = await historyRows("s-user");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: "s-user", questionId: id, attemptId: null, mode: "single", chosen: answerOf(id), correct: 1, overcome: 0 });
  });

  it("選択肢の範囲の外の答えは 400（正解は返さず、記録もしない）", async () => {
    const id = "sec-0002";
    const outside = CHOICES[getBodies([id])[0].optionCount];
    const r = await api.call<{ error: string }>("submitSingle", { questionId: id, chosen: outside }, "s-user2");
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch(/範囲/);
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
    expect(await historyRows("s-user2")).toHaveLength(0);
  });

  it("答えがない・知らない記号は 400、ない問題・文字列でない問題 ID は 404", async () => {
    expect((await api.call("submitSingle", { questionId: "sec-0002" }, "s-user2")).status).toBe(400);
    expect((await api.call("submitSingle", { questionId: "sec-0002", chosen: null }, "s-user2")).status).toBe(400);
    expect((await api.call("submitSingle", { questionId: "sec-0002", chosen: "A" }, "s-user2")).status).toBe(400);
    expect((await api.call("submitSingle", { questionId: "nope-9999", chosen: "ア" }, "s-user2")).status).toBe(404);
    expect((await api.call("submitSingle", { questionId: "__proto__", chosen: "ア" }, "s-user2")).status).toBe(404);
    expect((await api.call("submitSingle", { questionId: ["sec-0002"], chosen: "ア" }, "s-user2")).status).toBe(404);
    expect(await historyRows("s-user2")).toHaveLength(0);
  });

  it("本文の userId は無視され、記録はログインの印の ID で作られる", async () => {
    await api.call("submitSingle", { questionId: "sec-0003", chosen: "ア", userId: "victim" }, "s-user3");
    expect(await historyRows("victim")).toHaveLength(0);
    expect(await historyRows("s-user3")).toHaveLength(1);
  });
});

describe("解き直し（getRetryQuestions と submitSingle）", () => {
  const user = "retry-user";
  const id = "sec-0001";

  it("まだ記録がなければ、対象は0問", async () => {
    const r = await api.call<Retry>("getRetryQuestions", {}, user);
    expect(r.json).toEqual({ total: 0, questions: [] });
  });

  it("まちがえると解き直しの対象になり、正解すると「克服済み」になって外れる", async () => {
    const miss = await api.call<Graded>("submitSingle", { questionId: id, chosen: wrongOf(id) }, user);
    expect(miss.json.correct).toBe(false);
    expect(miss.json.key.answer).toBe(answerOf(id)); // 採点のあとには正解・解説が返る
    expect(miss.json.overcame).toBe(false);
    // 同じ問題を2回まちがえても、対象は1問
    await api.call("submitSingle", { questionId: id, chosen: wrongOf(id) }, user);

    const retry1 = await api.call<Retry>("getRetryQuestions", {}, user);
    expect(retry1.json.total).toBe(1);
    expect(retry1.json.questions.map((q) => q.id)).toEqual([id]);
    expect(JSON.stringify(retry1.json)).not.toMatch(KEY_FIELDS);

    const hit = await api.call<Graded>("submitSingle", { questionId: id, chosen: answerOf(id) }, user);
    expect(hit.json.correct).toBe(true);
    expect(hit.json.overcame).toBe(true);

    const retry2 = await api.call<Retry>("getRetryQuestions", {}, user);
    expect(retry2.json).toEqual({ total: 0, questions: [] });
    // まちがいの記録2行が、どちらも克服済みになっている
    const rows = await historyRows(user);
    expect(rows.filter((r) => r.correct === 0).map((r) => r.overcome)).toEqual([1, 1]);

    // もう一度正解しても、克服済みにする記録はもうない
    const again = await api.call<Graded>("submitSingle", { questionId: id, chosen: answerOf(id) }, user);
    expect(again.json.overcame).toBe(false);
  });

  it("10問より多くまちがえても、返すのは10問まで（数は全部）", async () => {
    const many = "retry-many";
    const ids = METAS.slice(0, 12).map((m) => m.id);
    for (const q of ids) await api.call("submitSingle", { questionId: q, chosen: wrongOf(q) }, many);
    const r = await api.call<Retry>("getRetryQuestions", {}, many);
    expect(r.json.total).toBe(12);
    expect(r.json.questions).toHaveLength(10);
    expect(r.json.questions.map((q) => q.id)).toEqual(ids.slice(0, 10)); // まちがえたのが古い順
  });

  it("プールにない問題の記録は飛ばす（数には入る）", async () => {
    const user2 = "retry-gone";
    await putYesterdayHistory(user2, [{ questionId: "gone-0001", correct: false }]);
    await api.call("submitSingle", { questionId: "sec-0004", chosen: wrongOf("sec-0004") }, user2);
    const r = await api.call<Retry>("getRetryQuestions", {}, user2);
    expect(r.json.total).toBe(2);
    expect(r.json.questions.map((q) => q.id)).toEqual(["sec-0004"]);
  });

  it("他人の記録：他人がまちがえた問題は自分の対象に入らず、自分が正解しても他人の記録は克服済みにならない", async () => {
    const a = "retry-a";
    const b = "retry-b";
    await api.call("submitSingle", { questionId: id, chosen: wrongOf(id) }, a);
    expect((await api.call<Retry>("getRetryQuestions", {}, b)).json.total).toBe(0);

    const hit = await api.call<Graded>("submitSingle", { questionId: id, chosen: answerOf(id), userId: a }, b);
    expect(hit.json.overcame).toBe(false);
    expect((await api.call<Retry>("getRetryQuestions", {}, a)).json.questions.map((q) => q.id)).toEqual([id]);
    expect((await historyRows(a)).map((r) => r.overcome)).toEqual([0]);
  });
});

describe("submitSingle と連続学習日数（UserStats）", () => {
  it("初めて解くと 1 日、同じ日にもう一度解いても 1 日のまま", async () => {
    const u = "streak-1";
    await api.call("submitSingle", { questionId: "alg-0001", chosen: "ア" }, u);
    expect(await readStats(u)).toMatchObject({ currentStreak: 1, longestStreak: 1, lastStudyDate: today() });
    await api.call("submitSingle", { questionId: "alg-0001", chosen: "ア" }, u);
    expect(await readStats(u)).toMatchObject({ currentStreak: 1, longestStreak: 1, lastStudyDate: today() });
  });

  it("最後に解いたのが昨日なら +1、最長記録も更新される", async () => {
    const u = "streak-2";
    await putStats(u, { currentStreak: 5, longestStreak: 5, lastStudyDate: addDays(today(), -1) });
    await api.call("submitSingle", { questionId: "alg-0001", chosen: "ア" }, u);
    expect(await readStats(u)).toMatchObject({ currentStreak: 6, longestStreak: 6, lastStudyDate: today() });
  });

  it("2日以上前なら 1 日から数え直し、最長記録は残る", async () => {
    const u = "streak-3";
    await putStats(u, { currentStreak: 5, longestStreak: 8, lastStudyDate: addDays(today(), -2) });
    await api.call("submitSingle", { questionId: "alg-0001", chosen: "ア" }, u);
    expect(await readStats(u)).toMatchObject({ currentStreak: 1, longestStreak: 8, lastStudyDate: today() });
  });

  it("誤り報告の制限の値（reportDay・reportCount）は消さない", async () => {
    const u = "streak-4";
    await putStats(u, { reportDay: today(), reportCount: 3 });
    await api.call("submitSingle", { questionId: "alg-0001", chosen: "ア" }, u);
    expect(await readStats(u)).toMatchObject({ currentStreak: 1, lastStudyDate: today(), reportDay: today(), reportCount: 3 });
  });

  it("答えの誤りで断られたときは、連続日数を増やさない", async () => {
    const u = "streak-5";
    await api.call("submitSingle", { questionId: "alg-0001", chosen: "コ" }, u);
    expect(await readStats(u)).toBeNull();
  });
});

// ---------------------------------------------------------------
// 今日のおすすめ問題
// ---------------------------------------------------------------

describe("getDailyQuestion：ゲスト", () => {
  it("範囲の今日の問題が出る。本文に正解・解説が入っていない", async () => {
    const r = await api.call<Record<string, unknown>>("getDailyQuestion", {});
    expect(r.status).toBe(200);
    expect(r.json.date).toBe(today());
    expect(r.json.reason).toBe("daily");
    expect(r.json.subCategory).toBeNull();
    expect(r.json.todayResult).toBeNull();
    expect((r.json.question as { id: string }).id).toBe(pickPoolQuestion(POOL, today()));
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
  });

  it("本文で日付を送っても、サーバーの日付で選ぶ", async () => {
    const r = await api.call<Record<string, unknown>>("getDailyQuestion", { date: "2020-01-01", today: "2020-01-01" });
    expect(r.json.date).toBe(today());
  });
});

describe("submitDailyQuestion：ゲストの採点", () => {
  it("今日の問題なら、正誤と正解・解説が返る。記録は残らない", async () => {
    const questionId = pickPoolQuestion(POOL, today())!;
    // 日替わりの問題には、先に実行したテストの履歴がある場合もある。
    const count = async () => api.db.prepare("SELECT COUNT(*) AS n FROM AnswerHistory WHERE questionId = ?").bind(questionId).first<number>("n");
    const before = await count();
    expect(before).not.toBeNull();
    const r = await api.call<Graded>("submitDailyQuestion", { questionId, chosen: answerOf(questionId) });
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ questionId, correct: true, answer: answerOf(questionId), overcame: false });
    expect(r.json.key.aim).toBeTruthy();
    expect(await count()).toBe(before);
  });

  it("昨日の問題も受け付ける（0 時をまたいで解いた人のため）", async () => {
    const questionId = pickPoolQuestion(POOL, addDays(today(), -1))!;
    const r = await api.call<Graded>("submitDailyQuestion", { questionId, chosen: wrongOf(questionId) });
    expect(r.status).toBe(200);
    expect(r.json.correct).toBe(false);
  });

  it("範囲の外の問題（ゲストが解けない第4回）は断り、正解を返さない", async () => {
    const r = await api.call<{ error: string }>("submitDailyQuestion", { questionId: OUTSIDE_POOL, chosen: "ア" });
    expect(r.status).toBe(403);
    expect(r.json.error).toBe(DAILY_NOT_ACCEPTED_MESSAGE);
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
  });

  it("範囲の問題でも、今日・昨日のおすすめでない問題は断る", async () => {
    const accepted = new Set([pickPoolQuestion(POOL, today()), pickPoolQuestion(POOL, addDays(today(), -1))]);
    const other = POOL.find((id) => !accepted.has(id))!;
    const r = await api.call<{ error: string }>("submitDailyQuestion", { questionId: other, chosen: "ア" });
    expect(r.status).toBe(403);
    expect(r.json.error).toBe(DAILY_NOT_ACCEPTED_MESSAGE);
  });

  it("ない問題・文字列でない問題 ID も同じく断る", async () => {
    expect((await api.call("submitDailyQuestion", { questionId: "nope", chosen: "ア" })).status).toBe(403);
    expect((await api.call("submitDailyQuestion", { chosen: "ア" })).status).toBe(403);
  });

  it("選択肢の範囲の外の答え・答えなしは 400", async () => {
    const questionId = pickPoolQuestion(POOL, today())!;
    const outside = CHOICES[getBodies([questionId])[0].optionCount] ?? "サ";
    const r = await api.call<{ error: string }>("submitDailyQuestion", { questionId, chosen: outside });
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
    expect((await api.call("submitDailyQuestion", { questionId, chosen: null })).status).toBe(400);
  });
});

describe("getDailyQuestion：ログインした人", () => {
  const weak = "daily-weak"; // 昨日までに解いた記録がある人（苦手分野は「再帰」になるように作る）
  const fresh = "daily-new"; //  記録のない人

  beforeAll(async () => {
    // 配列の問題を10問正解、再帰の問題を2問まちがえた記録 → 苦手分野は再帰（正答率 0）
    const arrays = METAS.filter((m) => m.subCategory === "array").slice(0, DAILY_MIN_HISTORY).map((m) => m.id);
    const recursions = METAS.filter((m) => m.subCategory === "recursion").slice(0, 2).map((m) => m.id);
    expect(arrays).toHaveLength(DAILY_MIN_HISTORY);
    await putYesterdayHistory(weak, [
      ...arrays.map((questionId) => ({ questionId, correct: true })),
      ...recursions.map((questionId) => ({ questionId, correct: false })),
    ]);
  });

  it("苦手な分野（再帰）の問題が出る。正解・解説は入っていない", async () => {
    const r = await api.call<Record<string, unknown>>("getDailyQuestion", {}, weak);
    expect(r.json.reason).toBe("weak");
    expect(r.json.subCategory).toBe("recursion");
    expect((r.json.question as { subCategory: string }).subCategory).toBe("recursion");
    expect(r.json.todayResult).toBeNull();
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
  });

  it("今日その問題を解いても、おすすめは同じ問題のまま、今日の正誤が付く", async () => {
    const before = await api.call<{ question: { id: string } }>("getDailyQuestion", {}, weak);
    const questionId = before.json.question.id;
    const graded = await api.call<Graded>("submitSingle", { questionId, chosen: "ア" }, weak);
    const after = await api.call<{ question: { id: string }; todayResult: unknown }>("getDailyQuestion", {}, weak);
    expect(after.json.question.id).toBe(questionId);
    expect(after.json.todayResult).toEqual({ correct: graded.json.correct });
  });

  it("ほかの人の記録は使われない：記録のない人には、範囲の今日の問題が出る（ゲストと同じ）", async () => {
    const r = await api.call<Record<string, unknown>>("getDailyQuestion", { userId: weak }, fresh);
    expect(r.json.reason).toBe("daily");
    expect((r.json.question as { id: string }).id).toBe(pickPoolQuestion(POOL, today()));
    expect(r.json.todayResult).toBeNull();
  });

  it("ゲストが本文に他人の userId を入れても、その人の苦手分野の問題は出ない（ゲストの範囲の問題のまま）", async () => {
    const r = await api.call<Record<string, unknown>>("getDailyQuestion", { userId: weak, sub: weak });
    expect(r.json.reason).toBe("daily");
    expect((r.json.question as { id: string }).id).toBe(pickPoolQuestion(POOL, today()));
    expect(r.json.todayResult).toBeNull();
  });

  /*
    ログインしている人が submitDailyQuestion を呼んでも、範囲の確かめは同じように効く（ログインしていれば何でも採点、にはしない）。
    また、この操作は記録を書かないので、解答の記録も連続学習日数も増えない（記録を残すのは submitSingle）。
  */
  it("ログインした人の submitDailyQuestion：範囲の外は同じく断り、今日の問題でも記録・連続日数は残らない", async () => {
    const u = "daily-login-submit";
    const out = await api.call<{ error: string }>("submitDailyQuestion", { questionId: OUTSIDE_POOL, chosen: "ア" }, u);
    expect(out.status).toBe(403);
    expect(JSON.stringify(out.json)).not.toMatch(KEY_FIELDS);

    const questionId = pickPoolQuestion(POOL, today())!;
    const r = await api.call<Graded>("submitDailyQuestion", { questionId, chosen: answerOf(questionId) }, u);
    expect(r.status).toBe(200);
    expect(r.json.correct).toBe(true);
    expect(await historyRows(u)).toHaveLength(0);
    expect(await readStats(u)).toBeNull();
  });
});

describe("引数の JSON の形", () => {
  it("本文が JSON のまとまりでなければ 400", async () => {
    expect((await api.call("submitSingle", "[1,2]", "s-user")).status).toBe(400);
    expect((await api.call("getQuestions", "not json", "s-user")).status).toBe(400);
  });
});
