/*
  AWS 認定（CLF・SAA）の操作（startCertSession・saveCertSession・submitCertAttempt・getCertResume・getCertReview・
  getCertSingle・submitCertSingle・getCertMyStats）の結合テスト（CF-5）。
  今の CLF・SAA の Lambda には sandbox 向けの結合テストがないので、AWS AI の今のテスト
  （apps/fe/tests/integration/aif.test.ts）が確かめていることを、CLF・SAA の両方で、D1 に対して確かめます。
  加えて、試験の取り違え（CLF のセッションを SAA として提出する、など）を断ることを確かめます。

  確かめること（AWS AI のテストの番号に対応）：
    1. ゲスト（ログインしていない人）は、どの操作も使えない（401）
    2. 採点の前の操作（start・resume・single）の結果に、正解・解説（answer・explanation・expl・choiceNotes）が混ざらない
    3. 提出すると、サーバーで採点し、CertAttempt・CertAnswerHistory・セッションの状態・連続学習日数が書かれる。
       基本情報（Attempt）・AWS AI（AifAttempt）の表には入らない
    4. 他人のセッションには、途中保存も提出もできない（「ない」ときと同じ答え）。本文の userId は無視される。
       マイページには本人の記録だけが出る
    5. 締め切りを過ぎた途中保存は断られ、提出は保存済みの解答で採点される。2回目・同時の提出では記録が増えない
    6. 存在しない回・知らない試験は断る
    7. 続きから再開：本人の、締め切り前の解答中のセッションだけが返る
    8. 見直し：本人の受験だけ
    9. 1問ずつのモード：問題文だけが返り、採点すると記録が残る。分野・出し方の指定を確かめる
   10. マイページの「1問ずつの記録」：間違えると一覧に入り、正解すると消える。本人の分だけ
   11. 試験の取り違え：CLF の操作に SAA の回・問題・セッション・受験を渡しても見つからない。記録も試験ごとに分かれる
*/

import type { ExamId } from "@study-shiken/cert-core/exam-spec";
import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jstDate } from "../../fe/shared/date";
import { getCertQuestion } from "../src/lib/cert";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 正解・解説にだけある項目の名前。採点の前の結果の JSON に、これらが出てきてはいけない */
const KEY_FIELDS = /"(answer|explanation|expl|choiceNotes)"/;

/** 8つの操作と、それぞれの最小の引数（ゲストの確かめに使う） */
const OPS: [string, Record<string, unknown>][] = [
  ["startCertSession", { exam: "clf", setId: "clf-p1-01" }],
  ["saveCertSession", { exam: "clf", sessionId: "x", answers: {} }],
  ["submitCertAttempt", { exam: "clf", sessionId: "x" }],
  ["getCertResume", { exam: "clf", setId: "clf-p1-01" }],
  ["getCertReview", { exam: "clf", attemptId: "x" }],
  ["getCertSingle", { exam: "clf" }],
  ["submitCertSingle", { exam: "clf", questionId: "clf-0001", answer: ["A"] }],
  ["getCertMyStats", { exam: "clf" }],
];

type Q = { id: string; domain: number; choices: string[]; answerCount: number };
type Started = { sessionId: string; exam: string; startedAt: string; minutes: number | null; deadline: string | null; questions: Q[] };
type Item = { id: string; correct: boolean; selected: string[]; answer: string[]; explanation: string };
type Submitted = {
  attemptId: string;
  exam: string;
  late: boolean;
  setId: string;
  correct: number;
  total: number;
  rate: number;
  passed: boolean;
  byDomain: { domain: number; correct: number; total: number; rate: number }[];
  items: Item[];
};
type Single = { answered: number; correct: number; rate: number | null; poolTotal: number; wrong: { questionId: string }[] };
type MyStats = { exam: string; attemptCount: number; history: { id: string }[]; streak: { current: number }; single: Single };

/** どの問題にも、先頭から決められた数だけ選んだ解答を作る（"A" や "A","B"） */
const firstChoices = (qs: Q[]) =>
  Object.fromEntries(qs.map((q) => [q.id, ["A", "B", "C", "D", "E"].slice(0, q.answerCount)]));

/** 表の行の数を数える（テストの確かめ用。条件の値は ? で渡す） */
async function count(sql: string, ...params: unknown[]): Promise<number> {
  const row = await api.db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).bind(...params).first<{ n: number }>();
  return row?.n ?? 0;
}

describe("ゲスト", () => {
  it("AWS 認定の操作はどれも使えない（401）", async () => {
    for (const [op, body] of OPS) {
      const r = await api.call<{ error: string }>(op, body);
      expect(r.status, op).toBe(401);
    }
    expect(await count("CertSession")).toBe(0);
  });
});

describe("入力の確かめ", () => {
  it("知らない試験・試験の指定のないときは 400", async () => {
    for (const [op, body] of OPS) {
      for (const exam of ["aif", "CLF", undefined, 1]) {
        const r = await api.call<{ error: string }>(op, { ...body, exam }, "check-user");
        expect(r.status, `${op} ${String(exam)}`).toBe(400);
        expect(r.json.error).toMatch(/試験の指定/);
      }
    }
  });
});

/*
  CLF と SAA の両方で、同じことを確かめる（describe.each ＝ 同じテストを、値を変えてくり返す書き方）。
  利用者の ID は試験ごとに分け、ほかの試験のテストの記録が混ざらないようにする
*/
describe.each(["clf", "saa"] as const)("%s", (exam: ExamId) => {
  const spec = getExamSpec(exam);
  const PRACTICE = `${exam}-p1-01`; // 分野1の練習 第1回（10問・時間なし）
  const MOCK = `${exam}-mock-02`; //   模擬試験 第2回（65問・CLF 90分・SAA 130分）
  const member = `${exam}-member`;
  const other = `${exam}-other`;

  /** セッションを始める（成功を確かめて、結果を返す） */
  async function start(user: string, setId = PRACTICE): Promise<Started> {
    const r = await api.call<Started>("startCertSession", { exam, setId }, user);
    expect(r.status).toBe(200);
    return r.json;
  }

  /** マイページを読む */
  async function myStats(user: string): Promise<MyStats> {
    const r = await api.call<MyStats>("getCertMyStats", { exam }, user);
    expect(r.status).toBe(200);
    return r.json;
  }

  describe("ログインした人", () => {
    it("始めると問題文だけが返り、提出するとサーバーで採点して、AWS 認定の表にだけ記録が残る", async () => {
      const started = await start(member);
      expect(started.exam).toBe(exam);
      expect(started.questions).toHaveLength(10);
      expect(started.deadline).toBeNull(); // 練習は時間なし
      expect(started.minutes).toBeNull();
      // 正解・解説が入っていない
      expect(JSON.stringify(started)).not.toMatch(KEY_FIELDS);
      // 表には、本人の・この試験の・解答中のセッションができる
      const row = await api.db
        .prepare("SELECT exam, userId, setId, status, answers FROM CertSession WHERE id = ?")
        .bind(started.sessionId)
        .first();
      expect(row).toMatchObject({ exam, userId: member, setId: PRACTICE, status: "in_progress", answers: "{}" });

      const answers = firstChoices(started.questions);
      const saved = await api.call<{ savedAt: string }>("saveCertSession", { exam, sessionId: started.sessionId, answers }, member);
      expect(saved.status).toBe(200);
      expect(typeof saved.json.savedAt).toBe("string");

      const r = await api.call<Submitted>("submitCertAttempt", { exam, sessionId: started.sessionId, answers }, member);
      expect(r.status).toBe(200);
      const res = r.json;
      expect(res.exam).toBe(exam);
      expect(res.total).toBe(10);
      expect(res.late).toBe(false);
      expect(res.items).toHaveLength(10);
      expect(res.items.every((i) => i.explanation.length > 0 && i.answer.length > 0)).toBe(true);
      expect(res.correct).toBe(res.items.filter((i) => i.correct).length);
      expect(res.passed).toBe(res.rate >= spec.passRate);

      // 受験の結果と、問題ごとの記録（10問分）。どちらも試験の ID つき
      const attempt = await api.db
        .prepare("SELECT exam, userId, setId, mode, total, correctCount, late, byDomain FROM CertAttempt WHERE id = ?")
        .bind(res.attemptId)
        .first<{ byDomain: string }>();
      expect(attempt).toMatchObject({ exam, userId: member, setId: PRACTICE, mode: "practice", total: 10, correctCount: res.correct, late: 0 });
      // 表の分野別の成績には、正答率（rate）を入れない（今の Lambda と同じ）
      expect(JSON.parse(attempt!.byDomain)).toEqual(res.byDomain.map(({ domain, correct, total }) => ({ domain, correct, total })));
      expect(await count("CertAnswerHistory WHERE attemptId = ? AND exam = ? AND userId = ?", res.attemptId, exam, member)).toBe(10);
      // セッションは提出済みになり、採点に使った解答が残る
      const after = await api.db.prepare("SELECT status, answers FROM CertSession WHERE id = ?").bind(started.sessionId).first<{ status: string; answers: string }>();
      expect(after?.status).toBe("submitted");
      expect(JSON.parse(after!.answers)).toEqual(answers);
      // 基本情報・AWS AI の表には入らない
      expect(await count("Attempt WHERE id = ?", res.attemptId)).toBe(0);
      expect(await count("AifAttempt WHERE id = ?", res.attemptId)).toBe(0);
      // 連続学習日数が今日の日付で書かれる
      const stats = await api.db.prepare("SELECT lastStudyDate, currentStreak FROM UserStats WHERE id = ?").bind(member).first();
      expect(stats).toMatchObject({ lastStudyDate: jstDate(new Date()), currentStreak: 1 });

      // マイページに、この受験が出る
      const my = await myStats(member);
      expect(my.exam).toBe(exam);
      expect(my.history.some((h) => h.id === res.attemptId)).toBe(true);
      expect(my.streak.current).toBeGreaterThanOrEqual(1);
      expect(JSON.stringify(my)).not.toMatch(KEY_FIELDS);
    });

    it("解答は JSON の文字列で届いても受け付ける（今の画面との互換）。出題していない問題・形の違う解答は捨てる", async () => {
      const started = await start(member);
      const q0 = started.questions[0];
      const sent = { [q0.id]: ["A"], "not-in-set": ["A"], [started.questions[1].id]: ["Z"] };
      const r = await api.call("saveCertSession", { exam, sessionId: started.sessionId, answers: JSON.stringify(sent) }, member);
      expect(r.status).toBe(200);
      const row = await api.db.prepare("SELECT answers FROM CertSession WHERE id = ?").bind(started.sessionId).first<{ answers: string }>();
      expect(JSON.parse(row!.answers)).toEqual({ [q0.id]: ["A"] });

      const s = await api.call<Submitted>("submitCertAttempt", { exam, sessionId: started.sessionId, answers: JSON.stringify(sent) }, member);
      expect(s.status).toBe(200);
      expect(s.json.items.find((i) => i.id === q0.id)?.selected).toEqual(["A"]);
      expect(s.json.items.filter((i) => i.selected.length > 0)).toHaveLength(1);
    });

    it("途中保存の解答を省くと 400 で、それまでの解答は消えない。提出で解答を省くと、途中保存の解答で採点する", async () => {
      const started = await start(member);
      const answers = firstChoices(started.questions);
      expect((await api.call("saveCertSession", { exam, sessionId: started.sessionId, answers }, member)).status).toBe(200);

      // answers を省いた途中保存は断る（今の AppSync でも必須の引数。省いて {} で上書きさせない）
      for (const body of [{ exam, sessionId: started.sessionId }, { exam, sessionId: started.sessionId, answers: null }]) {
        const r = await api.call<{ error: string }>("saveCertSession", body, member);
        expect(r.status).toBe(400);
        expect(r.json.error).toMatch(/解答の指定/);
      }
      const row = await api.db.prepare("SELECT answers FROM CertSession WHERE id = ?").bind(started.sessionId).first<{ answers: string }>();
      expect(JSON.parse(row!.answers)).toEqual(answers);

      // 提出で answers を省くと、途中保存の解答で採点する（再開したときの自動提出）。締め切りの前なので late ではない
      const s = await api.call<Submitted>("submitCertAttempt", { exam, sessionId: started.sessionId }, member);
      expect(s.status).toBe(200);
      expect(s.json.late).toBe(false);
      expect(s.json.items.every((i) => JSON.stringify(i.selected) === JSON.stringify(answers[i.id]))).toBe(true);
    });

    it("模擬試験も始められ、時間はサーバーが回のデータで決める（本文の deadline・minutes は使わない）", async () => {
      const r = await api.call<Started>(
        "startCertSession",
        { exam, setId: MOCK, minutes: 9999, deadline: "2999-01-01T00:00:00.000Z" },
        member,
      );
      expect(r.status).toBe(200);
      expect(r.json.questions).toHaveLength(65);
      expect(r.json.minutes).toBe(spec.mock.minutes);
      expect(Date.parse(r.json.deadline!) - Date.parse(r.json.startedAt)).toBe(spec.mock.minutes * 60_000);
      expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
    });

    it("存在しない回は始められない（404）", async () => {
      for (const setId of ["mock-01", `${exam}-mock-99`, undefined, 1]) {
        const r = await api.call<{ error: string }>("startCertSession", { exam, setId }, member);
        expect(r.status).toBe(404);
        expect(r.json.error).toMatch(/回が見つかりません/);
      }
    });
  });

  describe("他人のデータ", () => {
    it("他人のセッションには途中保存も提出もできず（ないときと同じ 404）、本文の userId も使われない", async () => {
      const started = await start(member);
      const missing = await api.call<{ error: string }>("saveCertSession", { exam, sessionId: "no-such-id", answers: {} }, other);

      const save = await api.call<{ error: string }>(
        "saveCertSession",
        { exam, sessionId: started.sessionId, answers: firstChoices(started.questions), userId: member },
        other,
      );
      expect(save.status).toBe(404);
      expect(save.json).toEqual(missing.json); // 「ない」と「他人のもの」は同じ答え
      const submit = await api.call<{ error: string }>("submitCertAttempt", { exam, sessionId: started.sessionId, userId: member }, other);
      const submitMissing = await api.call<{ error: string }>("submitCertAttempt", { exam, sessionId: "no-such-id" }, other);
      expect(submit.status).toBe(404);
      expect(submit.json.error).toMatch(/見つかりません/);
      expect(submit.json).toEqual(submitMissing.json); // 提出でも「ない」と「他人のもの」は同じ答え

      // 何も書き換わっていない
      const row = await api.db.prepare("SELECT status, answers FROM CertSession WHERE id = ?").bind(started.sessionId).first();
      expect(row).toMatchObject({ status: "in_progress", answers: "{}" });
      expect(await count("CertAttempt WHERE userId = ?", other)).toBe(0);
    });

    it("マイページには本人の記録だけが出る", async () => {
      const mine = await myStats(member);
      const theirs = await myStats(other);
      expect(mine.attemptCount).toBeGreaterThan(0);
      expect(theirs.attemptCount).toBe(0);
      for (const h of mine.history) {
        const row = await api.db.prepare("SELECT userId, exam FROM CertAttempt WHERE id = ?").bind(h.id).first();
        expect(row).toEqual({ userId: member, exam });
      }
    });
  });

  describe("締め切りと2回目の提出", () => {
    it("締め切りを過ぎて届いた解答は使わず、途中保存の解答で採点する。2回目の提出は拒否し、記録も増えない", async () => {
      const started = await start(member, MOCK);
      const saved = firstChoices(started.questions);
      expect((await api.call("saveCertSession", { exam, sessionId: started.sessionId, answers: saved }, member)).status).toBe(200);

      // 終了時刻を1分前に書き換える（猶予30秒も過ぎた状態を作る）
      await api.db
        .prepare("UPDATE CertSession SET deadline = ? WHERE id = ?")
        .bind(new Date(Date.now() - 60_000).toISOString(), started.sessionId)
        .run();

      // 締め切りを過ぎたセッションは、続きから再開できない（時間を延ばせないように）
      const resume = await api.call<{ sessionId?: string } | null>("getCertResume", { exam, setId: MOCK }, member);
      expect(resume.status).toBe(200);
      expect(resume.json?.sessionId).not.toBe(started.sessionId);

      // 締め切りのあとの途中保存は断られる
      const late = await api.call<{ error: string }>("saveCertSession", { exam, sessionId: started.sessionId, answers: {} }, member);
      expect(late.status).toBe(409);
      expect(late.json.error).toMatch(/保存できません/);

      // 締め切りのあとに「何も選ばない」で提出しても、途中保存の解答で採点される
      const res = await api.call<Submitted>("submitCertAttempt", { exam, sessionId: started.sessionId, answers: {} }, member);
      expect(res.status).toBe(200);
      expect(res.json.late).toBe(true);
      expect(res.json.items.every((i) => JSON.stringify(i.selected) === JSON.stringify(saved[i.id]))).toBe(true);
      const attempt = await api.db.prepare("SELECT late FROM CertAttempt WHERE id = ?").bind(res.json.attemptId).first();
      expect(attempt).toEqual({ late: 1 });

      // 2回目の提出は拒否され、記録は増えない
      const before = await count("CertAttempt WHERE userId = ?", member);
      const again = await api.call<{ error: string }>("submitCertAttempt", { exam, sessionId: started.sessionId }, member);
      expect(again.status).toBe(409);
      expect(again.json.error).toMatch(/提出済み/);
      expect(await count("CertAttempt WHERE userId = ?", member)).toBe(before);
      // 提出済みのセッションには途中保存もできない
      expect((await api.call("saveCertSession", { exam, sessionId: started.sessionId, answers: {} }, member)).status).toBe(409);
    });

    it("同時に2回提出しても、受験の記録は1つだけ（片方は 409）", async () => {
      const started = await start(member);
      const answers = firstChoices(started.questions);
      const before = await count("CertAttempt WHERE userId = ?", member);
      const [a, b] = await Promise.all([
        api.call("submitCertAttempt", { exam, sessionId: started.sessionId, answers }, member),
        api.call("submitCertAttempt", { exam, sessionId: started.sessionId, answers }, member),
      ]);
      expect([a.status, b.status].sort()).toEqual([200, 409]);
      expect(await count("CertAttempt WHERE userId = ?", member)).toBe(before + 1);
    });

    /*
      上の同時の提出は、多くの場合、2回目の最初の読み込み（読んだ時点で提出済み）で止まります。
      そこで「読んだあと・batch の前」に別の提出が済んだ状態をわざと作り、batch の条件
      （WHERE … status = 'in_progress'）そのものが2回目を止めることを確かめます（tests/fe-exam.test.ts と同じやり方）。
      操作が使う env.DB を、batch の直前に「セッションを提出済みにする」ものに一時的に差しかえる
      （Proxy ＝ 元のものの手前に置き、一部の呼び出しだけを横取りするしくみ）。
    */
    it("読んだあとに別の提出が済んでいても、batch の条件で止まり、何も足されない（409）", async () => {
      const started = await start(member);
      const original = api.env.DB;
      api.env.DB = new Proxy(original, {
        get(target, prop) {
          if (prop === "batch") {
            return async (stmts: D1PreparedStatement[]) => {
              await target.prepare("UPDATE CertSession SET status = 'submitted' WHERE id = ?").bind(started.sessionId).run();
              return target.batch(stmts);
            };
          }
          const v = Reflect.get(target, prop) as unknown;
          return typeof v === "function" ? v.bind(target) : v;
        },
      });
      const attempts = await count("CertAttempt WHERE userId = ?", member);
      const history = await count("CertAnswerHistory WHERE userId = ?", member);
      try {
        const r = await api.call<{ error: string }>(
          "submitCertAttempt",
          { exam, sessionId: started.sessionId, answers: firstChoices(started.questions) },
          member,
        );
        expect(r.status).toBe(409);
        expect(r.json.error).toMatch(/提出済み/);
      } finally {
        api.env.DB = original;
      }
      expect(await count("CertAttempt WHERE userId = ?", member)).toBe(attempts);
      expect(await count("CertAnswerHistory WHERE userId = ?", member)).toBe(history);
      // 割り込んだ提出が書いた answers（{}）のまま。2回目の解答で上書きされていない
      const row = await api.db.prepare("SELECT answers FROM CertSession WHERE id = ?").bind(started.sessionId).first();
      expect(row).toEqual({ answers: "{}" });
    });

    /*
      途中保存も同じように、「読んだあと・UPDATE の前」に提出が済んだ状態をわざと作り、
      UPDATE の条件（status = 'in_progress'）が書きかえを止めることを確かめる（tests/fe-exam.test.ts と同じやり方）。
      途中保存の UPDATE の文を prepare したときだけ、run の直前にセッションを提出済みにする。
    */
    it("途中保存でも、読んだあとに提出が済んでいたら、UPDATE の条件で止まり、書きかえない（409）", async () => {
      const started = await start(member);
      const original = api.env.DB;
      api.env.DB = new Proxy(original, {
        get(target, prop) {
          if (prop === "prepare") {
            return (sql: string) => {
              const stmt = target.prepare(sql);
              if (!sql.startsWith("UPDATE CertSession SET answers")) return stmt;
              return {
                bind: (...args: unknown[]) => {
                  const bound = stmt.bind(...args);
                  return {
                    run: async () => {
                      await target.prepare("UPDATE CertSession SET status = 'submitted' WHERE id = ?").bind(started.sessionId).run();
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
          "saveCertSession",
          { exam, sessionId: started.sessionId, answers: firstChoices(started.questions) },
          member,
        );
        expect(r.status).toBe(409);
        expect(r.json.error).toMatch(/保存できません/);
      } finally {
        api.env.DB = original;
      }
      const row = await api.db.prepare("SELECT answers FROM CertSession WHERE id = ?").bind(started.sessionId).first();
      expect(row).toEqual({ answers: "{}" });
    });
  });

  describe("続きから再開", () => {
    it("途中保存した本人のセッションが、途中の解答つきで返る。提出したあとは返らない。他人には返らない", async () => {
      const started = await start(member);
      const q0 = started.questions[0];
      const partial = { [q0.id]: firstChoices([q0])[q0.id] };
      expect((await api.call("saveCertSession", { exam, sessionId: started.sessionId, answers: partial }, member)).status).toBe(200);

      const resume = await api.call<{ sessionId: string; answers: unknown; questions: Q[]; deadline: null; minutes: null }>(
        "getCertResume",
        { exam, setId: PRACTICE },
        member,
      );
      expect(resume.status).toBe(200);
      expect(resume.json.sessionId).toBe(started.sessionId); // いちばん新しいセッション
      expect(resume.json.answers).toEqual(partial);
      expect(resume.json.questions).toHaveLength(10);
      expect(resume.json.deadline).toBeNull();
      expect(JSON.stringify(resume.json)).not.toMatch(KEY_FIELDS);

      // 他人には、この人のセッションは返らない
      const forOther = await api.call<{ sessionId?: string } | null>("getCertResume", { exam, setId: PRACTICE }, other);
      expect(forOther.json?.sessionId).not.toBe(started.sessionId);

      // 提出したあとは、このセッションは返らない
      expect((await api.call("submitCertAttempt", { exam, sessionId: started.sessionId }, member)).status).toBe(200);
      const after = await api.call<{ sessionId?: string } | null>("getCertResume", { exam, setId: PRACTICE }, member);
      expect(after.json?.sessionId).not.toBe(started.sessionId);
    });

    it("存在しない回は 404", async () => {
      const r = await api.call<{ error: string }>("getCertResume", { exam, setId: "nope" }, member);
      expect(r.status).toBe(404);
    });
  });

  describe("過去の受験の見直し", () => {
    it("本人の受験は解答・正解・解説つきで見直せる。他人の受験は（ないときと同じく）断る", async () => {
      const started = await start(member);
      const answers = firstChoices(started.questions);
      const submitted = await api.call<Submitted>("submitCertAttempt", { exam, sessionId: started.sessionId, answers }, member);
      const attemptId = submitted.json.attemptId;

      const review = await api.call<Submitted & { setId: string; late: boolean; questions: Q[] }>("getCertReview", { exam, attemptId }, member);
      expect(review.status).toBe(200);
      expect(review.json.setId).toBe(PRACTICE);
      expect(review.json.late).toBe(false);
      expect(review.json.questions).toHaveLength(10);
      const items = review.json.items;
      expect(items).toHaveLength(10);
      expect(items.every((i) => JSON.stringify(i.selected) === JSON.stringify(answers[i.id]) && i.explanation.length > 0)).toBe(true);
      expect(review.json.correct).toBe(submitted.json.correct);

      const missing = await api.call("getCertReview", { exam, attemptId: "no-such-id" }, other);
      const forOther = await api.call<{ error: string }>("getCertReview", { exam, attemptId }, other);
      expect(forOther.status).toBe(404);
      expect(forOther.json.error).toMatch(/見つかりません/);
      expect(forOther.json).toEqual(missing.json);
    });
  });

  describe("1問ずつのモード", () => {
    it("分野で絞った問題文だけが返り、採点すると記録が残って、その問題は「まだ解いていない」から外れる", async () => {
      const before = await api.call<{ questions: Q[]; counts: { unanswered: number } }>("getCertSingle", { exam, domains: [4] }, other);
      expect(before.status).toBe(200);
      const qs = before.json.questions;
      expect(qs.length).toBeGreaterThan(0);
      expect(qs.length).toBeLessThanOrEqual(10);
      expect(qs.every((q) => q.domain === 4)).toBe(true);
      expect(JSON.stringify(before.json)).not.toMatch(KEY_FIELDS);

      const q = qs[0];
      // 決められた数を選んでいない解答は断る（何も記録しない）
      const empty = await api.call<{ error: string }>("submitCertSingle", { exam, questionId: q.id, answer: [] }, other);
      expect(empty.status).toBe(400);
      expect(empty.json.error).toMatch(/選んでください/);
      expect(await count("CertAnswerHistory WHERE userId = ?", other)).toBe(0);

      // 今の画面のように JSON の文字列で送っても受け付ける
      const graded = await api.call<Item>("submitCertSingle", { exam, questionId: q.id, answer: JSON.stringify(firstChoices([q])[q.id]) }, other);
      expect(graded.status).toBe(200);
      expect(graded.json.id).toBe(q.id);
      expect(graded.json.explanation.length).toBeGreaterThan(0);
      const row = await api.db
        .prepare("SELECT exam, mode, attemptId, chosen FROM CertAnswerHistory WHERE userId = ? AND questionId = ?")
        .bind(other, q.id)
        .first();
      expect(row).toEqual({ exam, mode: "single", attemptId: null, chosen: firstChoices([q])[q.id].join(",") });

      const after = await api.call<{ questions: Q[]; counts: { unanswered: number } }>("getCertSingle", { exam, domains: [4] }, other);
      expect(after.json.counts.unanswered).toBe(before.json.counts.unanswered - 1);
      expect(after.json.questions[0].id).not.toBe(q.id);
    });

    it("分野の一覧で絞れ、分野ごとの問題の数（domainCounts）も返る。知らない番号・空の一覧・知らない出し方は断る", async () => {
      const res = await api.call<{ questions: Q[]; counts: { total: number }; domainCounts: Record<string, number> }>(
        "getCertSingle",
        { exam, domains: [2, 4] },
        other,
      );
      expect(res.status).toBe(200);
      expect(res.json.questions.every((q) => q.domain === 2 || q.domain === 4)).toBe(true);
      expect(res.json.counts.total).toBe(res.json.domainCounts["2"] + res.json.domainCounts["4"]);
      expect(JSON.stringify(res.json)).not.toMatch(KEY_FIELDS);

      // 省略ならすべての分野
      const all = await api.call<{ counts: { total: number }; domainCounts: Record<string, number> }>("getCertSingle", { exam }, other);
      expect(all.json.counts.total).toBe(Object.values(all.json.domainCounts).reduce((a, b) => a + b, 0));

      // 出し方
      const wrongOnly = await api.call<{ questions: Q[] }>("getCertSingle", { exam, order: "wrong" }, other);
      expect(wrongOnly.status).toBe(200);
      for (const domains of [[1, 9], [], [1, 1, 1, 1, 1], ["1"], 1]) {
        const r = await api.call<{ error: string }>("getCertSingle", { exam, domains }, other);
        expect(r.status, JSON.stringify(domains)).toBe(400);
        expect(r.json.error).toMatch(/分野/);
      }
      const badOrder = await api.call<{ error: string }>("getCertSingle", { exam, order: "hard" }, other);
      expect(badOrder.status).toBe(400);
      expect(badOrder.json.error).toMatch(/出し方/);
      // 未解答の問題の順番（2026-12-06）：true・false・省略だけ
      const shuffled = await api.call<{ questions: Q[] }>("getCertSingle", { exam, order: "unanswered", shuffle: true }, other);
      expect(shuffled.status).toBe(200);
      expect(JSON.stringify(shuffled.json)).not.toMatch(KEY_FIELDS);
      const badShuffle = await api.call<{ error: string }>("getCertSingle", { exam, shuffle: "1" }, other);
      expect(badShuffle.status).toBe(400);
      expect(badShuffle.json.error).toMatch(/順番/);
    });

    it("存在しない問題は 404", async () => {
      const r = await api.call<{ error: string }>("submitCertSingle", { exam, questionId: "constructor", answer: ["A"] }, other);
      expect(r.status).toBe(404);
      expect(r.json.error).toMatch(/問題が見つかりません/);
    });
  });

  describe("マイページの1問ずつの記録", () => {
    // 正解は、テストの側だけが同梱のファイルから読む（わざと間違える・正解するため）。API からは、採点の前に正解は届かない
    const QID = `${exam}-0007`;
    const q = getCertQuestion(exam, QID)!;
    const right = q.answer;
    // 正解と1つも重ならない選び方（間違いになる）
    const wrongChoice = ["A", "B", "C", "D", "E"]
      .slice(0, q.choices.length)
      .filter((l) => !right.includes(l as (typeof right)[number]))
      .slice(0, q.answerCount);

    it("1問ずつで間違えると一覧に入り、正解すると消える。正解・解説は入らない。本人の分だけ", async () => {
      const otherBefore = (await myStats(other)).single;
      const before = (await myStats(member)).single;
      expect(before.poolTotal).toBeGreaterThan(0);

      const g1 = await api.call<Item>("submitCertSingle", { exam, questionId: QID, answer: wrongChoice }, member);
      expect(g1.json.correct).toBe(false);
      const wrongOnce = (await myStats(member)).single;
      expect(wrongOnce.answered).toBe(before.answered + 1);
      expect(wrongOnce.correct).toBe(before.correct);
      expect(wrongOnce.wrong[0].questionId).toBe(QID);

      const g2 = await api.call<Item>("submitCertSingle", { exam, questionId: QID, answer: right }, member);
      expect(g2.json.correct).toBe(true);
      const fixedStats = await myStats(member);
      const fixed = fixedStats.single;
      expect(fixed.answered).toBe(wrongOnce.answered + 1);
      expect(fixed.correct).toBe(wrongOnce.correct + 1);
      expect(fixed.wrong.map((w) => w.questionId)).not.toContain(QID);
      // 正解・解説は入らない（正誤の記録だけで集計している）
      expect(JSON.stringify(fixedStats)).not.toMatch(KEY_FIELDS);

      // 受験（練習）で解いても、1問ずつの記録の数は変わらない
      const started = await start(member);
      expect((await api.call("submitCertAttempt", { exam, sessionId: started.sessionId, answers: {} }, member)).status).toBe(200);
      expect((await myStats(member)).single.answered).toBe(fixed.answered);

      // 他人の記録は変わらない（本人の分だけを読む）
      expect((await myStats(other)).single.answered).toBe(otherBefore.answered);
    });
  });
});

describe("試験の取り違え", () => {
  const user = "cross-user";

  it("CLF の操作に SAA の回・問題を渡しても見つからない", async () => {
    const start = await api.call<{ error: string }>("startCertSession", { exam: "clf", setId: "saa-p1-01" }, user);
    expect(start.status).toBe(404);
    expect(start.json.error).toMatch(/回が見つかりません/);
    const resume = await api.call("getCertResume", { exam: "saa", setId: "clf-p1-01" }, user);
    expect(resume.status).toBe(404);
    const single = await api.call<{ error: string }>("submitCertSingle", { exam: "clf", questionId: "saa-0001", answer: ["A"] }, user);
    expect(single.status).toBe(404);
    expect(await count("CertSession WHERE userId = ?", user)).toBe(0);
    expect(await count("CertAnswerHistory WHERE userId = ?", user)).toBe(0);
  });

  it("CLF のセッションを SAA として保存・提出しても、（ないときと同じく）見つからず、何も書かれない", async () => {
    const started = await api.call<Started>("startCertSession", { exam: "clf", setId: "clf-p1-01" }, user);
    const sessionId = started.json.sessionId;
    const answers = firstChoices(started.json.questions);

    const save = await api.call<{ error: string }>("saveCertSession", { exam: "saa", sessionId, answers }, user);
    expect(save.status).toBe(404);
    expect(save.json.error).toMatch(/セッションが見つかりません/);
    const submit = await api.call<{ error: string }>("submitCertAttempt", { exam: "saa", sessionId, answers }, user);
    expect(submit.status).toBe(404);
    expect(submit.json.error).toMatch(/セッションが見つかりません/);
    const row = await api.db.prepare("SELECT status, answers FROM CertSession WHERE id = ?").bind(sessionId).first();
    expect(row).toEqual({ status: "in_progress", answers: "{}" });
    expect(await count("CertAttempt WHERE userId = ?", user)).toBe(0);

    // 正しい試験なら提出できる
    const ok = await api.call<Submitted>("submitCertAttempt", { exam: "clf", sessionId, answers }, user);
    expect(ok.status).toBe(200);
    expect(ok.json.exam).toBe("clf");

    // CLF の受験を SAA の見直しとして開くことはできない
    const review = await api.call<{ error: string }>("getCertReview", { exam: "saa", attemptId: ok.json.attemptId }, user);
    expect(review.status).toBe(404);
    expect(review.json.error).toMatch(/受験が見つかりません/);
    expect((await api.call("getCertReview", { exam: "clf", attemptId: ok.json.attemptId }, user)).status).toBe(200);
  });

  it("記録は試験ごとに分かれる（CLF の受験・1問ずつは、SAA のマイページ・1問ずつに出ない）", async () => {
    expect((await api.call("submitCertSingle", { exam: "clf", questionId: "clf-0001", answer: getCertQuestion("clf", "clf-0001")!.answer }, user)).status).toBe(200);

    const clf = await api.call<MyStats>("getCertMyStats", { exam: "clf" }, user);
    const saa = await api.call<MyStats>("getCertMyStats", { exam: "saa" }, user);
    expect(clf.json.attemptCount).toBe(1);
    expect(clf.json.single.answered).toBe(1);
    expect(saa.json.exam).toBe("saa");
    expect(saa.json.attemptCount).toBe(0);
    expect(saa.json.history).toEqual([]);
    expect(saa.json.single.answered).toBe(0);
    // 連続学習日数は試験をまたいで1つ
    expect(saa.json.streak.current).toBe(clf.json.streak.current);

    // SAA の1問ずつは、CLF で解いた問題に左右されない（まだ1問も解いていない）
    const single = await api.call<{ counts: { total: number; unanswered: number } }>("getCertSingle", { exam: "saa" }, user);
    expect(single.json.counts.unanswered).toBe(single.json.counts.total);
  });
});

/*
  AWS 認定 AI Business Strategist（AIB。2026-12-03 に足した）。
  問題が reviewed になるまでは、回も問題も空のファイル（src/content/aib-pool.json）なので、上の describe.each には入れていません
  （回を始めるテストができないため）。ここでは「試験の ID として受け付けること」と「ほかの試験の回・問題を渡しても見つからないこと」
  だけを確かめます（回があってもなくても通る形にしてある）。問題が入ったら、上の describe.each(["clf", "saa"]) に "aib" を足します。
*/
describe("AIB（試験の取り違え）", () => {
  const user = "aib-user";

  it("AIB の操作に CLF・SAA の回・問題を渡しても見つからず、何も書かれない", async () => {
    for (const setId of ["clf-p1-01", "saa-p1-01"]) {
      const start = await api.call<{ error: string }>("startCertSession", { exam: "aib", setId }, user);
      expect(start.status).toBe(404);
    }
    const single = await api.call("submitCertSingle", { exam: "aib", questionId: "clf-0001", answer: ["A"] }, user);
    expect(single.status).toBe(404);
    expect(await count("CertSession WHERE userId = ?", user)).toBe(0);
    expect(await count("CertAnswerHistory WHERE userId = ?", user)).toBe(0);
  });

  /*
    1問ずつのモードの「応用問題だけ」（2026-12-09）。応用問題（本番レベルの長文の事例問題）があるのは AIB だけ。
    正解のファイル（getCertQuestion）で、返ってきた問題がどれも応用問題であることを確かめる。
  */
  it("AIB の1問ずつ：applied で応用問題だけに絞れる。数も応用問題だけの数になり、正解・解説は混ざらない", async () => {
    type Single = { questions: Q[]; counts: { total: number }; domainCounts: Record<string, number> };
    const all = await api.call<Single>("getCertSingle", { exam: "aib" }, user);
    const applied = await api.call<Single>("getCertSingle", { exam: "aib", applied: true }, user);
    expect(applied.status).toBe(200);
    expect(applied.json.questions.length).toBeGreaterThan(0);
    expect(applied.json.questions.every((q) => getCertQuestion("aib", q.id)?.applied === true)).toBe(true);
    // 範囲の数・分野ごとの数も、応用問題だけの数（各分野 10問・計 40問）。すべての問題より少ない
    expect(applied.json.counts.total).toBe(40);
    expect(applied.json.domainCounts).toEqual({ "1": 10, "2": 10, "3": 10, "4": 10 });
    expect(all.json.counts.total).toBeGreaterThan(applied.json.counts.total);
    expect(JSON.stringify(applied.json)).not.toMatch(KEY_FIELDS);

    // 分野・出し方と組み合わせられる
    const d3 = await api.call<Single>("getCertSingle", { exam: "aib", applied: true, domains: [3], order: "random" }, user);
    expect(d3.json.counts.total).toBe(10);
    expect(d3.json.questions.every((q) => q.domain === 3 && getCertQuestion("aib", q.id)?.applied === true)).toBe(true);

    // false・省略は、すべての問題
    const off = await api.call<Single>("getCertSingle", { exam: "aib", applied: false }, user);
    expect(off.json.counts.total).toBe(all.json.counts.total);
  });

  /*
    応用問題の回（aib-a1-01）を、ログインした人が解いて提出する（2026-12-09）。
    受験の結果の表（CertAttempt）の mode には 'mock'・'practice' しか入らない決まり（CHECK）があるので、
    応用問題の回は 'practice' で書く（cert-core の storedMode）。ここで 'applied' のまま書くと、提出が DB のエラーで失敗する。
    記録を書けること・見直しとマイページが読めることを、本物の表の決まりに対して確かめる。
    ほかのテスト（記録がなければ空、など）に響かないよう、別の利用者で行う。
  */
  it("AIB の応用問題の回を提出すると、記録が残る（表の mode は practice。見直し・解答中の一覧・マイページも読める）", async () => {
    const who = "aib-applied-user";
    const started = await api.call<Started & { set: { mode: string; title: string } }>("startCertSession", { exam: "aib", setId: "aib-a1-01" }, who);
    expect(started.status).toBe(200);
    expect(started.json.set).toMatchObject({ mode: "applied", title: "分野1の応用問題 第1回" });
    expect(started.json.questions).toHaveLength(5);
    expect(started.json.minutes).toBeNull();
    expect(JSON.stringify(started.json)).not.toMatch(KEY_FIELDS);

    // 解答中の一覧（3つの試験で共通の形）では、時間の制限のない練習として出る
    const progress = await api.call<{ setId: string; mode: string; title: string }[]>("listCertInProgress", { exam: "aib" }, who);
    expect(progress.status).toBe(200);
    expect(progress.json[0]).toMatchObject({ setId: "aib-a1-01", mode: "practice", title: "分野1の応用問題 第1回" });

    const submitted = await api.call<Submitted>(
      "submitCertAttempt",
      { exam: "aib", sessionId: started.json.sessionId, answers: firstChoices(started.json.questions) },
      who,
    );
    expect(submitted.status).toBe(200);
    expect(submitted.json.total).toBe(5);
    const row = await api.db.prepare("SELECT setId, mode, total FROM CertAttempt WHERE userId = ?").bind(who).first();
    expect(row).toEqual({ setId: "aib-a1-01", mode: "practice", total: 5 });
    expect(await count("CertAnswerHistory WHERE userId = ?", who)).toBe(5);

    const review = await api.call<{ setId: string; title: string; questions: Q[] }>("getCertReview", { exam: "aib", attemptId: submitted.json.attemptId }, who);
    expect(review.status).toBe(200);
    expect(review.json).toMatchObject({ setId: "aib-a1-01", title: "分野1の応用問題 第1回" });
    const stats = await api.call<MyStats>("getCertMyStats", { exam: "aib" }, who);
    expect(stats.status).toBe(200);
    expect(stats.json.attemptCount).toBe(1);
  });

  it("applied は true・false だけ。応用問題のない試験（CLF）の true は断る", async () => {
    const bad = await api.call<{ error: string }>("getCertSingle", { exam: "aib", applied: "1" }, user);
    expect(bad.status).toBe(400);
    expect(bad.json.error).toMatch(/応用問題/);
    const clf = await api.call<{ error: string }>("getCertSingle", { exam: "clf", applied: true }, user);
    expect(clf.status).toBe(400);
    expect(clf.json.error).toMatch(/応用問題/);
    const clfOff = await api.call<{ questions: Q[] }>("getCertSingle", { exam: "clf", applied: false }, user);
    expect(clfOff.status).toBe(200);
  });

  it("AIB のマイページは、記録がなければ空（ほかの試験の記録は混ざらない）", async () => {
    const r = await api.call<MyStats>("getCertMyStats", { exam: "aib" }, user);
    expect(r.status).toBe(200);
    expect(r.json.exam).toBe("aib");
    expect(r.json.attemptCount).toBe(0);
    expect(r.json.history).toEqual([]);
  });
});

/*
  G検定（gk。2026-12-13 の GK-4 で API に足した。docs/spec/21-g-kentei.md）。
  上の describe.each(["clf", "saa"]) は、模擬試験の第2回（65問）があることを前提にしているので、G検定（模擬試験は第1回だけ・145問・100分・
  4択）は、ここで別に確かめます。確かめること：
    1. ゲストは使えない（401）
    2. 採点の前の結果（start・single）に、正解・解説が混ざらない（CLAUDE.md のルール1）。選択肢は A〜D の4つ
    3. 提出するとサーバーで採点し、G検定の記録（exam = 'gk'）として残る。マイページは本人の分だけ
    4. 模擬試験の第1回は 145問・100分（時間はサーバーが決める）
    5. 試験の取り違え：G検定の操作にほかの試験の回・問題・受験を渡しても、ほかの試験の操作に G検定の回・問題を渡しても見つからない。
       記録も試験ごとに分かれる
*/
describe("G検定（gk）", () => {
  const exam = "gk";
  const spec = getExamSpec(exam);
  const member = "gk-member";
  const other = "gk-other";

  it("ゲストは G検定の操作も使えない（401）", async () => {
    for (const [op, body] of OPS) {
      const r = await api.call(op, { ...body, exam });
      expect(r.status, op).toBe(401);
    }
  });

  it("練習を始めると問題文だけ（4択）が返り、提出するとサーバーで採点して、G検定の記録として残る", async () => {
    const r = await api.call<Started>("startCertSession", { exam, setId: "gk-p1-01" }, member);
    expect(r.status).toBe(200);
    const started = r.json;
    expect(started.exam).toBe("gk");
    expect(started.questions).toHaveLength(spec.practice.total);
    expect(started.deadline).toBeNull();
    // 正解・解説が入っていない。G検定は A〜D の4択・1つ選ぶ
    expect(JSON.stringify(started)).not.toMatch(KEY_FIELDS);
    expect(started.questions.every((q) => q.choices.length === 4 && q.answerCount === 1 && q.id.startsWith("gk-"))).toBe(true);

    // 正解どおりに答えると 100%（正解は、テストの中で同梱のファイルから読む。画面には届かない値）
    const answers = Object.fromEntries(started.questions.map((q) => [q.id, getCertQuestion("gk", q.id)!.answer]));
    const s = await api.call<Submitted>("submitCertAttempt", { exam, sessionId: started.sessionId, answers }, member);
    expect(s.status).toBe(200);
    expect(s.json).toMatchObject({ exam: "gk", setId: "gk-p1-01", total: 10, correct: 10, rate: 100, passed: true });
    // 採点のあとにだけ、正解・解説が返る
    expect(s.json.items.every((i) => i.explanation.length > 0 && i.answer.length === 1)).toBe(true);
    expect(await count("CertAttempt WHERE id = ? AND exam = 'gk' AND userId = ?", s.json.attemptId, member)).toBe(1);
    expect(await count("CertAnswerHistory WHERE attemptId = ? AND exam = 'gk'", s.json.attemptId)).toBe(10);

    // マイページ：本人の分だけ。他人には出ない
    const mine = await api.call<MyStats>("getCertMyStats", { exam }, member);
    expect(mine.json.exam).toBe("gk");
    expect(mine.json.history.some((h) => h.id === s.json.attemptId)).toBe(true);
    expect(JSON.stringify(mine.json)).not.toMatch(KEY_FIELDS);
    const others = await api.call<MyStats>("getCertMyStats", { exam }, other);
    expect(others.json.attemptCount).toBe(0);
    // 他人の受験は見直せない（ないときと同じ 404）
    expect((await api.call("getCertReview", { exam, attemptId: s.json.attemptId }, other)).status).toBe(404);
  });

  // 2026-12-20：第2弾（GK-7）で 360問になり、模擬試験が上限の2回になった
  it("模擬試験の第1回・第2回は 145問・100分（本文の minutes・deadline は使わない）。第3回はない", async () => {
    for (const setId of ["gk-mock-01", "gk-mock-02"]) {
      const r = await api.call<Started>("startCertSession", { exam, setId, minutes: 9999, deadline: "2999-01-01T00:00:00.000Z" }, member);
      expect(r.status, setId).toBe(200);
      expect(r.json.questions).toHaveLength(145);
      expect(r.json.minutes).toBe(100);
      expect(Date.parse(r.json.deadline!) - Date.parse(r.json.startedAt)).toBe(100 * 60_000);
      expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
    }
    expect((await api.call("startCertSession", { exam, setId: "gk-mock-03" }, member)).status).toBe(404);
  });

  it("1問ずつ：問題文だけが返り、採点すると正解・解説が返って記録に残る", async () => {
    const single = await api.call<{ questions: Q[]; domainCounts: Record<string, number> }>("getCertSingle", { exam, domains: [9] }, member);
    expect(single.status).toBe(200);
    expect(single.json.questions.length).toBeGreaterThan(0);
    expect(single.json.questions.every((q) => q.domain === 9 && q.choices.length === 4)).toBe(true);
    expect(JSON.stringify(single.json)).not.toMatch(KEY_FIELDS);
    // 分野は10（G検定の設定どおり）
    expect(Object.keys(single.json.domainCounts)).toHaveLength(10);

    const q = single.json.questions[0];
    // A〜D 以外の記号（E）は、G検定では選べない
    expect((await api.call("submitCertSingle", { exam, questionId: q.id, answer: ["E"] }, member)).status).toBe(400);
    const graded = await api.call<Item>("submitCertSingle", { exam, questionId: q.id, answer: ["A"] }, member);
    expect(graded.status).toBe(200);
    expect(graded.json.explanation.length).toBeGreaterThan(0);
    expect(await count("CertAnswerHistory WHERE userId = ? AND exam = 'gk' AND questionId = ?", member, q.id)).toBe(1);
  });

  it("試験の取り違え：G検定の操作にほかの試験の回・問題を渡しても、ほかの試験の操作に G検定の回・問題を渡しても見つからない", async () => {
    const who = "gk-mixup";
    for (const setId of ["clf-p1-01", "aib-p1-01", "sc-p1-01"]) {
      expect((await api.call("startCertSession", { exam, setId }, who)).status, setId).toBe(404);
    }
    expect((await api.call("submitCertSingle", { exam, questionId: "aib-0001", answer: ["A"] }, who)).status).toBe(404);
    for (const other of ["clf", "saa", "aib", "sc"] as const) {
      expect((await api.call("startCertSession", { exam: other, setId: "gk-p1-01" }, who)).status, other).toBe(404);
      expect((await api.call("submitCertSingle", { exam: other, questionId: "gk-0001", answer: ["A"] }, who)).status, other).toBe(404);
    }
    expect(await count("CertSession WHERE userId = ?", who)).toBe(0);
    expect(await count("CertAnswerHistory WHERE userId = ?", who)).toBe(0);

    // G検定のセッションを、AIB として提出しても見つからない（何も書かれない）
    const started = await api.call<Started>("startCertSession", { exam, setId: "gk-p2-01" }, who);
    const wrong = await api.call("submitCertAttempt", { exam: "aib", sessionId: started.json.sessionId, answers: {} }, who);
    expect(wrong.status).toBe(404);
    expect(await count("CertAttempt WHERE userId = ?", who)).toBe(0);
    // AIB のマイページには、G検定の記録が出ない
    const aib = await api.call<MyStats>("getCertMyStats", { exam: "aib" }, member);
    expect(aib.json.attemptCount).toBe(0);
  });
});

/*
  Python 3 実践試験（pyj。2026-12-15 の PY-4 で API に足した。docs/spec/22-python-jissen.md）。
  G検定と同じ形で、Python の試験だけを確かめます。確かめること：
    1. ゲストは使えない（401）
    2. 採点の前の結果（start・single・resume）に、正解・解説が混ざらない（CLAUDE.md のルール1）。選択肢は A〜D の4つ
    3. 提出するとサーバーで採点し、Python 3 実践試験の記録（exam = 'pyj'）として残る。マイページは本人の分だけ
    4. 模擬試験の第1回・第2回は 40問・75分（時間はサーバーが決める）。第3回はまだない
    5. 選択肢がコードの問題には codeChoices: true が付いて届く（画面で等幅にするため）。ない問題には付かない
    6. 試験の取り違え：Python の操作にほかの試験の回・問題・受験を渡しても、ほかの試験の操作に Python の回・問題を渡しても見つからない
*/
describe("Python 3 実践試験（pyj）", () => {
  const exam = "pyj";
  const spec = getExamSpec(exam);
  const member = "pyj-member";
  const other = "pyj-other";
  type PyQ = Q & { codeChoices?: true };

  it("ゲストは Python 3 実践試験の操作も使えない（401）", async () => {
    for (const [op, body] of OPS) {
      const r = await api.call(op, { ...body, exam });
      expect(r.status, op).toBe(401);
    }
  });

  it("練習を始めると問題文だけ（4択）が返り、提出するとサーバーで採点して、Python 3 実践試験の記録として残る", async () => {
    const r = await api.call<Started>("startCertSession", { exam, setId: "pyj-p1-01" }, member);
    expect(r.status).toBe(200);
    const started = r.json;
    expect(started.exam).toBe("pyj");
    expect(started.questions).toHaveLength(spec.practice.total);
    expect(started.deadline).toBeNull();
    // 正解・解説が入っていない。A〜D の4択・1つ選ぶ
    expect(JSON.stringify(started)).not.toMatch(KEY_FIELDS);
    expect(started.questions.every((q) => q.choices.length === 4 && q.answerCount === 1 && q.id.startsWith("pyj-"))).toBe(true);

    const answers = Object.fromEntries(started.questions.map((q) => [q.id, getCertQuestion("pyj", q.id)!.answer]));
    const s = await api.call<Submitted>("submitCertAttempt", { exam, sessionId: started.sessionId, answers }, member);
    expect(s.status).toBe(200);
    expect(s.json).toMatchObject({ exam: "pyj", setId: "pyj-p1-01", total: 10, correct: 10, rate: 100, passed: true });
    // 採点のあとにだけ、正解・解説が返る
    expect(s.json.items.every((i) => i.explanation.length > 0 && i.answer.length === 1)).toBe(true);
    expect(await count("CertAttempt WHERE id = ? AND exam = 'pyj' AND userId = ?", s.json.attemptId, member)).toBe(1);
    expect(await count("CertAnswerHistory WHERE attemptId = ? AND exam = 'pyj'", s.json.attemptId)).toBe(10);

    // マイページ：本人の分だけ。他人には出ない
    const mine = await api.call<MyStats>("getCertMyStats", { exam }, member);
    expect(mine.json.exam).toBe("pyj");
    expect(mine.json.history.some((h) => h.id === s.json.attemptId)).toBe(true);
    expect(JSON.stringify(mine.json)).not.toMatch(KEY_FIELDS);
    const others = await api.call<MyStats>("getCertMyStats", { exam }, other);
    expect(others.json.attemptCount).toBe(0);
    expect((await api.call("getCertReview", { exam, attemptId: s.json.attemptId }, other)).status).toBe(404);
  });

  it("選択肢がコードの問題には codeChoices が付いて届き、ない問題には付かない", async () => {
    const r = await api.call<{ questions: PyQ[] }>("startCertSession", { exam, setId: "pyj-p1-01" }, member);
    expect(r.status).toBe(200);
    for (const q of r.json.questions) {
      // 同梱のファイルの印と同じ（付くのは true のときだけ。false は送らない）
      const body = getCertQuestion("pyj", q.id)!;
      expect(q.codeChoices, q.id).toBe(body.codeChoices === true ? true : undefined);
    }
    // 分野1の練習 第1回には、どちらの問題もある（10問のうち5問がコードの選択肢。2026-12-15 の回の組み立て）
    expect(r.json.questions.filter((q) => q.codeChoices === true).length).toBeGreaterThan(0);
    expect(r.json.questions.filter((q) => q.codeChoices === undefined).length).toBeGreaterThan(0);
  });

  // 2026-12-20：第2弾（PY-7）で 250問になり、模擬試験が上限の4回になった
  it("模擬試験の第1回〜第4回は 40問・75分（本文の minutes・deadline は使わない）。第5回はない", async () => {
    for (const setId of ["pyj-mock-01", "pyj-mock-02", "pyj-mock-03", "pyj-mock-04"]) {
      const r = await api.call<Started>("startCertSession", { exam, setId, minutes: 9999, deadline: "2999-01-01T00:00:00.000Z" }, member);
      expect(r.status, setId).toBe(200);
      expect(r.json.questions).toHaveLength(40);
      expect(r.json.minutes).toBe(75);
      expect(Date.parse(r.json.deadline!) - Date.parse(r.json.startedAt)).toBe(75 * 60_000);
      expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
    }
    expect((await api.call("startCertSession", { exam, setId: "pyj-mock-05" }, member)).status).toBe(404);
  });

  it("1問ずつ：問題文だけが返り（1問ずつ選べる）、採点すると正解・解説が返って記録に残る", async () => {
    const single = await api.call<{ questions: PyQ[]; domainCounts: Record<string, number> }>("getCertSingle", { exam, domains: [3] }, member);
    expect(single.status).toBe(200);
    expect(single.json.questions.length).toBeGreaterThan(0);
    expect(single.json.questions.every((q) => q.domain === 3 && q.choices.length === 4)).toBe(true);
    expect(JSON.stringify(single.json)).not.toMatch(KEY_FIELDS);
    // 分野は15（Python 3 実践試験の設定どおり）
    expect(Object.keys(single.json.domainCounts)).toHaveLength(15);

    const q = single.json.questions[0];
    expect((await api.call("submitCertSingle", { exam, questionId: q.id, answer: ["E"] }, member)).status).toBe(400);
    const graded = await api.call<Item>("submitCertSingle", { exam, questionId: q.id, answer: ["A"] }, member);
    expect(graded.status).toBe(200);
    expect(graded.json.explanation.length).toBeGreaterThan(0);
    expect(await count("CertAnswerHistory WHERE userId = ? AND exam = 'pyj' AND questionId = ?", member, q.id)).toBe(1);
  });

  it("試験の取り違え：Python の操作にほかの試験の回・問題を渡しても、ほかの試験の操作に Python の回・問題を渡しても見つからない", async () => {
    const who = "pyj-mixup";
    for (const setId of ["clf-p1-01", "aib-p1-01", "sc-p1-01", "gk-p1-01"]) {
      expect((await api.call("startCertSession", { exam, setId }, who)).status, setId).toBe(404);
    }
    expect((await api.call("submitCertSingle", { exam, questionId: "gk-0001", answer: ["A"] }, who)).status).toBe(404);
    for (const other of ["clf", "saa", "aib", "sc", "gk"] as const) {
      expect((await api.call("startCertSession", { exam: other, setId: "pyj-p1-01" }, who)).status, other).toBe(404);
      expect((await api.call("submitCertSingle", { exam: other, questionId: "pyj-0027", answer: ["A"] }, who)).status, other).toBe(404);
    }
    expect(await count("CertSession WHERE userId = ?", who)).toBe(0);
    expect(await count("CertAnswerHistory WHERE userId = ?", who)).toBe(0);

    // Python のセッションを、G検定として提出しても見つからない（何も書かれない）
    const started = await api.call<Started>("startCertSession", { exam, setId: "pyj-p2-01" }, who);
    const wrong = await api.call("submitCertAttempt", { exam: "gk", sessionId: started.json.sessionId, answers: {} }, who);
    expect(wrong.status).toBe(404);
    expect(await count("CertAttempt WHERE userId = ?", who)).toBe(0);
    // G検定のマイページには、Python の記録が出ない
    const gk = await api.call<MyStats>("getCertMyStats", { exam: "gk" }, member);
    expect(gk.json.attemptCount).toBe(0);
  });
});

/*
  AWS デベロッパー アソシエイト（dva。2026-12-21。docs/spec/25-aws-dva.md）。
  2026-12-21 に Duet の問題 451問を入れて回を組み直し、模擬試験は上限の3回（65問・130分）になった。
  ゲストは断り、解いた結果はデベロッパー アソシエイトの記録として残り、ない回は 404 になることを確かめる。
*/
describe("AWS デベロッパー アソシエイト（dva）", () => {
  const exam = "dva";
  const member = "dva-member";

  it("ゲストはデベロッパー アソシエイトの操作も使えない（401）", async () => {
    for (const [op, body] of OPS) {
      const r = await api.call(op, { ...body, exam });
      expect(r.status, op).toBe(401);
    }
  });

  it("マイページは、記録がなければ0（ほかの試験の記録は数えない）", async () => {
    const mine = await api.call<MyStats>("getCertMyStats", { exam }, member);
    expect(mine.status).toBe(200);
    expect(mine.json.exam).toBe("dva");
    expect(mine.json.attemptCount).toBe(0);
  });

  it("模擬試験の第1回は 65問・130分。問題文だけが返り、提出するとサーバーで採点して記録に残る", async () => {
    const r = await api.call<Started>("startCertSession", { exam, setId: "dva-mock-01", minutes: 9999 }, member);
    expect(r.status).toBe(200);
    const started = r.json;
    expect(started.exam).toBe("dva");
    expect(started.questions).toHaveLength(65);
    expect(started.minutes).toBe(130);
    // 正解・解説が入っていない
    expect(JSON.stringify(started)).not.toMatch(KEY_FIELDS);
    expect(started.questions.every((q) => q.id.startsWith("dva-"))).toBe(true);

    // 正解どおりに答えると 100%（正解は、テストの中で同梱のファイルから読む。画面には届かない値）
    const answers = Object.fromEntries(started.questions.map((q) => [q.id, getCertQuestion("dva", q.id)!.answer]));
    const s = await api.call<Submitted>("submitCertAttempt", { exam, sessionId: started.sessionId, answers }, member);
    expect(s.status).toBe(200);
    expect(s.json).toMatchObject({ exam: "dva", setId: "dva-mock-01", total: 65, correct: 65, rate: 100 });
    expect(await count("CertAttempt WHERE id = ? AND exam = 'dva' AND userId = ?", s.json.attemptId, member)).toBe(1);
  });

  it("第4回の模擬試験と、ほかの試験の回の ID は「回が見つかりません」（404）", async () => {
    const r = await api.call<{ error: string }>("startCertSession", { exam, setId: "dva-mock-04" }, member);
    expect(r.status).toBe(404);
    expect(r.json.error).toMatch(/回が見つかりません/);
    // ほかの試験の回の ID を渡しても、デベロッパー アソシエイトの回としては見つからない（試験の取り違えを防ぐ）
    const saa = await api.call("startCertSession", { exam, setId: "saa-mock-01" }, member);
    expect(saa.status).toBe(404);
  });
});
