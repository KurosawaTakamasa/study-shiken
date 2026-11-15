/*
  src/lib/playground-samples.ts（見本のプログラム）の単体テスト。
  見本は、初めての人が最初に実行するプログラムです。ここが動かないと「壊れている」と思われてしまうので、
  どの見本も、実行エンジン（shared/pseudo/）で期待どおりの結果になることを確かめます。
  期待する値は、プログラムを紙の上で1行ずつ追って求めたものです。
*/

import { describe, expect, it } from "vitest";

import { parsePseudo, runPseudo, type RunResult } from "../../shared/pseudo";
import { parseArgs } from "./playground-args";
import { PLAYGROUND_SAMPLES, type PlaygroundSample } from "./playground-samples";

/** 名前から見本を探す（なければテストを失敗させる） */
function sampleOf(id: string): PlaygroundSample {
  const sample = PLAYGROUND_SAMPLES.find((s) => s.id === id);
  if (!sample) throw new Error(`見本 ${id} がありません`);
  return sample;
}

/** 見本を、画面と同じやり方（entry があれば、引数の文字列を値に直して呼ぶ）で実行する */
function runSample(sample: PlaygroundSample): RunResult {
  if (sample.entry === null) return runPseudo(sample.source);
  const parsed = parseArgs(sample.args);
  if (!parsed.ok) throw new Error(`見本 ${sample.id} の引数が読めません：${parsed.message}`);
  return runPseudo(sample.source, { entry: { name: sample.entry, args: parsed.args } });
}

describe("見本のプログラム", () => {
  it("5〜6個あり、名前（id）が重なっていない", () => {
    expect(PLAYGROUND_SAMPLES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(PLAYGROUND_SAMPLES.map((s) => s.id)).size).toBe(PLAYGROUND_SAMPLES.length);
  });

  it("どの見本も文法が正しく、entry に書いた手続・関数がプログラムの中にある", () => {
    for (const sample of PLAYGROUND_SAMPLES) {
      const parsed = parsePseudo(sample.source);
      if (!parsed.ok) throw new Error(`見本 ${sample.id}：${parsed.error.message}`);
      if (sample.entry === null) {
        expect(parsed.hasTopLevel).toBe(true);
      } else {
        expect(parsed.procedures.map((p) => p.name)).toContain(sample.entry);
      }
    }
  });

  it("合計と平均：72 + 85 + 64 + 90 = 311、311 ÷ 4 = 77.75", () => {
    const result = runSample(sampleOf("sum"));
    expect(result.ok).toBe(true);
    expect(result.output).toEqual(["311", "77.75"]);
  });

  it("最大公約数：gcd(84, 36) → gcd(36, 12) → gcd(12, 0) → 12", () => {
    const result = runSample(sampleOf("gcd"));
    expect(result.ok && result.returnValue).toBe(12);
  });

  it("バブルソート：{5, 2, 9, 1, 6} が小さい順に並ぶ", () => {
    const result = runSample(sampleOf("bubble"));
    expect(result.ok).toBe(true);
    expect(result.output).toEqual(["{1, 2, 5, 6, 9}"]);
  });

  it("スタック：3・7・4 の順に積むと、4・7・3 の順に出てくる", () => {
    const result = runSample(sampleOf("stack"));
    expect(result.ok).toBe(true);
    expect(result.output).toEqual(["4", "7", "3"]);
  });

  it("文字列：banana の中の a は 3 個", () => {
    const result = runSample(sampleOf("string"));
    expect(result.ok && result.returnValue).toBe(3);
  });

  it("誤りの例：終わらない繰返しは、上限で止まって知らせる（kind が limit）", () => {
    const result = runSample(sampleOf("infinite-loop"));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe("limit");
  });
});
