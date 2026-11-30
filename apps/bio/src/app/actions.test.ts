/*
  サーバーアクション（src/app/actions.ts）の単体テスト。
  サーバーアクションは、だれでも好きな値で呼べる「公開の入口」なので、
    1. 始めたときの応答に、正解・解説が入っていない
    2. 知らない回・おかしな形の値は断る
    3. 採点のあとにだけ、正解・解説が返る
  ことを、画面を通さずに直接呼んで確かめます。
  "server-only" はテストの中では読み込めない（Next.js の外なので）ため、空のものに差し替えます。
*/
import { expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { getSingleQuestions, gradeSingle, startExam, submitExam } = await import("./actions");

/**
  content/sets/sets.json にある模擬試験 第1回。
  2026-11-29 に問題が reviewed（開発者の確認済み）になり、見本の回（bio-kiso-mock-sample）がなくなったので、正式な回の ID にした。
*/
const SET_ID = "bio-kiso-mock-01";

test("始めたときの応答には、問題文だけが入り、正解・解説・状態は入っていない", async () => {
  const r = await startExam(SET_ID);
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.questions.length).toBeGreaterThan(0);
  const text = JSON.stringify(r);
  expect(text).not.toContain('"answer"');
  expect(text).not.toContain('"expl"');
  expect(text).not.toContain('"choiceNotes"');
  expect(text).not.toContain('"sources"');
  expect(text).not.toContain('"status"');
});

test("知らない回・おかしな形の ID は断る（ファイルの場所を書いた ID も）", async () => {
  for (const id of ["nope", 123, null, { id: SET_ID }, "../../etc/passwd"]) {
    expect(await startExam(id)).toEqual({ ok: false, message: "回が見つかりません。" });
    expect(await submitExam(id, {})).toEqual({ ok: false, message: "回が見つかりません。" });
  }
});

test("採点：何も答えないと0点。結果には正解と解説が入る", async () => {
  const r = await submitExam(SET_ID, {});
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.earned).toBe(0);
  expect(r.max).toBeGreaterThan(0);
  expect(r.items[0].parts[0].answer.length).toBeGreaterThan(0);
  expect(r.items[0].parts[0].expl.length).toBeGreaterThan(0);
});

test("採点：正解を送ると満点。形の違う解答は捨てて未解答として採点する", async () => {
  const blank = await submitExam(SET_ID, {});
  if (!blank.ok) throw new Error("採点できません");
  // いったん正解を取り出して、それを解答として送る
  const answers: Record<string, unknown> = {};
  for (const item of blank.items) for (const p of item.parts) p.answer.forEach((a, i) => (answers[`${item.id}:${p.no}:${i + 1}`] = a));
  const full = await submitExam(SET_ID, answers);
  expect(full.ok && full.earned === full.max).toBe(true);

  const broken = await submitExam(SET_ID, { ...answers, [Object.keys(answers)[0]]: "0" });
  expect(broken.ok && broken.earned < broken.max).toBe(true);
});

/* ---------------- 1問ずつのモード（2026-11-30） ---------------- */

test("1問ずつ：問題文だけが返り、正解・解説・状態は入っていない", async () => {
  const r = await getSingleQuestions(["bio-0001", "bio-0002"]);
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.questions.map((q) => q.id)).toEqual(["bio-0001", "bio-0002"]);
  const text = JSON.stringify(r);
  for (const name of ['"answer"', '"expl"', '"choiceNotes"', '"sources"', '"status"']) expect(text).not.toContain(name);
});

test("1問ずつ：知らない ID・形の違う値・多すぎる数は断る", async () => {
  for (const ids of [["../../etc/passwd"], "bio-0001", [], Array.from({ length: 11 }, () => "bio-0001")]) {
    expect(await getSingleQuestions(ids)).toEqual({ ok: false, message: "問題が見つかりません。" });
  }
  expect(await gradeSingle("bio-9999", {})).toMatchObject({ ok: false });
  expect(await gradeSingle({ id: "bio-0001" }, {})).toMatchObject({ ok: false });
});

test("1問ずつ：正解を送ると正解（満点）、何も答えないと不正解。どちらも解説が届く", async () => {
  const blank = await gradeSingle("bio-0001", {});
  if (!blank.ok) throw new Error("採点できません");
  expect(blank.correct).toBe(false);
  expect(blank.graded.parts[0].expl.length).toBeGreaterThan(0);
  const answers: Record<string, number> = {};
  for (const p of blank.graded.parts) p.answer.forEach((a, i) => (answers[`bio-0001:${p.no}:${i + 1}`] = a));
  const full = await gradeSingle("bio-0001", answers);
  expect(full).toMatchObject({ ok: true, correct: true });
});
