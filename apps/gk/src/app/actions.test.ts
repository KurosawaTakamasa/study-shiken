/*
  ゲストの出題・採点（src/app/actions.ts のサーバーアクション）の単体テスト。
  サーバーアクションはだれでも好きな値で呼べるので、次を確かめます（CLAUDE.md のルール1・2）。
    - ゲストが解ける回（模擬試験の第1回・各分野の練習の第1回）だけ、問題文を返す
    - 返す問題文に、正解・解説の項目が入っていない
    - 範囲の外の回・知らない回は断る
    - 採点はサーバーで行い、変な形の解答でも落ちない

  ■ G検定の回（2026-12-13 の GK-4）
    reviewed の 165問から、模擬試験 第1回（145問・100分）と、分野別の練習（各分野の第1回、問題の多い分野は第2回も）を組んでいます
    （npm run sets:build -w @study-shiken/cert-core -- --exam gk）。模擬試験の第2回は、第2弾の問題（GK-7）ができてから組みます。
    回のファイルを空にしたときに備えて、回を前提にしたテストは AIB と同じく HAS_SETS で飛ばせる形のままにしています。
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
    const r = await startGuestExam("gk-mock-01");
    if (!r.ok) throw new Error(r.message);
    // オンライン試験と同じ 100分・145問（docs/spec/21-g-kentei.md 1章の決定 Q4）
    expect(r.minutes).toBe(100);
    expect(r.questions).toHaveLength(145);
    for (const q of r.questions) {
      expect(Object.keys(q).sort()).toEqual(expect.arrayContaining(["answerCount", "choices", "domain", "id", "question", "topic"]));
      expect(q).not.toHaveProperty("answer");
      expect(q).not.toHaveProperty("explanation");
      expect(q).not.toHaveProperty("expl");
      expect(q).not.toHaveProperty("choiceNotes");
      // G検定は4択（A〜D）だけ
      expect(q.choices).toHaveLength(4);
      expect(q.answerCount).toBe(1);
    }
  });

  it.runIf(HAS_SETS)("10の分野の練習の第1回は解ける。第2回はログインが要る", async () => {
    for (let d = 1; d <= 10; d++) expect((await startGuestExam(`gk-p${d}-01`)).ok, `分野${d}`).toBe(true);
    // 第2回がある分野（分野3・5・6・10）の第2回は、ログインが要る
    for (const id of ["gk-p3-02", "gk-p10-02"]) {
      const r = await startGuestExam(id);
      expect(r).toMatchObject({ ok: false, needsLogin: true });
    }
  });

  it("知らない回・ほかの試験の回・形のちがう値は断る", async () => {
    for (const id of ["gk-mock-99", "gk-mock-02", "aib-mock-01", "sc-p1-01", "clf-p1-01", "__proto__", 1, null]) {
      expect((await startGuestExam(id)).ok).toBe(false);
    }
  });
});

describe.runIf(HAS_SETS)("ゲストの採点", () => {
  it("正解どおりに答えると100%、正解・解説は採点のあとに返る", async () => {
    const set = POOL.sets.find((s) => s.id === "gk-p1-01")!;
    const answers = Object.fromEntries(set.questionIds.map((id) => [id, POOL.questions[id].answer]));
    const r = await submitGuestExam(set.id, answers);
    if (!r.ok) throw new Error(r.message);
    expect(r.rate).toBe(100);
    expect(r.items[0].explanation.length).toBeGreaterThan(0);
  });

  it("変な形の解答は「解答なし」として採点する（落ちない）", async () => {
    const r = await submitGuestExam("gk-p1-01", { "gk-0001": ["Z", "A", "A"], __proto__: ["A"], x: 1 });
    expect(r.ok).toBe(true);
  });

  it("範囲の外の回・ほかの試験の回は採点しない（正解・解説を返さない）", async () => {
    // ほかの試験（AIB）の回の ID を送っても、G検定の問題のファイルにはないので断る（試験の取り違えを防ぐ）
    const other = await submitGuestExam("aib-p1-01", {});
    expect(other.ok).toBe(false);
    expect(other).not.toHaveProperty("items");
    const r = await submitGuestExam("gk-p3-02", {});
    expect(r).toMatchObject({ ok: false, needsLogin: true });
    expect(r).not.toHaveProperty("items");
  });
});
