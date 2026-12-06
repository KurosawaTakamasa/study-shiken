/*
  配信の問題の生成ファイルを作るスクリプト（build-sns.ts）のテスト。
  本物のフォルダ（apps/<試験>/content/sns）は別の担当が問題を作っている最中なので、一時フォルダで確かめます（本物には書かない）。
*/
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { runSnsBuild } from "./build-sns";

const temps: string[] = [];
afterEach(() => {
  for (const dir of temps.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

/** 一時フォルダに、CLF の配信の問題を1問置く */
function tempSns(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cert-sns-"));
  temps.push(dir);
  fs.mkdirSync(path.join(dir, "body"));
  fs.mkdirSync(path.join(dir, "key"));
  const body = { id: "clf-sns-0001", exam: "clf", domain: 1, topic: "t", level: "basic", status: "draft", question: "q", choices: ["1", "2", "3", "4"], answerCount: 1 };
  fs.writeFileSync(path.join(dir, "body", "clf-sns-0001.json"), JSON.stringify(body));
  fs.writeFileSync(path.join(dir, "key", "clf-sns-0001.json"), JSON.stringify({ id: "clf-sns-0001", answer: ["C"], explanation: "e" }));
  return dir;
}

describe("配信の問題の生成ファイル", () => {
  it("本文だけ・正解だけのファイルと、空の予定を書く。--check で最新かを確かめる", () => {
    const dir = tempSns();
    expect(runSnsBuild("clf", true, dir).ok).toBe(false); // まだ書いていない
    expect(runSnsBuild("clf", false, dir)).toMatchObject({ ok: true });
    const bodies = fs.readFileSync(path.join(dir, "bodies.generated.json"), "utf8");
    expect(bodies).toContain("clf-sns-0001");
    expect(bodies).not.toContain('"answer"'); // 本文のファイルに正解は入らない
    expect(JSON.parse(fs.readFileSync(path.join(dir, "keys.generated.json"), "utf8"))[0].answer).toEqual(["C"]);
    expect(fs.readFileSync(path.join(dir, "queue.json"), "utf8")).toBe("[]\n");
    expect(runSnsBuild("clf", true, dir).ok).toBe(true);

    // 問題を直したのに作り直していなければ、--check で気づける
    fs.writeFileSync(path.join(dir, "key", "clf-sns-0001.json"), JSON.stringify({ id: "clf-sns-0001", answer: ["D"], explanation: "e" }));
    expect(runSnsBuild("clf", true, dir).ok).toBe(false);
  });

  it("予定に誤りがあれば書かない", () => {
    const dir = tempSns();
    const bad = [{ date: "2026-12-08", questionId: "clf-sns-0001", xText: "タグなし", altText: "a", approved: true }];
    fs.writeFileSync(path.join(dir, "queue.json"), JSON.stringify(bad));
    const r = runSnsBuild("clf", false, dir);
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/status が draft/);
    expect(fs.existsSync(path.join(dir, "bodies.generated.json"))).toBe(false);
  });
});
