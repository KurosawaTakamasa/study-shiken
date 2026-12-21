/*
  ゲストの出題・採点（src/app/actions.ts のサーバーアクション）の単体テスト（SAA のアプリの同じテストを写して作った。2026-12-21）。
  サーバーアクションはだれでも好きな値で呼べるので、次を確かめます（CLAUDE.md のルール1・2）。
    - ゲストが解ける回（模擬試験の第1回・各分野の練習の第1回）だけ、問題文を返す
    - 返す問題文に、正解・解説の項目が入っていない
    - 範囲の外の回・知らない回は断る
    - 採点はサーバーで行い、変な形の解答でも落ちない

  ■ 回がまだないとき（2026-12-21 にサイトを作ったとき）
    問題はまだない（別の担当が変換する）ので、回も0です。回を開いて解くテストは、回ができるまで飛ばします（HAS_SETS）。
    回がなくても確かめられること（知らない回・ほかの試験の回を断る）は、いつも確かめます。
*/
import { vi, describe, expect, it } from "vitest";

// "server-only" は、Next.js のビルドの外（Vitest）では読み込むとエラーになるので、空のものに置きかえる
vi.mock("server-only", () => ({}));

import { startGuestExam, submitGuestExam } from "./actions";
import { POOL } from "@/lib/pool.server";

/** 回がもうあるか（問題を変換して回を組むまでは false） */
const HAS_SETS = POOL.sets.length > 0;

describe("ゲストの出題", () => {
  it.skipIf(!HAS_SETS)("模擬試験の第1回は、問題文だけを返す（正解・解説の項目がない）", async () => {
    const r = await startGuestExam("dva-mock-01");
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

  it.skipIf(!HAS_SETS)("各分野の練習の第1回は解ける。第2回・模擬試験の第2回はログインが要る", async () => {
    for (const d of [1, 2, 3, 4]) expect((await startGuestExam(`dva-p${d}-01`)).ok).toBe(true);
    for (const id of ["dva-p1-02", "dva-mock-02"]) {
      const r = await startGuestExam(id);
      expect(r).toMatchObject({ ok: false, needsLogin: true });
    }
  });

  it("知らない回・ほかの試験の回・形のちがう値は断る", async () => {
    for (const id of ["dva-mock-99", "saa-mock-01", "clf-mock-01", "aif-mock-01", "__proto__", 1, null]) {
      expect((await startGuestExam(id)).ok).toBe(false);
    }
  });

  // 回ができたら、上のテストで確かめるので飛ばす
  it.skipIf(HAS_SETS)("回がまだないとき、模擬試験の第1回の ID でも問題を返さない（回ができるまで）", async () => {
    expect((await startGuestExam("dva-mock-01")).ok).toBe(false);
  });
});

describe("ゲストの採点", () => {
  it.skipIf(!HAS_SETS)("正解どおりに答えると100%、正解・解説は採点のあとに返る", async () => {
    const set = POOL.sets.find((s) => s.id === "dva-p1-01")!;
    const answers = Object.fromEntries(set.questionIds.map((id) => [id, POOL.questions[id].answer]));
    const r = await submitGuestExam(set.id, answers);
    if (!r.ok) throw new Error(r.message);
    expect(r.rate).toBe(100);
    expect(r.items[0].explanation.length).toBeGreaterThan(0);
  });

  it.skipIf(!HAS_SETS)("変な形の解答は「解答なし」として採点する（落ちない）", async () => {
    const r = await submitGuestExam("dva-p1-01", { "dva-0001": ["Z", "A", "A"], __proto__: ["A"], x: 1 });
    expect(r.ok).toBe(true);
  });

  it("範囲の外の回・知らない回は採点しない（正解・解説を返さない）", async () => {
    for (const id of ["dva-mock-02", "dva-mock-99", "saa-p1-01"]) {
      const r = await submitGuestExam(id, {});
      expect(r.ok).toBe(false);
      expect(r).not.toHaveProperty("items");
    }
  });
});
