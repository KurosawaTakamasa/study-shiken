/*
  AWS AI プラクティショナーの操作（startAifSession・saveAifSession・submitAifAttempt・getAifResume・getAifReview・
  getAifSingle・submitAifSingle・getAifMyStats）の結合テスト（CF-5）。
  今の apps/fe/tests/integration/aif.test.ts（AWS の sandbox に対して流していたもの）の確かめを、D1 に対して流します。

  確かめること：
    1. ゲスト（ログインしていない人）は、どの操作も使えない（401）
    2. 採点の前の操作（startAifSession・getAifResume・getAifSingle・getAifMyStats）の結果に、
       正解・解説（answer・explanation・expl・choiceNotes）が混ざらない
    3. 提出すると、サーバーで採点し、AifAttempt・AifAnswerHistory・セッションの状態・連続学習日数が書かれる。
       基本情報の表（Attempt・AnswerHistory）には入らない
    4. 他人のセッション・受験は読めず、途中保存・提出・見直しもできない（「ない」ときと同じ答え）。本文の userId は無視される
    5. 締め切り（deadline＋猶予）を過ぎた途中保存は断られ、提出は途中保存の解答で採点される。再開もできない
    6. 2回目の提出・同時の提出では、記録が増えない（読んだあとに別の提出が済んだ場合も、SQL の条件で止まる）。
       途中保存も同じ。解答を省略した途中保存は断り、保存してあった解答を消さない
    7. 存在しない回は始められない
    8. 続きから再開：本人の、締め切り前の解答中のセッションだけが、途中の解答つきで返る
    9. 見直し：本人の受験だけ。解答・正解・解説つき
   10. 1問ずつのモード：問題文だけが返り、採点すると記録（mode: single）が残る。分野・出し方の指定は確かめる
   11. マイページの1問ずつの記録：1問ずつの解答だけを数え、間違えると一覧に入り、正解すると消える。本人の分だけ
   12. 試験の取り違え：基本情報のセッション・回の ID を渡しても見つからない
   13. 引数の JSON の項目は、値でも文字列（CF-6 までの互換）でも受け付け、形は aif-core で確かめる
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getAifQuestion, getAifSet } from "../src/lib/aif";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

const PRACTICE = "aif-p1-01"; // 分野1の練習 第1回（10問・時間なし）
const MOCK = "aif-mock-02"; //   模擬試験 第2回（65問・90分。ゲストは解けない回）

/** 正解・解説にだけある項目の名前。採点の前の結果の JSON に、これらが出てきてはいけない（answerCount は問題文の項目なので別） */
const KEY_FIELDS = /"(answer|explanation|expl|choiceNotes)"/;

type Q = { id: string; domain: number; choices: string[]; answerCount: number };
type Started = { sessionId: string; startedAt: string; minutes: number | null; deadline: string | null; questions: Q[] };
type Item = { id: string; correct: boolean; selected: string[]; answer: string[]; explanation: string };
type Submitted = {
  attemptId: string;
  late: boolean;
  setId: string;
  correct: number;
  total: number;
  rate: number;
  durationSec: number;
  byDomain: { domain: number; correct: number; total: number; rate: number }[];
  items: Item[];
};
type Single = {
  answered: number;
  correct: number;
  rate: number | null;
  solvedCount: number;
  poolTotal: number;
  wrong: { questionId: string }[];
};
type MyStats = {
  attemptCount: number;
  history: { id: string; setId: string }[];
  streak: { current: number };
  single: Single;
};

/** どの問題にも、先頭から決められた数だけ選んだ解答を作る（"A" や "A","B"） */
const firstChoices = (qs: Q[]) =>
  Object.fromEntries(qs.map((q) => [q.id, ["A", "B", "C", "D", "E"].slice(0, q.answerCount)]));

/** 正解の解答（テストの側だけが、同梱のファイルから正解を読む。画面や API からは採点の前に届かない） */
const rightAnswers = (qs: Q[]) => Object.fromEntries(qs.map((q) => [q.id, getAifQuestion(q.id)!.answer]));

/** セッションを始める（成功を確かめて、結果を返す） */
async function start(user: string, setId = PRACTICE): Promise<Started> {
  const r = await api.call<Started>("startAifSession", { setId }, user);
  expect(r.status).toBe(200);
  return r.json;
}

/** 表の行の数を数える（テストの確かめ用。条件の値は ? で渡す） */
async function count(sql: string, ...params: unknown[]): Promise<number> {
  const row = await api.db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).bind(...params).first<{ n: number }>();
  return row?.n ?? 0;
}

describe("ゲスト", () => {
  it("AWS AI の操作はどれも使えない（401）", async () => {
    const calls: [string, unknown][] = [
      ["startAifSession", { setId: PRACTICE }],
      ["saveAifSession", { sessionId: "x", answers: {} }],
      ["submitAifAttempt", { sessionId: "x" }],
      ["getAifResume", { setId: PRACTICE }],
      ["getAifReview", { attemptId: "x" }],
      ["getAifSingle", { domain: 1 }],
      ["submitAifSingle", { questionId: "aif-0001", answer: ["A"] }],
      ["getAifMyStats", {}],
    ];
    for (const [op, body] of calls) {
      const r = await api.call(op, body);
      expect(r.status, op).toBe(401);
    }
    // ゲストの呼び出しでは、何も書かれない
    expect(await count("AifSession")).toBe(0);
    expect(await count("AifAnswerHistory")).toBe(0);
  });
});

describe("始めて、提出する", () => {
  it("始めると問題文だけが返り、提出するとサーバーで採点して、AWS AI の表にだけ記録が残る", async () => {
    const started = await start("aif-a");
    expect(started.questions).toHaveLength(10);
    expect(started.deadline).toBeNull(); // 練習は時間なし
    expect(started.minutes).toBeNull();
    expect(JSON.stringify(started)).not.toMatch(KEY_FIELDS);

    const answers = rightAnswers(started.questions);
    const saved = await api.call<{ savedAt: string }>("saveAifSession", { sessionId: started.sessionId, answers }, "aif-a");
    expect(saved.status).toBe(200);
    expect(typeof saved.json.savedAt).toBe("string");

    const r = await api.call<Submitted>("submitAifAttempt", { sessionId: started.sessionId, answers }, "aif-a");
    expect(r.status).toBe(200);
    const res = r.json;
    expect(res.total).toBe(10);
    expect(res.correct).toBe(10); // 正解を送ったので全問正解
    expect(res.rate).toBe(100);
    expect(res.late).toBe(false);
    expect(res.setId).toBe(PRACTICE);
    expect(res.items).toHaveLength(10);
    expect(res.items.every((i) => i.explanation.length > 0 && i.answer.length > 0)).toBe(true);
    expect(res.byDomain.length).toBeGreaterThan(0);

    // AifAttempt（真偽値は 0・1、byDomain は JSON の文字列で入っている）
    const attempt = await api.db
      .prepare("SELECT userId, setId, mode, total, correctCount, rate, late, byDomain FROM AifAttempt WHERE id = ?")
      .bind(res.attemptId)
      .first<Record<string, unknown>>();
    expect(attempt).toMatchObject({ userId: "aif-a", setId: PRACTICE, mode: "practice", total: 10, correctCount: 10, rate: 100, late: 0 });
    // 表には正答率を入れず、正解数と問題数だけ（今の Lambda と同じ）
    expect(JSON.parse(attempt!.byDomain as string)[0]).not.toHaveProperty("rate");
    // 問題ごとの記録（AifAnswerHistory）が10件。chosen は "A" や "A,D" の形
    expect(await count("AifAnswerHistory WHERE attemptId = ? AND userId = ? AND mode = 'practice'", res.attemptId, "aif-a")).toBe(10);
    // セッションは提出済み
    const s = await api.db.prepare("SELECT status FROM AifSession WHERE id = ?").bind(started.sessionId).first<{ status: string }>();
    expect(s?.status).toBe("submitted");
    // 基本情報の表には入らない
    expect(await count("Attempt WHERE id = ?", res.attemptId)).toBe(0);
    expect(await count("AnswerHistory WHERE userId = ?", "aif-a")).toBe(0);

    // マイページに、この受験が出て、連続学習日数が増えている
    const stats = await api.call<MyStats>("getAifMyStats", {}, "aif-a");
    expect(stats.status).toBe(200);
    expect(stats.json.history.some((h) => h.id === res.attemptId)).toBe(true);
    expect(stats.json.streak.current).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(stats.json)).not.toMatch(KEY_FIELDS);
  });

  it("解答は JSON の文字列でも受け付ける（CF-6 までの互換）。選んでいない問題は不正解", async () => {
    const started = await start("aif-a");
    const first = started.questions[0];
    const answers = { [first.id]: getAifQuestion(first.id)!.answer };
    expect((await api.call("saveAifSession", { sessionId: started.sessionId, answers: JSON.stringify(answers) }, "aif-a")).status).toBe(200);
    const stored = await api.db.prepare("SELECT answers FROM AifSession WHERE id = ?").bind(started.sessionId).first<{ answers: string }>();
    expect(JSON.parse(stored!.answers)).toEqual(answers);

    const r = await api.call<Submitted>("submitAifAttempt", { sessionId: started.sessionId, answers: JSON.stringify(answers) }, "aif-a");
    expect(r.status).toBe(200);
    expect(r.json.correct).toBe(1);
    const blank = r.json.items.find((i) => i.id === started.questions[1].id)!;
    expect(blank.selected).toEqual([]);
    expect(blank.correct).toBe(false);
    // 選んでいない問題の chosen は NULL
    const row = await api.db
      .prepare("SELECT chosen FROM AifAnswerHistory WHERE attemptId = ? AND questionId = ?")
      .bind(r.json.attemptId, blank.id)
      .first<{ chosen: string | null }>();
    expect(row?.chosen).toBeNull();
  });

  it("途中保存の解答は形を確かめる（出題していない問題・知らない記号・重なりは捨てる）", async () => {
    const started = await start("aif-a");
    const [q1, q2, q3] = started.questions;
    const answers = { [q1.id]: ["A"], [q2.id]: ["Z"], [q3.id]: ["A", "A"], "aif-9999": ["A"], ["__proto__"]: ["A"] };
    expect((await api.call("saveAifSession", { sessionId: started.sessionId, answers }, "aif-a")).status).toBe(200);
    const stored = await api.db.prepare("SELECT answers FROM AifSession WHERE id = ?").bind(started.sessionId).first<{ answers: string }>();
    expect(JSON.parse(stored!.answers)).toEqual({ [q1.id]: ["A"] });
  });

  it("ゲストが解けない回（模擬試験 第2回）も始められ、時間は90分（終了時刻はサーバーが決める）", async () => {
    const r = await api.call<Started>(
      "startAifSession",
      { setId: MOCK, deadline: "2999-01-01T00:00:00.000Z", startedAt: "2000-01-01T00:00:00.000Z" },
      "aif-a",
    );
    expect(r.status).toBe(200);
    expect(r.json.questions).toHaveLength(65);
    expect(r.json.minutes).toBe(90);
    expect(Date.parse(r.json.deadline!) - Date.parse(r.json.startedAt)).toBe(90 * 60_000);
    expect(Math.abs(Date.parse(r.json.startedAt) - Date.now())).toBeLessThan(60_000);
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
  });

  it("存在しない回は始められない（基本情報の回の ID も、形の違う値も）", async () => {
    for (const setId of ["mock-01", "aif-mock-99", 1, null]) {
      const r = await api.call<{ error: string }>("startAifSession", { setId }, "aif-a");
      expect(r.status).toBe(404);
      expect(JSON.stringify(r.json)).toContain("回が見つかりません");
    }
  });

  it("本文の userId は無視し、ログインの印の人のセッションにする", async () => {
    const r = await api.call<Started>("startAifSession", { setId: PRACTICE, userId: "aif-b" }, "aif-a");
    const row = await api.db.prepare("SELECT userId FROM AifSession WHERE id = ?").bind(r.json.sessionId).first<{ userId: string }>();
    expect(row?.userId).toBe("aif-a");
  });
});

describe("他人のデータ", () => {
  it("他人のセッションには途中保存も提出もできず（ないときと同じ答え）、マイページには本人の記録だけが出る", async () => {
    const started = await start("aif-a");
    const notFound = await api.call("saveAifSession", { sessionId: "no-such-session", answers: {} }, "aif-b");

    const save = await api.call("saveAifSession", { sessionId: started.sessionId, answers: firstChoices(started.questions), userId: "aif-a" }, "aif-b");
    expect(save.status).toBe(404);
    expect(save.json).toEqual(notFound.json);
    const submit = await api.call("submitAifAttempt", { sessionId: started.sessionId, userId: "aif-a" }, "aif-b");
    expect(submit.status).toBe(404);
    expect(submit.json).toEqual(notFound.json);

    // A のセッションは何も変わっていない
    const s = await api.db.prepare("SELECT status, answers FROM AifSession WHERE id = ?").bind(started.sessionId).first<{ status: string; answers: string }>();
    expect(s).toEqual({ status: "in_progress", answers: "{}" });
    expect(await count("AifAttempt WHERE userId = ?", "aif-b")).toBe(0);

    // B のマイページに、A の受験は出ない
    const stats = await api.call<MyStats>("getAifMyStats", {}, "aif-b");
    expect(stats.json.attemptCount).toBe(0);
    expect(stats.json.history).toEqual([]);
  });
});

describe("締め切りと2回目の提出", () => {
  it("締め切りを過ぎて届いた解答は使わず、途中保存の解答で採点する。再開・途中保存もできない。2回目の提出は断る", async () => {
    const started = await start("aif-a", MOCK);
    const saved = firstChoices(started.questions);
    expect((await api.call("saveAifSession", { sessionId: started.sessionId, answers: saved }, "aif-a")).status).toBe(200);

    // 終了時刻を1分前に書き換える（猶予30秒も過ぎた状態を作る）
    await api.db
      .prepare("UPDATE AifSession SET deadline = ? WHERE id = ?")
      .bind(new Date(Date.now() - 60_000).toISOString(), started.sessionId)
      .run();

    // 締め切りを過ぎたセッションは、続きから再開できない（時間を延ばせないように）
    const resume = await api.call<{ sessionId?: string } | null>("getAifResume", { setId: MOCK }, "aif-a");
    expect(resume.status).toBe(200);
    expect(resume.json?.sessionId).not.toBe(started.sessionId);

    // 締め切りのあとの途中保存は断られる
    const late = await api.call("saveAifSession", { sessionId: started.sessionId, answers: {} }, "aif-a");
    expect(late.status).toBe(409);
    expect(JSON.stringify(late.json)).toContain("保存できません");

    // 締め切りのあとに「何も選ばない」で提出しても、途中保存の解答で採点される
    const r = await api.call<Submitted>("submitAifAttempt", { sessionId: started.sessionId, answers: {} }, "aif-a");
    expect(r.status).toBe(200);
    expect(r.json.late).toBe(true);
    expect(r.json.items.every((i) => JSON.stringify(i.selected) === JSON.stringify(saved[i.id]))).toBe(true);
    // かかった時間は、制限時間（90分）を超えない
    expect(r.json.durationSec).toBeLessThanOrEqual(90 * 60);
    const attempt = await api.db.prepare("SELECT late FROM AifAttempt WHERE id = ?").bind(r.json.attemptId).first<{ late: number }>();
    expect(attempt?.late).toBe(1);

    // 2回目の提出は断られ、記録は増えない
    const attemptsBefore = await count("AifAttempt WHERE userId = ?", "aif-a");
    const historyBefore = await count("AifAnswerHistory WHERE userId = ?", "aif-a");
    const again = await api.call("submitAifAttempt", { sessionId: started.sessionId }, "aif-a");
    expect(again.status).toBe(409);
    expect(JSON.stringify(again.json)).toContain("提出済み");
    expect(await count("AifAttempt WHERE userId = ?", "aif-a")).toBe(attemptsBefore);
    expect(await count("AifAnswerHistory WHERE userId = ?", "aif-a")).toBe(historyBefore);
    // 提出済みのセッションは、途中保存もできない
    expect((await api.call("saveAifSession", { sessionId: started.sessionId, answers: {} }, "aif-a")).status).toBe(409);
  });

  it("同時に2回提出しても、成功するのは1回だけで、記録は1回分だけ残る", async () => {
    const started = await start("aif-c");
    const answers = firstChoices(started.questions);
    const results = await Promise.all([
      api.call("submitAifAttempt", { sessionId: started.sessionId, answers }, "aif-c"),
      api.call("submitAifAttempt", { sessionId: started.sessionId, answers }, "aif-c"),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await count("AifAttempt WHERE userId = ?", "aif-c")).toBe(1);
    expect(await count("AifAnswerHistory WHERE userId = ?", "aif-c")).toBe(10);
  });

  /*
    上の「同時に2回」は、手元の D1 が1つずつ順に処理するため、ほとんどの場合、2回目は decideSubmission
    （読んだ時点で提出済み）で止まります。そこで、ここでは「読んだあと・batch の前」に別の提出が済んだ状態を
    わざと作り、batch の条件（EXISTS … status = 'in_progress'）そのものが2回目を止めることを確かめます
    （基本情報の fe-exam.test.ts と同じやり方）。
    やり方：操作が使う env.DB を、batch の直前に「セッションを提出済みにする」ものに一時的に差しかえる
    （Proxy ＝ 元のものの手前に置き、一部の呼び出しだけを横取りするしくみ）。
  */
  it("読んだあとに別の提出が済んでいても、batch の条件で止まり、何も足されない（409）", async () => {
    const started = await start("aif-race2");
    const original = api.env.DB;
    api.env.DB = new Proxy(original, {
      get(target, prop) {
        if (prop === "batch") {
          return async (stmts: D1PreparedStatement[]) => {
            await target.prepare("UPDATE AifSession SET status = 'submitted' WHERE id = ?").bind(started.sessionId).run();
            return target.batch(stmts);
          };
        }
        const v = Reflect.get(target, prop) as unknown;
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    try {
      const r = await api.call<{ error: string }>(
        "submitAifAttempt",
        { sessionId: started.sessionId, answers: firstChoices(started.questions) },
        "aif-race2",
      );
      expect(r.status).toBe(409);
      expect(r.json.error).toMatch(/提出済み/);
    } finally {
      api.env.DB = original;
    }
    // 受験も問題ごとの記録も足されず、セッションの解答も書きかわっていない。断ったので、連続学習日数も記録しない
    expect(await count("AifAttempt WHERE userId = ?", "aif-race2")).toBe(0);
    expect(await count("AifAnswerHistory WHERE userId = ?", "aif-race2")).toBe(0);
    const row = await api.db.prepare("SELECT answers FROM AifSession WHERE id = ?").bind(started.sessionId).first<{ answers: string }>();
    expect(JSON.parse(row!.answers)).toEqual({});
    expect(await count("UserStats WHERE id = ?", "aif-race2")).toBe(0);
  });

  it("途中保存でも、読んだあとに提出が済んでいたら、UPDATE の条件で止まり、書きかえない（409）", async () => {
    const started = await start("aif-race3");
    const original = api.env.DB;
    api.env.DB = new Proxy(original, {
      get(target, prop) {
        if (prop === "prepare") {
          return (sql: string) => {
            // 途中保存の UPDATE の直前に、別のタブから提出が済んだことにする
            if (sql.trimStart().startsWith("UPDATE AifSession SET answers")) {
              return {
                bind: (...params: unknown[]) => ({
                  run: async () => {
                    await target.prepare("UPDATE AifSession SET status = 'submitted' WHERE id = ?").bind(started.sessionId).run();
                    return target.prepare(sql).bind(...params).run();
                  },
                }),
              };
            }
            return target.prepare(sql);
          };
        }
        const v = Reflect.get(target, prop) as unknown;
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    try {
      const r = await api.call<{ error: string }>(
        "saveAifSession",
        { sessionId: started.sessionId, answers: firstChoices(started.questions) },
        "aif-race3",
      );
      expect(r.status).toBe(409);
      expect(r.json.error).toMatch(/保存できません/);
    } finally {
      api.env.DB = original;
    }
    const row = await api.db.prepare("SELECT answers FROM AifSession WHERE id = ?").bind(started.sessionId).first<{ answers: string }>();
    expect(JSON.parse(row!.answers)).toEqual({});
  });

  it("途中保存で解答（answers）を省略すると断り、保存してあった解答を消さない（今の AppSync の required と同じ）", async () => {
    const started = await start("aif-a");
    const saved = firstChoices(started.questions);
    expect((await api.call("saveAifSession", { sessionId: started.sessionId, answers: saved }, "aif-a")).status).toBe(200);
    for (const body of [{ sessionId: started.sessionId }, { sessionId: started.sessionId, answers: null }]) {
      const r = await api.call("saveAifSession", body, "aif-a");
      expect(r.status).toBe(400);
    }
    const row = await api.db.prepare("SELECT answers FROM AifSession WHERE id = ?").bind(started.sessionId).first<{ answers: string }>();
    expect(JSON.parse(row!.answers)).toEqual(saved);
  });
});

describe("試験の取り違え", () => {
  it("基本情報のセッション・受験の ID を渡しても、AWS AI の操作では見つからない", async () => {
    // 同じ人の基本情報の行を、表に直接入れておく（AWS AI の操作は AifSession・AifAttempt だけを読むことを確かめる）
    const at = new Date().toISOString();
    await api.db
      .prepare(
        `INSERT INTO ExamSession (id, userId, setId, startedAt, answers, flags, status, createdAt, updatedAt)
         VALUES ('fe-session-1', 'aif-x', 'mock-01', ?, '[]', '[]', 'in_progress', ?, ?)`,
      )
      .bind(at, at, at)
      .run();
    const save = await api.call("saveAifSession", { sessionId: "fe-session-1", answers: {} }, "aif-x");
    expect(save.status).toBe(404);
    const submit = await api.call("submitAifAttempt", { sessionId: "fe-session-1" }, "aif-x");
    expect(submit.status).toBe(404);
    // 基本情報の回では「続きから再開」もできない
    expect((await api.call("getAifResume", { setId: "mock-01" }, "aif-x")).status).toBe(404);
  });
});

describe("続きから再開", () => {
  it("途中保存した本人のセッションが、途中の解答つきで返る。提出したあとは返らない。他人には返らない", async () => {
    // まだ始めていない回は null
    const none = await api.call("getAifResume", { setId: "aif-p1-02" }, "aif-d");
    expect(none.status).toBe(200);
    expect(none.json).toBeNull();

    await start("aif-d"); // 古いセッション
    const started = await start("aif-d"); // いちばん新しいセッション
    // startedAt はミリ秒までなので、同じ時刻にならないように古い方を1秒前にずらす
    await api.db
      .prepare("UPDATE AifSession SET startedAt = ? WHERE userId = ? AND id <> ?")
      .bind(new Date(Date.now() - 1000).toISOString(), "aif-d", started.sessionId)
      .run();
    const q0 = started.questions[0];
    const partial = { [q0.id]: firstChoices([q0])[q0.id] };
    await api.call("saveAifSession", { sessionId: started.sessionId, answers: partial }, "aif-d");

    const resume = await api.call<{ sessionId: string; answers: unknown; questions: Q[]; deadline: unknown; minutes: unknown }>(
      "getAifResume",
      { setId: PRACTICE },
      "aif-d",
    );
    expect(resume.json.sessionId).toBe(started.sessionId);
    expect(resume.json.answers).toEqual(partial);
    expect(resume.json.questions).toHaveLength(10);
    expect(resume.json.deadline).toBeNull();
    expect(resume.json.minutes).toBeNull();
    expect(JSON.stringify(resume.json)).not.toMatch(KEY_FIELDS);

    // 他人には、この人のセッションは返らない
    const forOther = await api.call<{ sessionId?: string } | null>("getAifResume", { setId: PRACTICE }, "aif-e");
    expect(forOther.json).toBeNull();

    // 提出したあとは、このセッションは返らない
    expect((await api.call("submitAifAttempt", { sessionId: started.sessionId }, "aif-d")).status).toBe(200);
    const after = await api.call<{ sessionId?: string } | null>("getAifResume", { setId: PRACTICE }, "aif-d");
    expect(after.json?.sessionId).not.toBe(started.sessionId);

    // 知らない回は 404
    expect((await api.call("getAifResume", { setId: "nope" }, "aif-d")).status).toBe(404);
  });
});

describe("過去の受験の見直し", () => {
  it("本人の受験は解答・正解・解説つきで見直せる。他人の受験は「ない」ときと同じ答えで断る", async () => {
    const started = await start("aif-a");
    const answers = firstChoices(started.questions);
    const submitted = await api.call<Submitted>("submitAifAttempt", { sessionId: started.sessionId, answers }, "aif-a");

    const review = await api.call<Submitted & { setId: string; title: string; mode: string; late: boolean; questions: Q[] }>(
      "getAifReview",
      { attemptId: submitted.json.attemptId },
      "aif-a",
    );
    expect(review.status).toBe(200);
    expect(review.json.setId).toBe(PRACTICE);
    expect(review.json.mode).toBe("practice");
    expect(review.json.late).toBe(false);
    expect(review.json.questions).toHaveLength(10);
    expect(review.json.items).toHaveLength(10);
    expect(
      review.json.items.every((i) => JSON.stringify(i.selected) === JSON.stringify(answers[i.id]) && i.explanation.length > 0),
    ).toBe(true);
    expect(review.json.correct).toBe(submitted.json.correct);

    const notFound = await api.call("getAifReview", { attemptId: "no-such-attempt" }, "aif-b");
    expect(notFound.status).toBe(404);
    const other = await api.call("getAifReview", { attemptId: submitted.json.attemptId, userId: "aif-a" }, "aif-b");
    expect(other.status).toBe(404);
    expect(other.json).toEqual(notFound.json);
    expect(JSON.stringify(other.json)).toContain("見つかりません");
  });
});

describe("1問ずつのモード", () => {
  it("分野で絞った問題文だけが返り、採点すると記録が残って、その問題は「まだ解いていない」から外れる", async () => {
    const before = await api.call<{ questions: Q[]; counts: { unanswered: number; total: number } }>("getAifSingle", { domain: 4 }, "aif-s");
    expect(before.status).toBe(200);
    const qs = before.json.questions;
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.length).toBeLessThanOrEqual(10);
    expect(qs.every((q) => q.domain === 4)).toBe(true);
    expect(JSON.stringify(before.json)).not.toMatch(KEY_FIELDS);

    const q = qs[0];
    // 決められた数を選んでいない解答は断る（何も書かれない）
    const empty = await api.call("submitAifSingle", { questionId: q.id, answer: [] }, "aif-s");
    expect(empty.status).toBe(400);
    expect(JSON.stringify(empty.json)).toContain("選んでください");
    expect(await count("AifAnswerHistory WHERE userId = ?", "aif-s")).toBe(0);

    const graded = await api.call<Item>("submitAifSingle", { questionId: q.id, answer: firstChoices([q])[q.id] }, "aif-s");
    expect(graded.status).toBe(200);
    expect(graded.json.id).toBe(q.id);
    expect(graded.json.explanation.length).toBeGreaterThan(0);
    // 記録は mode: single で、受験の回に属さない（attemptId なし）
    const row = await api.db
      .prepare("SELECT mode, attemptId, chosen, correct FROM AifAnswerHistory WHERE userId = ?")
      .bind("aif-s")
      .first<Record<string, unknown>>();
    expect(row).toMatchObject({ mode: "single", attemptId: null, chosen: firstChoices([q])[q.id].join(",") });
    expect(row?.correct).toBe(graded.json.correct ? 1 : 0);

    const after = await api.call<{ questions: Q[]; counts: { unanswered: number } }>("getAifSingle", { domain: 4 }, "aif-s");
    expect(after.json.counts.unanswered).toBe(before.json.counts.unanswered - 1);
    expect(after.json.questions[0].id).not.toBe(q.id);

    // 連続学習日数も増える
    const stats = await api.call<MyStats>("getAifMyStats", {}, "aif-s");
    expect(stats.json.streak.current).toBeGreaterThanOrEqual(1);

    // 分野・出し方の指定が正しくなければ断る
    for (const body of [{ domain: 9 }, { domain: "1" }, { domains: [1, 9] }, { domains: [] }, { domains: [1, 1, 1, 1, 1, 1] }, { domains: "1" }]) {
      const r = await api.call("getAifSingle", body, "aif-s");
      expect(r.status, JSON.stringify(body)).toBe(400);
      expect(JSON.stringify(r.json)).toContain("分野");
    }
    const badOrder = await api.call("getAifSingle", { order: "hardest" }, "aif-s");
    expect(badOrder.status).toBe(400);
    expect(JSON.stringify(badOrder.json)).toContain("出し方");
    // 未解答の問題の順番（2026-12-06）：true・false・省略だけ
    expect((await api.call("getAifSingle", { order: "recommended", shuffle: true }, "aif-s")).status).toBe(200);
    const badShuffle = await api.call("getAifSingle", { shuffle: "yes" }, "aif-s");
    expect(badShuffle.status).toBe(400);
    expect(JSON.stringify(badShuffle.json)).toContain("順番");
  });

  it("分野の一覧で絞れ、分野ごとの問題の数（domainCounts）も返る。domain と domains の両方なら「かつ」", async () => {
    const res = await api.call<{ questions: Q[]; counts: { total: number }; domainCounts: Record<string, number> }>(
      "getAifSingle",
      { domains: [2, 4] },
      "aif-s",
    );
    expect(res.status).toBe(200);
    expect(res.json.questions.every((q) => q.domain === 2 || q.domain === 4)).toBe(true);
    const dc = res.json.domainCounts;
    expect(res.json.counts.total).toBe(dc["2"] + dc["4"]);
    expect(JSON.stringify(res.json)).not.toMatch(KEY_FIELDS);

    // 古い画面のための1つの番号（domain）も使える
    const one = await api.call<{ counts: { total: number } }>("getAifSingle", { domain: 3 }, "aif-s");
    expect(one.json.counts.total).toBe(dc["3"]);
    // 両方なら、両方に入る分野だけ（2 かつ [2, 4] → 分野2）
    const both = await api.call<{ counts: { total: number } }>("getAifSingle", { domain: 2, domains: [2, 4] }, "aif-s");
    expect(both.json.counts.total).toBe(dc["2"]);
    // 省略ならすべての分野
    const all = await api.call<{ counts: { total: number } }>("getAifSingle", {}, "aif-s");
    expect(all.json.counts.total).toBe(Object.values(dc).reduce((a, b) => a + b, 0));
  });

  it("出し方 wrong は、前に間違えた問題だけを出す", async () => {
    const q = getAifQuestion("aif-0007")!;
    const wrongChoice = ["A", "B", "C", "D", "E"].slice(0, q.choices.length).filter((l) => !(q.answer as string[]).includes(l)).slice(0, q.answerCount);
    expect((await api.call("submitAifSingle", { questionId: q.id, answer: wrongChoice }, "aif-w")).status).toBe(200);
    const res = await api.call<{ questions: Q[] }>("getAifSingle", { order: "wrong" }, "aif-w");
    expect(res.json.questions.map((x) => x.id)).toEqual([q.id]);
  });

  it("解答は JSON の文字列でも受け付ける。知らない問題は 404、読めない文字列は「選んでいない」", async () => {
    const q = getAifQuestion("aif-0001")!;
    const r = await api.call<Item>("submitAifSingle", { questionId: q.id, answer: JSON.stringify(q.answer) }, "aif-t");
    expect(r.status).toBe(200);
    expect(r.json.correct).toBe(true);

    const unknown = await api.call("submitAifSingle", { questionId: "aif-9999", answer: ["A"] }, "aif-t");
    expect(unknown.status).toBe(404);
    expect(JSON.stringify(unknown.json)).toContain("問題が見つかりません");
    // 基本情報の問題の ID・形の違う値も、AWS AI の問題としては見つからない
    expect((await api.call("submitAifSingle", { questionId: "__proto__", answer: ["A"] }, "aif-t")).status).toBe(404);

    expect((await api.call("submitAifSingle", { questionId: q.id, answer: "[A" }, "aif-t")).status).toBe(400);
    expect((await api.call("submitAifSingle", { questionId: q.id, answer: ["Z"] }, "aif-t")).status).toBe(400);
    expect(await count("AifAnswerHistory WHERE userId = ?", "aif-t")).toBe(1);
  });
});

describe("マイページの1問ずつの記録", () => {
  const QID = "aif-0007";

  it("1問ずつで間違えると一覧に入り、正解すると消える。正解・解説は入らない。本人の分だけ", async () => {
    const q = getAifQuestion(QID)!;
    const right = q.answer;
    // 正解と1つも重ならない選び方（間違いになる）
    const wrongChoice = ["A", "B", "C", "D", "E"].slice(0, q.choices.length).filter((l) => !(right as string[]).includes(l)).slice(0, q.answerCount);
    const single = async (user: string) => (await api.call<MyStats>("getAifMyStats", {}, user)).json.single;

    const otherBefore = await single("aif-n");
    const before = await single("aif-m");
    expect(before.poolTotal).toBeGreaterThan(0);
    expect(before.answered).toBe(0);
    expect(before.rate).toBeNull();

    const g1 = await api.call<Item>("submitAifSingle", { questionId: QID, answer: wrongChoice }, "aif-m");
    expect(g1.json.correct).toBe(false);
    const wrongOnce = await single("aif-m");
    expect(wrongOnce.answered).toBe(before.answered + 1);
    expect(wrongOnce.correct).toBe(before.correct);
    expect(wrongOnce.wrong[0].questionId).toBe(QID);

    const g2 = await api.call<Item>("submitAifSingle", { questionId: QID, answer: right }, "aif-m");
    expect(g2.json.correct).toBe(true);
    const fixed = await single("aif-m");
    expect(fixed.answered).toBe(wrongOnce.answered + 1);
    expect(fixed.correct).toBe(wrongOnce.correct + 1);
    expect(fixed.wrong.map((w) => w.questionId)).not.toContain(QID);
    // 正解・解説は入らない（正誤の記録だけで集計している）
    expect(JSON.stringify(fixed)).not.toMatch(KEY_FIELDS);

    // 受験（練習）で解いても、1問ずつの記録の数は変わらない
    const started = await start("aif-m");
    expect((await api.call("submitAifAttempt", { sessionId: started.sessionId, answers: "{}" }, "aif-m")).status).toBe(200);
    expect((await single("aif-m")).answered).toBe(fixed.answered);

    // 他人（aif-n）の記録は変わらない（本人の分だけを読む）
    expect(await single("aif-n")).toEqual(otherBefore);
  });
});

describe("同梱の問題", () => {
  it("テストで使う回が、同梱のファイルにある（作り直し忘れに気づくため）", () => {
    expect(getAifSet(PRACTICE)?.questionIds).toHaveLength(10);
    expect(getAifSet(MOCK)?.questionIds).toHaveLength(65);
  });
});
