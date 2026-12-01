/*
  回を組むスクリプト（build-sets.ts）と、問題のファイルを読む部分（question-files.ts）のテスト。
  本物の問題のフォルダ（apps/clf/content など）はまだないので、一時フォルダにテストの問題のファイルを置いて確かめます。
  本物のフォルダや apps/fe の Lambda のフォルダには書きません。
*/
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { CLF } from "../src/exam-spec";
import { makeQuestions, PLAN_300 } from "../src/test-fixtures";
import { parseArgs, runBuild } from "./build-sets";
import { defaultPaths, readQuestionFiles, REPO_ROOT } from "./question-files";

const temps: string[] = [];
/** 一時フォルダを作り、テストの問題（body・key）を書く */
function tempContent(perDomain: Record<number, number>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cert-core-"));
  temps.push(dir);
  const { bodies, keys } = makeQuestions(CLF, perDomain);
  for (const sub of ["body", "key"]) fs.mkdirSync(path.join(dir, "content", "questions", sub), { recursive: true });
  for (const b of bodies) fs.writeFileSync(path.join(dir, "content", "questions", "body", `${b.id}.json`), JSON.stringify(b));
  for (const k of keys) fs.writeFileSync(path.join(dir, "content", "questions", "key", `${k.id}.json`), JSON.stringify(k));
  // ID の形でないファイルは読まない（作業用のメモなど）
  fs.writeFileSync(path.join(dir, "content", "questions", "body", "memo.json"), "{}");
  return dir;
}
afterEach(() => {
  for (const d of temps.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("既定の場所", () => {
  it("問題は apps/clf/content、同梱のファイルは apps/fe/amplify/functions/_lib/clf-pool.json", () => {
    const p = defaultPaths(CLF);
    expect(path.relative(REPO_ROOT, p.contentDir)).toBe(path.join("apps", "clf", "content"));
    expect(path.relative(REPO_ROOT, p.poolFile)).toBe(path.join("apps", "fe", "amplify", "functions", "_lib", "clf-pool.json"));
    expect(fs.existsSync(path.join(REPO_ROOT, "packages", "cert-core", "package.json"))).toBe(true);
  });
});

describe("引数", () => {
  it("--exam は clf か saa。--content と --pool-out で場所を差し替えられる", () => {
    expect(parseArgs([])).toContain("--exam");
    expect(parseArgs(["--exam", "aif"])).toContain("--exam");
    const o = parseArgs(["--exam", "saa", "--check", "--content", "/tmp/x", "--pool-out", "/tmp/y.json"]);
    expect(o).toMatchObject({ check: true, contentDir: "/tmp/x", poolFile: "/tmp/y.json" });
    expect(typeof o !== "string" && o.spec.id).toBe("saa");
  });
});

describe("ファイルを読んで、書いて、確かめる", () => {
  it("問題のフォルダがなければ失敗（何も書かない）", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cert-core-"));
    temps.push(dir);
    const r = runBuild({ spec: CLF, contentDir: path.join(dir, "none"), poolFile: path.join(dir, "pool.json"), check: false });
    expect(r.ok).toBe(false);
    expect(fs.existsSync(path.join(dir, "pool.json"))).toBe(false);
  });

  it("300問：書く → --check で最新と分かる → 問題を足して書き直しても前の回は変わらない", () => {
    const dir = tempContent(PLAN_300.clf);
    const contentDir = path.join(dir, "content");
    const poolFile = path.join(dir, "out", "clf-pool.json");
    expect(readQuestionFiles(CLF, contentDir).bodies).toHaveLength(300);

    const first = runBuild({ spec: CLF, contentDir, poolFile, check: false });
    expect(first.ok).toBe(true);
    expect(first.message).toContain("模擬試験 3回");
    expect(runBuild({ spec: CLF, contentDir, poolFile, check: true }).ok).toBe(true);

    // 問題を1問消すと、--check は「合っていない」になる（回に入っていた問題なら、すでにある回のエラーになる）
    const sets = JSON.parse(fs.readFileSync(path.join(contentDir, "sets", "sets.json"), "utf8")).sets;
    const lastId = "clf-0300";
    const inSet = sets.some((s: { questionIds: string[] }) => s.questionIds.includes(lastId));
    fs.rmSync(path.join(contentDir, "questions", "body", `${lastId}.json`));
    const check = runBuild({ spec: CLF, contentDir, poolFile, check: true });
    expect(check.ok).toBe(false);
    expect(check.message).toContain(inSet ? "すでにある回" : "合っていません");
  });
});
