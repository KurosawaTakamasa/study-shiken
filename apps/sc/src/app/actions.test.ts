/*
  ゲストの出題・採点（src/app/actions.ts のサーバーアクション）の単体テスト。
  サーバーアクションはだれでも好きな値で呼べるので、次を確かめます（CLAUDE.md のルール1・2）。
    - ゲストが解ける回（模擬試験の第1回・各分野の練習の第1回）だけ、問題文を返す
    - 返す問題文に、正解・解説の項目が入っていない
    - 範囲の外の回・知らない回は断る
    - 採点はサーバーで行い、変な形の解答でも落ちない

  ■ 回がまだない間（2026-12-05）
    SC の問題は作っている途中で、問題がそろってから回を組むため、回の一覧は空です。
    回があることを前提にしたテストは、回ができるまで飛ばします（HAS_SETS）。問題が reviewed になって
    回を作り直す（npm run sets:build -w @study-shiken/cert-core -- --exam sc）と、自動で動くようになります。
  ■ 記号は ア〜エ（SC の試験の設定の labels）。AWS の記号（A など）は「解答なし」として扱う
    「知らない回は断る」のテストは、回がなくても意味があるので、いつも動かします。
*/
import { vi, describe, expect, it } from "vitest";

// "server-only" は、Next.js のビルドの外（Vitest）では読み込むとエラーになるので、空のものに置きかえる
vi.mock("server-only", () => ({}));

import { startGuestExam, submitGuestExam } from "./actions";
import { POOL } from "@/lib/pool.server";

/** 回が1つでもあるか（ないときは、回を前提にしたテストを飛ばす。上の説明） */
const HAS_SETS = POOL.sets.length > 0;

describe("ゲストの出題", () => {
  it.runIf(HAS_SETS)("模擬試験の第1回は、問題文だけを返す（正解・解説の項目がない）", async () => {
    const r = await startGuestExam("sc-mock-01");
    if (!r.ok) throw new Error(r.message);
    expect(r.minutes).toBe(35);
    expect(r.questions).toHaveLength(25);
    for (const q of r.questions) {
      expect(Object.keys(q).sort()).toEqual(expect.arrayContaining(["answerCount", "choices", "domain", "id", "question", "topic"]));
      expect(q).not.toHaveProperty("answer");
      expect(q).not.toHaveProperty("explanation");
      expect(q).not.toHaveProperty("expl");
      expect(q).not.toHaveProperty("choiceNotes");
    }
  });

  it.runIf(HAS_SETS)("各分野の練習の第1回は解ける。第2回・模擬試験の第2回はログインが要る", async () => {
    for (const d of [1, 2, 3, 4, 5, 6, 7]) expect((await startGuestExam(`sc-p${d}-01`)).ok).toBe(true);
    for (const id of ["sc-p1-02", "sc-mock-02"]) {
      const r = await startGuestExam(id);
      expect(r).toMatchObject({ ok: false, needsLogin: true });
    }
  });

  it("知らない回・ほかの試験の回・形のちがう値は断る", async () => {
    for (const id of ["sc-mock-99", "aib-mock-01", "saa-mock-01", "__proto__", 1, null]) {
      expect((await startGuestExam(id)).ok).toBe(false);
    }
  });
});

describe.runIf(HAS_SETS)("ゲストの採点", () => {
  it("正解どおりに答えると100%、正解・解説は採点のあとに返る", async () => {
    const set = POOL.sets.find((s) => s.id === "sc-p1-01")!;
    const answers = Object.fromEntries(set.questionIds.map((id) => [id, POOL.questions[id].answer]));
    const r = await submitGuestExam(set.id, answers);
    if (!r.ok) throw new Error(r.message);
    expect(r.rate).toBe(100);
    expect(r.items[0].explanation.length).toBeGreaterThan(0);
  });

  it("変な形の解答は「解答なし」として採点する（落ちない）", async () => {
    const set = POOL.sets.find((s) => s.id === "sc-p1-01")!;
    const first = set.questionIds[0];
    const r = await submitGuestExam(set.id, { [first]: ["Z", "A", "ア", "ア"], __proto__: ["ア"], x: 1 });
    expect(r.ok).toBe(true);
  });

  it("AWS の記号（A〜E）だけの解答は、解答なしとして採点する（SC の記号は ア〜エ）", async () => {
    const set = POOL.sets.find((s) => s.id === "sc-p1-01")!;
    const answers = Object.fromEntries(set.questionIds.map((id) => [id, ["A"]]));
    const r = await submitGuestExam(set.id, answers);
    if (!r.ok) throw new Error(r.message);
    expect(r.rate).toBe(0);
    for (const item of r.items) expect(item.selected).toEqual([]);
  });

  it("範囲の外の回は採点しない（正解・解説を返さない）", async () => {
    const r = await submitGuestExam("sc-mock-02", {});
    expect(r).toMatchObject({ ok: false, needsLogin: true });
    expect(r).not.toHaveProperty("items");
  });
});
