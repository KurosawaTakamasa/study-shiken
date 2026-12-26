/*
  基本情報の解答画面の操作（getSet・startSession・saveSession・submitAttempt・submitGuestAttempt・
  getUserSession・findInProgressSession）の結合テスト（CF-4）。
  今の apps/fe/tests/integration/authz.test.ts（AWS の sandbox に対して流していたもの）の解答画面の部分と、
  mypage・share-card・streak のテストのうち解答画面の操作に関わる確かめを、D1 に対して流します。

  確かめること：
    1. 採点の前の操作（getSet・startSession）の結果に、正解・解説（answer・aim・expl・choiceNotes・traceTable）が混ざらない
    2. ゲストは、模擬試験の第1〜3回・練習の第1〜5回だけ解ける。それより後の回は、本文も採点も断られる。
       ログインした人は、どの回も解ける（以前の有料セット mock-02 でも確かめる）
    3. ログインが必要な操作は、ゲストからは 401
    4. 他人のセッションは読めず、途中保存・提出もできない（「ない」ときと同じ答え）。本文の userId は無視される
    5. 締め切り（deadline＋猶予）を過ぎた途中保存は断られ、提出は保存済みの解答で採点される
    6. 2回目の提出・同時の提出では、記録が増えない（読んだあとに別の提出が済んだ場合も、SQL の条件で止まる）
    7. 提出で、Attempt・AnswerHistory・セッションの状態・連続学習日数が書かれる
    8. ゲストの採点は何も保存せず、正しく署名されたシェア用のトークンを返す
    9. 正解・問題を直接読む操作（getQuestionKey など）はない
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jstDate } from "../../fe/shared/date";
import { GUEST_LOGIN_REQUIRED_MESSAGE } from "../../fe/shared/guest-access";
import { getExamSet, getKeys } from "../src/lib/fe-content";
import { verifyShareToken } from "../src/lib/share-token";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

const FIRST_SET = "mock-01"; // 模擬試験 第1回（20問・100分）
/** 以前は有料会員だけが解けたセット。サーバーに「有料なら断る」処理が残っていないかを、このセットで確かめる */
const FORMERLY_PAID_SET = "mock-02";
/** ゲストが解けない回（境目のすぐ後の回） */
const LOGIN_ONLY_SETS = ["mock-04", "practice-06"];
const PRACTICE_SET = "practice-01"; // 練習 第1回（5問・時間の制限なし）

/** 正解・解説にだけある項目の名前。採点の前の結果の JSON に、これらが出てきてはいけない */
const KEY_FIELDS = /"(answer|aim|expl|choiceNotes|traceTable)"/;

/** セットの問題の数 */
function countOf(setId: string): number {
  const set = getExamSet(setId);
  if (!set) throw new Error(`${setId} がありません`);
  return set.questionIds.length;
}

/** セットの正解の一覧（テストの答え合わせ用。正解はテストの側だけが知っている） */
function answersOf(setId: string): string[] {
  return getKeys(getExamSet(setId)!.questionIds).map((k) => k.answer);
}

type Started = { sessionId: string; deadline: string | null; startedAt: string; bodies: unknown[] };
type Submitted = {
  attemptId: string;
  late: boolean;
  result: { total: number; correctCount: number; score: number | null; questions: { chosen: string | null }[] };
  keys: { id: string; answer: string }[];
  bodies: unknown[];
  durationSec: number;
};

/** セッションを始める（成功を確かめて、結果を返す） */
async function start(user: string, setId = FIRST_SET, minutes: number | null = 100): Promise<Started> {
  const r = await api.call<Started>("startSession", { setId, minutes }, user);
  expect(r.status).toBe(200);
  return r.json;
}

/** 表の行の数を数える（テストの確かめ用。条件の値は ? で渡す） */
async function count(sql: string, ...params: unknown[]): Promise<number> {
  const row = await api.db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).bind(...params).first<{ n: number }>();
  return row?.n ?? 0;
}

describe("getSet", () => {
  it("ゲストも、ゲストが解ける回の本文を読める（以前の有料セットも）。正解・解説は含まれない", async () => {
    for (const setId of [FIRST_SET, FORMERLY_PAID_SET, PRACTICE_SET]) {
      const r = await api.call<{ id: string; title: string; mode: string; minutes: number | null; bodies: unknown[] }>(
        "getSet",
        { setId },
      );
      expect(r.status).toBe(200);
      expect(r.json.id).toBe(setId);
      expect(r.json.bodies.length).toBe(countOf(setId));
      expect(r.json.minutes).toBe(getExamSet(setId)!.minutes);
      // すべて無料でも「正解と解説はブラウザに先に送らない」ルール（CLAUDE.md）は変わらない
      expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
    }
  });

  for (const setId of LOGIN_ONLY_SETS) {
    it(`${setId}（ログインが必要な回）は、ゲストには本文も採点も断る（ログインすれば読める）`, async () => {
      const r = await api.call<{ error: string }>("getSet", { setId });
      expect(r.status).toBe(403);
      expect(r.json.error).toBe(GUEST_LOGIN_REQUIRED_MESSAGE);
      // 断るときは、本文の一部も返さない
      expect(r.json).toEqual({ error: GUEST_LOGIN_REQUIRED_MESSAGE });

      const g = await api.call<{ error: string }>("submitGuestAttempt", {
        setId,
        answers: Array(countOf(setId)).fill(null),
      });
      expect(g.status).toBe(403);
      expect(g.json).toEqual({ error: GUEST_LOGIN_REQUIRED_MESSAGE });

      const m = await api.call<{ bodies: unknown[] }>("getSet", { setId }, "user-a");
      expect(m.status).toBe(200);
      expect(m.json.bodies.length).toBe(countOf(setId));
      expect(JSON.stringify(m.json)).not.toMatch(KEY_FIELDS);
    });
  }

  it("ないセット・文字でない setId は 404", async () => {
    expect((await api.call("getSet", { setId: "mock-99" })).status).toBe(404);
    expect((await api.call("getSet", { setId: ["mock-01"] }, "user-a")).status).toBe(404);
    // オブジェクトがもともと持っている名前でも、セットとしては見つからない
    expect((await api.call("getSet", { setId: "constructor" })).status).toBe(404);
  });
});

describe("ゲストはログインが必要な操作を呼べない", () => {
  it("startSession・saveSession・submitAttempt・getUserSession・findInProgressSession は 401", async () => {
    expect((await api.call("startSession", { setId: FIRST_SET, minutes: 100 })).status).toBe(401);
    expect((await api.call("saveSession", { sessionId: "x", answers: [], flags: [] })).status).toBe(401);
    expect((await api.call("submitAttempt", { sessionId: "x" })).status).toBe(401);
    expect((await api.call("getUserSession", { sessionId: "x" })).status).toBe(401);
    expect((await api.call("findInProgressSession", { setId: FIRST_SET })).status).toBe(401);
    expect(await count("ExamSession")).toBe(0);
  });
});

describe("startSession", () => {
  it("終了時刻はサーバーの時刻で決まる（本文の deadline・startedAt・userId は無視する）。正解・解説は含まれない", async () => {
    const before = Date.now();
    const r = await api.call<Started & { answers: unknown[]; flags: unknown[]; current: number; minutes: number }>(
      "startSession",
      { setId: FIRST_SET, minutes: 15, deadline: "2999-01-01T00:00:00.000Z", startedAt: "2000-01-01T00:00:00.000Z", userId: "user-z" },
      "user-start",
    );
    expect(r.status).toBe(200);
    const started = Date.parse(r.json.startedAt);
    expect(started).toBeGreaterThanOrEqual(before);
    expect(Date.parse(r.json.deadline!)).toBe(started + 15 * 60 * 1000);
    expect(r.json.minutes).toBe(15);
    expect(r.json.answers).toEqual(Array(20).fill(null));
    expect(r.json.flags).toEqual(Array(20).fill(false));
    expect(r.json.current).toBe(0);
    expect(r.json.bodies.length).toBe(20);
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);

    // 表には、ログインの印の ID で、解答中として入る
    const row = await api.db
      .prepare("SELECT userId, setId, mode, status, deadline, answers FROM ExamSession WHERE id = ?")
      .bind(r.json.sessionId)
      .first();
    expect(row).toMatchObject({ userId: "user-start", setId: FIRST_SET, mode: "mock", status: "in_progress", deadline: r.json.deadline });
    expect(JSON.parse(row!.answers as string)).toEqual(Array(20).fill(null));
    // id は推測されにくい UUID
    expect(r.json.sessionId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("試験時間を省略・null にすると制限なし（deadline は null）", async () => {
    const a = await start("user-start", PRACTICE_SET, null);
    expect(a.deadline).toBeNull();
    const b = await api.call<Started>("startSession", { setId: PRACTICE_SET }, "user-start");
    expect(b.status).toBe(200);
    expect(b.json.deadline).toBeNull();
  });

  it("選択肢にない試験時間・ないセットは断る（表に何も足さない）", async () => {
    const n = await count("ExamSession WHERE userId = ?", "user-start");
    for (const minutes of [7, 0, -15, 99999, "100", 15.5]) {
      const r = await api.call<{ error: string }>("startSession", { setId: FIRST_SET, minutes }, "user-start");
      expect(r.status).toBe(400);
      expect(r.json.error).toBe("試験時間の指定が正しくありません");
    }
    expect((await api.call("startSession", { setId: "mock-99", minutes: 100 }, "user-start")).status).toBe(404);
    expect(await count("ExamSession WHERE userId = ?", "user-start")).toBe(n);
  });
});

describe("ログインした利用者", () => {
  /*
    ログインした人は、どのセットでも startSession → submitAttempt で解けて、結果が記録されることを確かめる。
    以前の有料セット（mock-02）と、ゲストには断る回（mock-04）でも同じように動くことも見る
  */
  for (const setId of [FIRST_SET, FORMERLY_PAID_SET, "mock-04"]) {
    it(`${setId} を解けて、結果が記録される`, async () => {
      const set = await api.call<{ bodies: unknown[] }>("getSet", { setId }, "user-a");
      expect(set.json.bodies.length).toBe(20);
      const started = await start("user-a", setId);
      const r = await api.call<Submitted>(
        "submitAttempt",
        { sessionId: started.sessionId, answers: Array(20).fill("ア") },
        "user-a",
      );
      expect(r.status).toBe(200);
      const attempt = await api.db
        .prepare("SELECT userId, setId, total FROM Attempt WHERE id = ?")
        .bind(r.json.attemptId)
        .first();
      expect(attempt).toEqual({ userId: "user-a", setId, total: 20 });
    });
  }

  it("全部正解すると1000点。採点のあとには、正解・解説（keys）と本文が返る", async () => {
    const started = await start("user-score");
    const answers = answersOf(FIRST_SET);
    const r = await api.call<Submitted>("submitAttempt", { sessionId: started.sessionId, answers }, "user-score");
    expect(r.status).toBe(200);
    expect(r.json.late).toBe(false);
    expect(r.json.result.correctCount).toBe(20);
    expect(r.json.result.score).toBe(1000);
    expect(r.json.keys.map((k) => k.answer)).toEqual(answers);
    expect(r.json.keys[0]).toHaveProperty("aim");
    expect(r.json.bodies.length).toBe(20);
    expect(r.json.durationSec).toBeGreaterThanOrEqual(0);
  });

  it("提出すると、Attempt・問題ごとの AnswerHistory・セッションの状態・連続学習日数が書かれる", async () => {
    const started = await start("user-rec", PRACTICE_SET, null);
    const answers = answersOf(PRACTICE_SET);
    answers[0] = answers[0] === "ア" ? "イ" : "ア"; // 1問だけまちがえる
    const sent = [...answers.slice(0, 4), null]; // 最後の1問は答えない
    const flags = [true, false, false, false, true];
    const r = await api.call<Submitted>(
      "submitAttempt",
      { sessionId: started.sessionId, answers: sent, flags },
      "user-rec",
    );
    expect(r.status).toBe(200);
    expect(r.json.result.correctCount).toBe(3);
    expect(r.json.result.score).toBeNull(); // 練習は点数にしない

    const attempt = await api.db.prepare("SELECT * FROM Attempt WHERE id = ?").bind(r.json.attemptId).first();
    expect(attempt).toMatchObject({ userId: "user-rec", setId: PRACTICE_SET, mode: "practice", correctCount: 3, total: 5, score: null, late: 0 });
    expect(Array.isArray(JSON.parse(attempt!.byCategory as string))).toBe(true);

    const { results: history } = await api.db
      .prepare("SELECT userId, questionId, chosen, correct, overcome, mode FROM AnswerHistory WHERE attemptId = ? ORDER BY rowid")
      .bind(r.json.attemptId)
      .all();
    // 答えなかった問題も「解いた」に数えるので、セットの問題の数だけ書かれる
    expect(history).toHaveLength(5);
    expect(history.map((h) => h.questionId)).toEqual(getExamSet(PRACTICE_SET)!.questionIds);
    expect(history.map((h) => h.chosen)).toEqual(sent);
    expect(history.map((h) => h.correct)).toEqual([0, 1, 1, 1, 0]);
    expect(history.every((h) => h.userId === "user-rec" && h.overcome === 0 && h.mode === "practice")).toBe(true);

    const session = await api.db
      .prepare("SELECT status, answers, flags FROM ExamSession WHERE id = ?")
      .bind(started.sessionId)
      .first<{ status: string; answers: string; flags: string }>();
    expect(session!.status).toBe("submitted");
    expect(JSON.parse(session!.answers)).toEqual(sent);
    expect(JSON.parse(session!.flags)).toEqual(flags);

    const stats = await api.db
      .prepare("SELECT currentStreak, lastStudyDate FROM UserStats WHERE id = ?")
      .bind("user-rec")
      .first();
    expect(stats).toEqual({ currentStreak: 1, lastStudyDate: jstDate(new Date()) });
  });

  it("解答・見直しチェックは、今までどおり JSON の文字列で送っても受け付ける（画面を書き換えるまでの互換）", async () => {
    const started = await start("user-compat", PRACTICE_SET, null);
    const save = await api.call(
      "saveSession",
      { sessionId: started.sessionId, answers: JSON.stringify(["ア", null, null, null, null]), flags: JSON.stringify(Array(5).fill(false)), current: 1 },
      "user-compat",
    );
    expect(save.status).toBe(200);
    const r = await api.call<Submitted>(
      "submitAttempt",
      { sessionId: started.sessionId, answers: JSON.stringify(Array(5).fill("イ")) },
      "user-compat",
    );
    expect(r.status).toBe(200);
    expect(r.json.result.questions.every((q) => q.chosen === "イ")).toBe(true);
  });

  it("解答を省略して提出すると、保存済みの解答で採点する（再開したときの自動提出）", async () => {
    const started = await start("user-omit", PRACTICE_SET, null);
    await api.call(
      "saveSession",
      { sessionId: started.sessionId, answers: ["ウ", "ウ", null, null, null], flags: Array(5).fill(false) },
      "user-omit",
    );
    const r = await api.call<Submitted>("submitAttempt", { sessionId: started.sessionId }, "user-omit");
    expect(r.status).toBe(200);
    expect(r.json.result.questions.map((q) => q.chosen)).toEqual(["ウ", "ウ", null, null, null]);
  });

  it("形の正しくない解答で提出すると 400 で、何も保存しない", async () => {
    const started = await start("user-bad", PRACTICE_SET, null);
    for (const answers of [Array(4).fill("ア"), Array(5).fill("サ"), "not json", { 0: "ア" }]) {
      const r = await api.call("submitAttempt", { sessionId: started.sessionId, answers }, "user-bad");
      expect(r.status).toBe(400);
    }
    const r = await api.call("submitAttempt", { sessionId: started.sessionId, answers: Array(5).fill(null), flags: [true] }, "user-bad");
    expect(r.status).toBe(400);
    expect(await count("Attempt WHERE userId = ?", "user-bad")).toBe(0);
    expect(await count("AnswerHistory WHERE userId = ?", "user-bad")).toBe(0);
    const s = await api.call<{ status: string }>("getUserSession", { sessionId: started.sessionId }, "user-bad");
    expect(s.json.status).toBe("in_progress");
  });

  it("ないセッションへの提出・途中保存は 404", async () => {
    const id = crypto.randomUUID();
    expect((await api.call("submitAttempt", { sessionId: id }, "user-a")).status).toBe(404);
    expect((await api.call("saveSession", { sessionId: id, answers: [], flags: [] }, "user-a")).status).toBe(404);
  });
});

describe("saveSession", () => {
  it("解答・見直しチェック・今の問題の番号を保存し、getUserSession で読める", async () => {
    const started = await start("user-save");
    const answers = ["ア", "イ", ...Array(18).fill(null)];
    const flags = [false, true, ...Array(18).fill(false)];
    const r = await api.call<{ savedAt: string }>(
      "saveSession",
      { sessionId: started.sessionId, answers, flags, current: 2 },
      "user-save",
    );
    expect(r.status).toBe(200);
    expect(Number.isNaN(Date.parse(r.json.savedAt))).toBe(false);

    const s = await api.call("getUserSession", { sessionId: started.sessionId }, "user-save");
    expect(s).toEqual({
      status: 200,
      json: {
        id: started.sessionId,
        setId: FIRST_SET,
        startedAt: started.startedAt,
        deadline: started.deadline,
        answers,
        flags,
        current: 2,
        status: "in_progress",
      },
    });
  });

  it("current を省略すると 0。範囲の外・整数でない番号は 400", async () => {
    const started = await start("user-save");
    const base = { sessionId: started.sessionId, answers: Array(20).fill(null), flags: Array(20).fill(false) };
    expect((await api.call("saveSession", { ...base, current: 5 }, "user-save")).status).toBe(200);
    expect((await api.call("saveSession", base, "user-save")).status).toBe(200);
    const s = await api.call<{ current: number }>("getUserSession", { sessionId: started.sessionId }, "user-save");
    expect(s.json.current).toBe(0);
    for (const current of [20, -1, 1.5, "3"]) {
      const r = await api.call<{ error: string }>("saveSession", { ...base, current }, "user-save");
      expect(r.status).toBe(400);
      expect(r.json.error).toBe("問題番号が正しくありません");
    }
  });

  it("選択肢の範囲の外の解答・長さの違う見直しチェックは 400 で、保存しない", async () => {
    const started = await start("user-save", PRACTICE_SET, null);
    const body = await api.call<{ bodies: { optionCount: number }[] }>("getSet", { setId: PRACTICE_SET }, "user-save");
    const outside = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク", "ケ", "コ"][body.json.bodies[0].optionCount];
    const r = await api.call<{ error: string }>(
      "saveSession",
      { sessionId: started.sessionId, answers: [outside, null, null, null, null], flags: Array(5).fill(false) },
      "user-save",
    );
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch(/範囲/);
    const f = await api.call<{ error: string }>(
      "saveSession",
      { sessionId: started.sessionId, answers: Array(5).fill(null), flags: [true] },
      "user-save",
    );
    expect(f.status).toBe(400);
    expect(f.json.error).toMatch(/見直しチェック/);
    expect((await api.call("saveSession", { sessionId: started.sessionId, flags: Array(5).fill(false) }, "user-save")).status).toBe(400);
    const s = await api.call<{ answers: unknown[] }>("getUserSession", { sessionId: started.sessionId }, "user-save");
    expect(s.json.answers).toEqual(Array(5).fill(null));
  });

  it("提出済みのセッションは保存できない（409）", async () => {
    const started = await start("user-save", PRACTICE_SET, null);
    await api.call("submitAttempt", { sessionId: started.sessionId }, "user-save");
    const r = await api.call<{ error: string }>(
      "saveSession",
      { sessionId: started.sessionId, answers: Array(5).fill("ア"), flags: Array(5).fill(false) },
      "user-save",
    );
    expect(r.status).toBe(409);
    expect(r.json.error).toMatch(/保存できません/);
  });
});

describe("他人のデータ", () => {
  it("他人のセッションは読めず、途中保存・提出もできない（ないときと同じ答え）", async () => {
    // B がセッションを2つ始めて、1つめを提出する
    const first = await start("user-b");
    const second = await start("user-b");
    const res = await api.call<Submitted>("submitAttempt", { sessionId: first.sessionId }, "user-b");
    expect(res.status).toBe(200);

    // A（他人）から読もうとしても null（ないときと同じ）
    for (const s of [first, second]) {
      expect(await api.call("getUserSession", { sessionId: s.sessionId }, "user-other")).toEqual({ status: 200, json: null });
    }
    expect(await api.call("getUserSession", { sessionId: crypto.randomUUID() }, "user-other")).toEqual({ status: 200, json: null });
    // このセットで解答中のセッションを探しても、B のものは出てこない
    expect((await api.call("findInProgressSession", { setId: FIRST_SET }, "user-other")).json).toBeNull();

    // 他人の解答中のセッションに、保存・提出もできない（本文に userId を入れても無視される）
    const answers = Array(20).fill("ア");
    const flags = Array(20).fill(true);
    const save = await api.call<{ error: string }>(
      "saveSession",
      { sessionId: second.sessionId, answers, flags, userId: "user-b" },
      "user-other",
    );
    expect(save.status).toBe(404);
    expect(save.json.error).toMatch(/見つかりません/);
    const submit = await api.call<{ error: string }>(
      "submitAttempt",
      { sessionId: second.sessionId, answers, userId: "user-b" },
      "user-other",
    );
    expect(submit.status).toBe(404);
    expect(submit.json.error).toMatch(/見つかりません/);

    // B のセッションは何も変わっていない。A の記録も作られていない
    const b = await api.call<{ answers: unknown[]; flags: unknown[]; status: string }>(
      "getUserSession",
      { sessionId: second.sessionId },
      "user-b",
    );
    expect(b.json.status).toBe("in_progress");
    expect(b.json.answers).toEqual(Array(20).fill(null));
    expect(b.json.flags).toEqual(Array(20).fill(false));
    expect(await count("Attempt WHERE userId = ?", "user-other")).toBe(0);
    expect(await count("AnswerHistory WHERE userId = ?", "user-other")).toBe(0);
    expect(await count("Attempt WHERE userId = ?", "user-b")).toBe(1);
  });
});

describe("締め切りと2回目の提出", () => {
  it("締め切りを過ぎた途中保存は断り、提出は保存済みの解答で採点する。2回目の提出は拒否する", async () => {
    const started = await start("user-late", FIRST_SET, 15);
    const sessionId = started.sessionId;
    const flags = Array(20).fill(false);

    // 締め切りの前に「全部ア」で途中保存しておく
    const ok = await api.call("saveSession", { sessionId, answers: Array(20).fill("ア"), flags }, "user-late");
    expect(ok.status).toBe(200);

    // 終了時刻を1分前に書き換える（猶予30秒も過ぎた状態を作る）
    await api.db
      .prepare("UPDATE ExamSession SET deadline = ? WHERE id = ?")
      .bind(new Date(Date.now() - 60_000).toISOString(), sessionId)
      .run();

    // 締め切りのあとの途中保存は断られる
    const late = await api.call<{ error: string }>(
      "saveSession",
      { sessionId, answers: Array(20).fill("イ"), flags },
      "user-late",
    );
    expect(late.status).toBe(409);
    expect(late.json.error).toMatch(/保存できません/);

    // 締め切りのあとに「全部イ」で提出しても、保存済みの「全部ア」で採点される
    const r = await api.call<Submitted>(
      "submitAttempt",
      { sessionId, answers: Array(20).fill("イ"), flags: Array(20).fill(true) },
      "user-late",
    );
    expect(r.status).toBe(200);
    expect(r.json.late).toBe(true);
    expect(r.json.result.questions.every((q) => q.chosen === "ア")).toBe(true);
    // 締め切りのあとの見直しチェックも保存しない。かかった時間は試験時間（15分）を超えない
    const row = await api.db.prepare("SELECT flags FROM ExamSession WHERE id = ?").bind(sessionId).first<{ flags: string }>();
    expect(JSON.parse(row!.flags)).toEqual(flags);
    expect(r.json.durationSec).toBeLessThanOrEqual(15 * 60);
    const attempt = await api.db.prepare("SELECT late FROM Attempt WHERE id = ?").bind(r.json.attemptId).first();
    expect(attempt).toEqual({ late: 1 });

    // 2回目の提出は拒否され、記録は増えない
    const again = await api.call<{ error: string }>("submitAttempt", { sessionId }, "user-late");
    expect(again.status).toBe(409);
    expect(again.json.error).toMatch(/提出済み/);
    expect(await count("Attempt WHERE userId = ?", "user-late")).toBe(1);
    expect(await count("AnswerHistory WHERE userId = ?", "user-late")).toBe(20);
  });

  it("同時に2回提出しても、成功するのは1回だけで、記録は1回分しか増えない", async () => {
    const started = await start("user-race");
    const body = { sessionId: started.sessionId, answers: Array(20).fill("ア") };
    const results = await Promise.all([
      api.call("submitAttempt", body, "user-race"),
      api.call("submitAttempt", body, "user-race"),
      api.call("submitAttempt", body, "user-race"),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await count("Attempt WHERE userId = ?", "user-race")).toBe(1);
    expect(await count("AnswerHistory WHERE userId = ?", "user-race")).toBe(20);
  });

  /*
    上の「同時に3回」は、手元の D1 が1つずつ順に処理するため、ほとんどの場合、2回目は decideSubmission
    （読んだ時点で提出済み）で止まります。そこで、ここでは「読んだあと・batch の前」に別の提出が済んだ状態を
    わざと作り、batch の条件（WHERE … status = 'in_progress'）そのものが2回目を止めることを確かめます。
    やり方：操作が使う env.DB を、batch の直前に「セッションを提出済みにする」ものに一時的に差しかえる
    （Proxy ＝ 元のものの手前に置き、一部の呼び出しだけを横取りするしくみ）。
  */
  it("読んだあとに別の提出が済んでいても、batch の条件で止まり、何も足されない（409）", async () => {
    const started = await start("user-race2", PRACTICE_SET, null);
    const original = api.env.DB;
    api.env.DB = new Proxy(original, {
      get(target, prop) {
        if (prop === "batch") {
          return async (stmts: D1PreparedStatement[]) => {
            await target
              .prepare("UPDATE ExamSession SET status = 'submitted' WHERE id = ?")
              .bind(started.sessionId)
              .run();
            return target.batch(stmts);
          };
        }
        const v = Reflect.get(target, prop) as unknown;
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    try {
      const r = await api.call<{ error: string }>(
        "submitAttempt",
        { sessionId: started.sessionId, answers: Array(5).fill("ア") },
        "user-race2",
      );
      expect(r.status).toBe(409);
      expect(r.json.error).toMatch(/提出済み/);
    } finally {
      api.env.DB = original;
    }
    expect(await count("Attempt WHERE userId = ?", "user-race2")).toBe(0);
    expect(await count("AnswerHistory WHERE userId = ?", "user-race2")).toBe(0);
    // 解答も書きかわっていない。断ったので、連続学習日数も記録しない
    const row = await api.db.prepare("SELECT answers FROM ExamSession WHERE id = ?").bind(started.sessionId).first<{ answers: string }>();
    expect(JSON.parse(row!.answers)).toEqual(Array(5).fill(null));
    expect(await count("UserStats WHERE id = ?", "user-race2")).toBe(0);
  });

  it("途中保存でも、読んだあとに提出が済んでいたら、UPDATE の条件で止まり、書きかえない（409）", async () => {
    const started = await start("user-race3", PRACTICE_SET, null);
    const original = api.env.DB;
    api.env.DB = new Proxy(original, {
      get(target, prop) {
        if (prop === "prepare") {
          return (sql: string) => {
            const stmt = target.prepare(sql);
            if (!sql.startsWith("UPDATE ExamSession SET answers")) return stmt;
            // 途中保存の UPDATE を実行する直前に、別のタブから提出が済んだことにする
            return {
              bind: (...args: unknown[]) => {
                const bound = stmt.bind(...args);
                return {
                  run: async () => {
                    await target
                      .prepare("UPDATE ExamSession SET status = 'submitted' WHERE id = ?")
                      .bind(started.sessionId)
                      .run();
                    return bound.run();
                  },
                };
              },
            };
          };
        }
        const v = Reflect.get(target, prop) as unknown;
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    try {
      const r = await api.call<{ error: string }>(
        "saveSession",
        { sessionId: started.sessionId, answers: Array(5).fill("ア"), flags: Array(5).fill(true) },
        "user-race3",
      );
      expect(r.status).toBe(409);
      expect(r.json.error).toMatch(/保存できません/);
    } finally {
      api.env.DB = original;
    }
    const row = await api.db
      .prepare("SELECT answers, flags FROM ExamSession WHERE id = ?")
      .bind(started.sessionId)
      .first<{ answers: string; flags: string }>();
    expect(JSON.parse(row!.answers)).toEqual(Array(5).fill(null));
    expect(JSON.parse(row!.flags)).toEqual(Array(5).fill(false));
  });
});

describe("正解・問題を直接読む操作はない", () => {
  /*
    今の AppSync では、Question・QuestionKey の API を作らず、ExamSet の書き込みの API もないことを確かめていました
    （authz.test.ts）。新しい API でも、そのような操作がないこと（404）を確かめます。
  */
  for (const op of ["getQuestion", "getQuestionKey", "listQuestionKeys", "createExamSet"]) {
    it(`${op} はない（404）`, async () => {
      const r = await api.call<{ error: string }>(op, { id: "alg-0001" }, "user-a");
      expect(r.status).toBe(404);
      expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
    });
  }
});

describe("getUserSession・findInProgressSession", () => {
  it("findInProgressSession は、このセットで解答中の本人のセッションのうち、いちばん新しいものを返す", async () => {
    expect((await api.call("findInProgressSession", { setId: "mock-05" }, "user-find")).json).toBeNull();

    const older = await start("user-find", "mock-05");
    const newer = await start("user-find", "mock-05");
    // 始めた時刻をはっきり分ける（同じミリ秒に始まることがあるため）
    await api.db
      .prepare("UPDATE ExamSession SET startedAt = ? WHERE id = ?")
      .bind("2026-01-01T00:00:00.000Z", older.sessionId)
      .run();
    await start("user-find", "mock-06"); // 別のセットは関係ない

    expect(await api.call("findInProgressSession", { setId: "mock-05" }, "user-find")).toEqual({
      status: 200,
      json: { id: newer.sessionId },
    });

    // 新しい方を提出すると、古い方（まだ解答中）が返る。両方提出すると null
    await api.call("submitAttempt", { sessionId: newer.sessionId }, "user-find");
    expect((await api.call("findInProgressSession", { setId: "mock-05" }, "user-find")).json).toEqual({ id: older.sessionId });
    await api.call("submitAttempt", { sessionId: older.sessionId }, "user-find");
    expect((await api.call("findInProgressSession", { setId: "mock-05" }, "user-find")).json).toBeNull();
  });

  it("findInProgressSession の setId が文字でなければ 400", async () => {
    expect((await api.call("findInProgressSession", {}, "user-find")).status).toBe(400);
    expect((await api.call("findInProgressSession", { setId: 1 }, "user-find")).status).toBe(400);
  });

  it("getUserSession は、提出済みのセッションも読める（status が submitted）。sessionId が文字でなければ null", async () => {
    const started = await start("user-find", PRACTICE_SET, null);
    await api.call("submitAttempt", { sessionId: started.sessionId, answers: Array(5).fill("エ") }, "user-find");
    const s = await api.call<{ status: string; answers: unknown[]; deadline: null }>(
      "getUserSession",
      { sessionId: started.sessionId },
      "user-find",
    );
    expect(s.json).toMatchObject({ status: "submitted", answers: Array(5).fill("エ"), deadline: null });
    expect((await api.call("getUserSession", { sessionId: 123 }, "user-find")).json).toBeNull();
    expect((await api.call("getUserSession", {}, "user-find")).json).toBeNull();
  });
});

describe("submitGuestAttempt", () => {
  type GuestGraded = {
    setId: string;
    result: { mode: string; score: number | null; correctCount: number; total: number; questions: unknown[] };
    keys: unknown[];
    bodies: unknown[];
    durationSec: number;
    submittedAt: string;
    shareToken: string;
  };

  it("ゲストの解答を採点して、正解・解説と、署名つきのシェア用トークンを返す。何も保存しない", async () => {
    const tables = ["ExamSession", "Attempt", "AnswerHistory", "UserStats"];
    const before = await Promise.all(tables.map((t) => count(t)));

    const answers = answersOf(FIRST_SET);
    const r = await api.call<GuestGraded>("submitGuestAttempt", { setId: FIRST_SET, answers, durationSec: 600 });
    expect(r.status).toBe(200);
    expect(r.json.setId).toBe(FIRST_SET);
    expect(r.json.result.score).toBe(1000);
    expect(r.json.result.questions).toHaveLength(20);
    expect(r.json.keys).toHaveLength(20);
    expect(r.json.bodies).toHaveLength(20);
    expect(r.json.durationSec).toBe(600);

    // トークンは、テスト用の鍵で正しく署名され、採点した数値が入っている
    const v = verifyShareToken(r.json.shareToken, api.env.SHARE_TOKEN_SECRET, new Date());
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.payload).toMatchObject({ setId: FIRST_SET, mode: "mock", score: 1000, correctCount: 20, total: 20 });
    }
    // 別の鍵では確かめられない（偽のトークンは作れない）
    expect(verifyShareToken(r.json.shareToken, "another-secret-0123456789", new Date()).ok).toBe(false);

    expect(await Promise.all(tables.map((t) => count(t)))).toEqual(before);
  });

  it("以前の有料セットも、ゲストから採点できる。解答は JSON の文字列でも受け付ける", async () => {
    const r = await api.call<GuestGraded>("submitGuestAttempt", {
      setId: FORMERLY_PAID_SET,
      answers: JSON.stringify(Array(20).fill(null)),
    });
    expect(r.status).toBe(200);
    expect(r.json.result.questions).toHaveLength(20);
    expect(r.json.keys).toHaveLength(20);
    expect(r.json.durationSec).toBe(0); // 省略なら 0
  });

  it("かかった時間は、数でなければ 0、極端な値は1日まで、小数は整数にする", async () => {
    const answers = Array(5).fill(null);
    const call = async (durationSec: unknown) =>
      (await api.call<GuestGraded>("submitGuestAttempt", { setId: PRACTICE_SET, answers, durationSec })).json.durationSec;
    expect(await call("abc")).toBe(0);
    expect(await call(-5)).toBe(0);
    expect(await call(9_999_999)).toBe(86_400);
    expect(await call(12.6)).toBe(13);
  });

  it("ログインした人は、ゲストが解けない回も採点できる（保存はしない）", async () => {
    const before = await count("Attempt");
    const r = await api.call<GuestGraded>("submitGuestAttempt", { setId: "mock-04", answers: Array(20).fill(null) }, "user-a");
    expect(r.status).toBe(200);
    expect(await count("Attempt")).toBe(before);
  });

  it("形の正しくない解答・ないセットは断る", async () => {
    expect((await api.call("submitGuestAttempt", { setId: FIRST_SET, answers: Array(19).fill(null) })).status).toBe(400);
    expect((await api.call("submitGuestAttempt", { setId: FIRST_SET })).status).toBe(400);
    expect((await api.call("submitGuestAttempt", { setId: "mock-99", answers: [] })).status).toBe(404);
  });
});

it("開始時の本文を省略し、本人のセッションと問題本文をまとめて返せる", async () => {
  const started = await api.call<Started>("startSession", {
    setId: FIRST_SET, minutes: 100, includeBodies: false,
  }, "user-fast");
  expect(started.status).toBe(200);
  expect(started.json).not.toHaveProperty("bodies");
  const params = { sessionId: started.json.sessionId, includeSet: true };
  expect((await api.call("getUserSession", params)).status).toBe(401);
  expect((await api.call("getUserSession", params, "other-fast")).json).toBeNull();
  const res = await api.call<{ set: unknown }>("getUserSession", params, "user-fast");
  expect(res.json.set).toEqual((await api.call("getSet", { setId: FIRST_SET }, "user-fast")).json);
});
