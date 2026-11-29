/*
  サーバーアクション（actions.ts）の単体テスト。
  画面を通さずに直接呼んでも、解く前に正解・解説が返らないこと、採点する問題が回の ID から決まること
  （画面から送った ID の一覧は使わない）、届いた値の形を確かめることを確かめます。
  本物の content/（sets.json と見本の問題のファイル）を読みます。
*/
import { describe, expect, it, vi } from "vitest";

/*
  "server-only" は、Next.js のビルドの中でだけ意味のある印で、Vitest からそのまま読み込むとエラーになる。
  テストでは中身のない部品に置き換える（vi.mock ＝ 読み込む部品を、テスト用のものに差しかえる Vitest の機能）
*/
vi.mock("server-only", () => ({}));

const { startExam, submitExam } = await import("./actions");

describe("サーバーアクション", () => {
  it("模擬試験 第1回は始められ、返る問題に正解・解説が入っていない", async () => {
    const r = await startExam("j1-mock-01");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.minutes).toBe(60);
    expect(r.questions.length).toBeGreaterThan(0);
    const text = JSON.stringify(r);
    expect(text).not.toContain('"answer"');
    expect(text).not.toContain('"expl"');
    expect(text).not.toContain('"blankNotes"');
    expect(text).not.toContain('"status"');
  });

  it("知らない回の ID・形の違う値は断る", async () => {
    expect(await startExam("../../etc/passwd")).toMatchObject({ ok: false });
    expect(await startExam(123)).toMatchObject({ ok: false });
    expect(await submitExam(null, {})).toMatchObject({ ok: false });
  });

  it("採点する問題は回の ID で決まり、回にない問題の解答は無視する", async () => {
    // 論点 S01 の練習には j1-0002 だけが入っている。j1-0001 の解答を送っても採点されない
    const r = await submitExam("j1-t-S01-01", { "j1-0001": { ア: "2" }, "j1-0002": { ア: "2", イ: "0", ウ: "1" } });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.questions.map((q) => q.id)).toEqual(["j1-0002"]);
    expect(r.earned).toBe(5);
    expect(r.points).toBe(5);
    // 提出のあとには解説が届く
    expect(r.questions[0].expl.length).toBeGreaterThan(0);
  });

  it("模擬試験：正解をすべてマークすると満点、何もマークしないと0点", async () => {
    const full = await submitExam("j1-mock-01", {
      "j1-0001": { ア: "2", イ: "1", ウ: "3", エ: "6", オ: "1", カ: "3", キ: "2", ク: "0" },
      "j1-0002": { ア: "2", イ: "0", ウ: "1" },
      "j1-0003": { ア: "2", イ: "4", ウ: "1", エ: "5", オ: "0" },
      "j1-0004": { ア: "2", イ: "6", ウ: "4" },
      "j1-0005": { ア: "1", イ: "2", ウ: "2", エ: "0", オ: "1" },
    });
    expect(full).toMatchObject({ ok: true, earned: 45, points: 45 });
    const empty = await submitExam("j1-mock-01", "not an object");
    expect(empty).toMatchObject({ ok: true, earned: 0 });
  });
});
