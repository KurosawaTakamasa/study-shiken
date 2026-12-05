/*
  情報処理安全確保支援士 科目A-2（exam: "sc"。2026-12-05 に足した）の、AWS 認定と同じ操作（cert-*）の結合テスト。
  AWS 認定のテスト（cert.test.ts）が確かめていることのうち、SC で違うところを確かめます。

    1. 選択肢の記号が ア〜エ：ア〜エ の答えで採点・保存・見直しができる。AWS の記号（"A" など）は未解答として捨てる
    2. 問題文の表・コード（blocks）は、採点の前から返る（問題文の一部）。正解・解説は、採点の前に混ざらない（CLAUDE.md のルール1）
    3. 試験の取り違え：SC の操作に AWS の回・問題を渡しても見つからない

  ■ 問題のファイルを差しかえる理由
    2026-12-05 の時点で、同梱の src/content/sc-pool.json は、問題がそろうまで空のファイルです（回を組んでいない）。
    そのままでは回を始めるテストができないので、このファイルの中だけ、vi.mock（読み込むファイルの中身を、テスト用の中身に
    差しかえる Vitest のしくみ）で、2問の小さな回を入れた中身にします。本物のファイルは変えません。
*/

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { setupApi } from "./helpers";

/*
  テスト用の SC の問題のファイル（回1つ・2問）。vi.mock は、ファイルのいちばん上に引き上げられて先に動くので、
  中身は vi.hoisted（同じく先に動く場所）で作る。
*/
const pool = vi.hoisted(() => ({
  note: "テスト用",
  exam: "sc",
  sets: [
    {
      id: "sc-p1-01",
      exam: "sc",
      mode: "practice",
      domain: 1,
      number: 1,
      title: "分野1の練習 第1回",
      minutes: null,
      questionIds: ["sc-a2-0001", "sc-a2-0002"],
    },
  ],
  questions: {
    "sc-a2-0001": {
      id: "sc-a2-0001",
      domain: 1,
      topic: "表のある問題",
      question: "表1 の設定で，適切なものはどれか。",
      blocks: [{ t: "table", caption: "表1 設定", head: ["項目", "値"], rows: [["TLS", "1.3"]] }],
      choices: ["ア の文", "イ の文", "ウ の文", "エ の文"],
      answerCount: 1,
      answer: ["ウ"],
      explanation: "ウ が正しい。",
      choiceNotes: [["ウ", "正しい"]],
    },
    "sc-a2-0002": {
      id: "sc-a2-0002",
      domain: 1,
      topic: "ふつうの問題",
      question: "適切なものはどれか。",
      choices: ["ア の文", "イ の文", "ウ の文", "エ の文"],
      answerCount: 1,
      answer: ["ア"],
      explanation: "ア が正しい。",
      choiceNotes: [],
    },
  },
}));
vi.mock("../src/content/sc-pool.json", () => ({ default: pool }));

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 正解・解説にだけある項目の名前。採点の前の結果の JSON に、これらが出てきてはいけない */
const KEY_FIELDS = /"(answer|explanation|expl|choiceNotes)"/;

type Q = { id: string; blocks?: unknown[]; choices: string[] };
type Item = { id: string; correct: boolean; selected: string[]; answer: string[] };
type Submitted = { attemptId: string; correct: number; total: number; passed: boolean; items: Item[] };

describe("SC（記号 ア〜エ）", () => {
  const user = "sc-user";

  it("回を始めると、表（blocks）のある問題文が返り、正解・解説は混ざらない", async () => {
    const r = await api.call<{ sessionId: string; questions: Q[] }>("startCertSession", { exam: "sc", setId: "sc-p1-01" }, user);
    expect(r.status).toBe(200);
    expect(r.json.questions.map((q) => q.id)).toEqual(["sc-a2-0001", "sc-a2-0002"]);
    expect(r.json.questions[0].blocks).toEqual(pool.questions["sc-a2-0001"].blocks);
    expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
  });

  it("ア〜エ の答えで採点・保存でき、AWS の記号（D）は未解答として捨てる。見直しでも ア〜エ のまま", async () => {
    const start = await api.call<{ sessionId: string }>("startCertSession", { exam: "sc", setId: "sc-p1-01" }, user);
    const sent = { "sc-a2-0001": ["ウ"], "sc-a2-0002": ["D"] };
    const r = await api.call<Submitted>("submitCertAttempt", { exam: "sc", sessionId: start.json.sessionId, answers: sent }, user);
    expect(r.status).toBe(200);
    expect(r.json.correct).toBe(1);
    expect(r.json.items[0]).toMatchObject({ correct: true, selected: ["ウ"], answer: ["ウ"] });
    expect(r.json.items[1]).toMatchObject({ correct: false, selected: [], answer: ["ア"] });

    const rows = await api.db
      .prepare("SELECT questionId, chosen FROM CertAnswerHistory WHERE userId = ? AND attemptId = ? ORDER BY questionId")
      .bind(user, r.json.attemptId)
      .all<{ questionId: string; chosen: string | null }>();
    expect(rows.results).toEqual([
      { questionId: "sc-a2-0001", chosen: "ウ" },
      { questionId: "sc-a2-0002", chosen: null },
    ]);

    const review = await api.call<{ items: Item[]; questions: Q[] }>("getCertReview", { exam: "sc", attemptId: r.json.attemptId }, user);
    expect(review.status).toBe(200);
    expect(review.json.items[0].selected).toEqual(["ウ"]);
    expect(review.json.questions[0].blocks).toBeDefined();
  });

  it("1問ずつ：ア〜エ で採点できる。AWS の記号だけを送ると「選んでいない」として断る", async () => {
    const ok = await api.call<Item>("submitCertSingle", { exam: "sc", questionId: "sc-a2-0002", answer: ["ア"] }, user);
    expect(ok.status).toBe(200);
    expect(ok.json).toMatchObject({ correct: true, selected: ["ア"] });
    const ng = await api.call<{ error: string }>("submitCertSingle", { exam: "sc", questionId: "sc-a2-0002", answer: ["A"] }, user);
    expect(ng.status).toBe(400);
  });

  it("試験の取り違え：SC の操作に AWS の回・問題を渡しても見つからない（AWS の操作に SC の回を渡しても同じ）", async () => {
    for (const setId of ["clf-p1-01", "saa-p1-01", "aib-p1-01"]) {
      const r = await api.call("startCertSession", { exam: "sc", setId }, user);
      expect(r.status).toBe(404);
    }
    expect((await api.call("submitCertSingle", { exam: "sc", questionId: "clf-0001", answer: ["ア"] }, user)).status).toBe(404);
    expect((await api.call("startCertSession", { exam: "clf", setId: "sc-p1-01" }, user)).status).toBe(404);
  });

  it("マイページは SC の記録だけ（分野は SC の7分野）", async () => {
    const r = await api.call<{ exam: string; attemptCount: number }>("getCertMyStats", { exam: "sc" }, user);
    expect(r.status).toBe(200);
    expect(r.json.exam).toBe("sc");
    expect(r.json.attemptCount).toBe(1);
  });
});
