/*
  ゲストの出題・採点（src/app/actions.ts のサーバーアクション）の単体テスト。
  サーバーアクションはだれでも好きな値で呼べるので、次を確かめます（CLAUDE.md のルール1・2）。
    - ゲストが解ける回（模擬試験の第1回・各分野の練習の第1回）だけ、問題文を返す
    - 返す問題文に、正解・解説の項目が入っていない
    - 範囲の外の回・知らない回は断る
    - 採点はサーバーで行い、変な形の解答でも落ちない
*/
import { vi, describe, expect, it } from "vitest";

// "server-only" は、Next.js のビルドの外（Vitest）では読み込むとエラーになるので、空のものに置きかえる
vi.mock("server-only", () => ({}));

import { startGuestExam, submitGuestExam } from "./actions";
import { POOL } from "@/lib/pool.server";

describe("ゲストの出題", () => {
  it("模擬試験の第1回は、問題文だけを返す（正解・解説の項目がない）", async () => {
    const r = await startGuestExam("saa-mock-01");
    if (!r.ok) throw new Error(r.message);
    expect(r.minutes).toBe(130);
    expect(r.questions).toHaveLength(65);
    for (const q of r.questions) {
      expect(Object.keys(q).sort()).toEqual(expect.arrayContaining(["answerCount", "choices", "domain", "id", "question", "topic"]));
      expect(q).not.toHaveProperty("answer");
      expect(q).not.toHaveProperty("explanation");
      expect(q).not.toHaveProperty("expl");
      expect(q).not.toHaveProperty("choiceNotes");
    }
  });

  it("各分野の練習の第1回は解ける。第2回・模擬試験の第2回はログインが要る", async () => {
    for (const d of [1, 2, 3, 4]) expect((await startGuestExam(`saa-p${d}-01`)).ok).toBe(true);
    for (const id of ["saa-p1-02", "saa-mock-02"]) {
      const r = await startGuestExam(id);
      expect(r).toMatchObject({ ok: false, needsLogin: true });
    }
  });

  it("知らない回・ほかの試験の回・形のちがう値は断る", async () => {
    for (const id of ["saa-mock-99", "clf-mock-01", "aif-mock-01", "__proto__", 1, null]) {
      expect((await startGuestExam(id)).ok).toBe(false);
    }
  });
});

describe("ゲストの採点", () => {
  it("正解どおりに答えると100%、正解・解説は採点のあとに返る", async () => {
    const set = POOL.sets.find((s) => s.id === "saa-p1-01")!;
    const answers = Object.fromEntries(set.questionIds.map((id) => [id, POOL.questions[id].answer]));
    const r = await submitGuestExam(set.id, answers);
    if (!r.ok) throw new Error(r.message);
    expect(r.rate).toBe(100);
    expect(r.items[0].explanation.length).toBeGreaterThan(0);
  });

  it("変な形の解答は「解答なし」として採点する（落ちない）", async () => {
    const r = await submitGuestExam("saa-p1-01", { "saa-0001": ["Z", "A", "A"], __proto__: ["A"], x: 1 });
    expect(r.ok).toBe(true);
  });

  it("範囲の外の回は採点しない（正解・解説を返さない）", async () => {
    const r = await submitGuestExam("saa-mock-02", {});
    expect(r).toMatchObject({ ok: false, needsLogin: true });
    expect(r).not.toHaveProperty("items");
  });
});
