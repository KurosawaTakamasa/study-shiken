/*
  サーバーアクション（actions.ts）の単体テスト。
  画面を通さずに直接呼んでも、解く前に正解・解説が返らないこと、採点する問題が回の ID から決まること
  （画面から送った ID の一覧は使わない）、届いた値の形を確かめることを確かめます。
  本物の content/（sets.json と見本の問題のファイル）を読みます。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

/** 問題と回のファイルの置き場所 */
const CONTENT = path.join(import.meta.dirname, "..", "..", "content");

/*
  "server-only" は、Next.js のビルドの中でだけ意味のある印で、Vitest からそのまま読み込むとエラーになる。
  テストでは中身のない部品に置き換える（vi.mock ＝ 読み込む部品を、テスト用のものに差しかえる Vitest の機能）
*/
vi.mock("server-only", () => ({}));

const { gradeSingle, getSingleQuestions, startExam, submitExam } = await import("./actions");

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

  it("模擬試験：正解をすべてマークすると満点（100点）、何もマークしないと0点", async () => {
    /*
      正解は key のファイルから組み立てる（問題を足しても、このテストを直さなくてよいように。2026-11-29 に、
      見本の5問だけの決め打ち〈45点〉から変えた）。回に入っている問題は sets.json から読む。
    */
    const sets = JSON.parse(fs.readFileSync(path.join(CONTENT, "sets", "sets.json"), "utf8")) as {
      sets: { id: string; sections: { questionIds: string[] }[] }[];
    };
    const mock = sets.sets.find((x) => x.id === "j1-mock-01")!;
    const answers: Record<string, Record<string, string>> = {};
    for (const id of mock.sections.flatMap((sec) => sec.questionIds)) {
      const key = JSON.parse(fs.readFileSync(path.join(CONTENT, "questions", "key", `${id}.json`), "utf8")) as {
        items: { blanks: string[]; answer: string[] }[];
      };
      answers[id] = {};
      for (const item of key.items) item.blanks.forEach((b, n) => (answers[id][b] = item.answer[n]));
    }
    const full = await submitExam("j1-mock-01", answers);
    expect(full).toMatchObject({ ok: true, earned: 100, points: 100 });
    const empty = await submitExam("j1-mock-01", "not an object");
    expect(empty).toMatchObject({ ok: true, earned: 0 });
  });
});

describe("1問ずつのモードのサーバーアクション（2026-11-30）", () => {
  /** key のファイルから、その問題の正解の解答を組み立てる */
  function correctAnswers(id: string): Record<string, string> {
    const key = JSON.parse(fs.readFileSync(path.join(CONTENT, "questions", "key", `${id}.json`), "utf8")) as {
      items: { blanks: string[]; answer: string[] }[];
    };
    const out: Record<string, string> = {};
    for (const item of key.items) item.blanks.forEach((b, n) => (out[b] = item.answer[n]));
    return out;
  }

  it("問題文だけが返り、正解・解説・状態は入っていない", async () => {
    const r = await getSingleQuestions(["j1-0001", "j1-0002"]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.questions.map((q) => q.id)).toEqual(["j1-0001", "j1-0002"]);
    const text = JSON.stringify(r);
    expect(text).not.toContain('"answer"');
    expect(text).not.toContain('"expl"');
    expect(text).not.toContain('"blankNotes"');
    expect(text).not.toContain('"status"');
  });

  it("知らない ID・形の違う値・多すぎる数は断る", async () => {
    expect(await getSingleQuestions(["../../etc/passwd"])).toMatchObject({ ok: false });
    expect(await getSingleQuestions("j1-0001")).toMatchObject({ ok: false });
    expect(await getSingleQuestions([])).toMatchObject({ ok: false });
    expect(await getSingleQuestions(Array.from({ length: 11 }, () => "j1-0001"))).toMatchObject({ ok: false });
    expect(await gradeSingle("j1-9999", {})).toMatchObject({ ok: false });
    expect(await gradeSingle({ id: "j1-0001" }, {})).toMatchObject({ ok: false });
  });

  it("正解をすべてマークすると正解。マークなし・おかしな値は不正解で、どちらも解説が届く", async () => {
    const ok = await gradeSingle("j1-0001", correctAnswers("j1-0001"));
    expect(ok).toMatchObject({ ok: true, correct: true });
    if (ok.ok) expect(ok.graded.earned).toBe(ok.graded.points);
    const ng = await gradeSingle("j1-0001", { ア: "99", イ: 1 });
    expect(ng).toMatchObject({ ok: true, correct: false });
    if (ng.ok) expect(ng.graded.expl.length).toBeGreaterThan(0);
  });
});
