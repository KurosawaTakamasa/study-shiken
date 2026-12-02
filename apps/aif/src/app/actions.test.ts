/*
  ゲストのサーバーアクション（actions.ts）の単体テスト（MX-7 後半）。
  画面を通さずに直接呼んでも、ゲストの範囲の外の回は断られること、解く前に正解が返らないこと、
  採点する問題が回の ID から決まること（画面から送った ID の一覧は使わない）を確かめます。
  本物の問題（scripts/build-sets.ts が作る ../api/src/content/aif-pool.json。src/lib/questions.server.ts が取り込む）を使います。
*/
import { describe, expect, it, vi } from "vitest";

/*
  "server-only" は、Next.js のビルドの中でだけ意味のある印で、Vitest からそのまま読み込むとエラーになる。
  テストでは中身のない部品に置き換える（vi.mock ＝ 読み込む部品を、テスト用のものに差しかえる Vitest の機能）
*/
vi.mock("server-only", () => ({}));

const { startGuestExam, submitGuestExam } = await import("./actions");

describe("ゲストのサーバーアクション", () => {
  it("模擬試験 第1回は始められ、返る問題に正解・解説が入っていない", async () => {
    const r = await startGuestExam("aif-mock-01");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.questions).toHaveLength(65);
    expect(r.minutes).toBe(90);
    const text = JSON.stringify(r);
    expect(text).not.toContain('"answer"');
    expect(text).not.toContain('"explanation"');
  });

  it("ゲストの範囲の外の回は、始めることも採点することも断る", async () => {
    for (const id of ["aif-mock-02", "aif-p1-02"]) {
      const s = await startGuestExam(id);
      expect(s).toMatchObject({ ok: false, needsLogin: true });
      const g = await submitGuestExam(id, {});
      expect(g).toMatchObject({ ok: false, needsLogin: true });
    }
  });

  it("知らない回の ID・形の違う値は断る", async () => {
    expect(await startGuestExam("../../etc/passwd")).toMatchObject({ ok: false });
    expect(await startGuestExam(123)).toMatchObject({ ok: false });
  });

  it("採点する問題は回の ID で決まり、回にない問題の解答は無視する", async () => {
    const r = await submitGuestExam("aif-p1-01", { "aif-0439": ["A"] }); // aif-0439 は分野1の練習 第1回に入っていない
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.total).toBe(10);
    expect(r.items.some((i) => i.id === "aif-0439")).toBe(false);
    expect(r.items.every((i) => i.selected.length === 0)).toBe(true);
  });
});
