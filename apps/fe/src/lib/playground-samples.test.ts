/*
  src/lib/playground-samples.ts（見本のプログラム）の単体テスト。
  見本は、初めての人が最初に実行するプログラムです。ここが動かないと「壊れている」と思われてしまうので、
  どの見本も、実行エンジン（shared/pseudo/）で期待どおりの結果になることを確かめます。
  期待する値は、プログラムを紙の上で1行ずつ追って求めたものです。

  最後に、見本が「問題プール・配信専用の問題のプログラムを写していない」ことも確かめます
  （playground-samples.ts の先頭の決まり）。この画面はだれでも見られるので、問題のプログラムに似すぎると、
  解く前に中身が分かってしまうためです。
*/

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { parsePseudo, runPseudo, type RunResult } from "../../shared/pseudo";
import { parseArgs } from "./playground-args";
import { groupSamplesByCategory, PLAYGROUND_SAMPLES, type PlaygroundSample } from "./playground-samples";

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
  it("10個以上あり、名前（id）が重ならず、どれも分野（category）と見どころ（point）がある", () => {
    expect(PLAYGROUND_SAMPLES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(PLAYGROUND_SAMPLES.map((s) => s.id)).size).toBe(PLAYGROUND_SAMPLES.length);
    for (const sample of PLAYGROUND_SAMPLES) {
      expect(sample.category.trim(), `見本 ${sample.id} の category`).not.toBe("");
      expect(sample.point.trim(), `見本 ${sample.id} の point`).not.toBe("");
    }
  });

  it("クラスの書き方（クラス: 名前）の見本が「クラスとリスト」の分野にある", () => {
    const classSamples = PLAYGROUND_SAMPLES.filter((s) => s.category === "クラスとリスト");
    expect(classSamples.length).toBeGreaterThanOrEqual(1);
    expect(classSamples.some((s) => s.source.split("\n").some((row) => row.startsWith("クラス: ")))).toBe(true);
  });

  it("分野ごとのまとめ：最初に出てきた順に並び、どの見本もちょうど1回ずつ入る", () => {
    const groups = groupSamplesByCategory();
    expect(groups[0].category).toBe(PLAYGROUND_SAMPLES[0].category);
    expect(groups.flatMap((g) => g.samples.map((s) => s.id)).sort()).toEqual(PLAYGROUND_SAMPLES.map((s) => s.id).sort());
    // 同じ分野が2つのまとまりに分かれていない
    expect(new Set(groups.map((g) => g.category)).size).toBe(groups.length);
    // 分野は、問題プールで多い分野を含む
    expect(groups.map((g) => g.category)).toEqual(
      expect.arrayContaining(["基本", "探索と整列", "スタックとキュー", "クラスとリスト", "二次元配列", "再帰", "誤りの例"]),
    );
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

  it("クラスの継承（2026-12-13）：親のメソッドの中から呼んでも、子で上書きしたメソッドが動く", () => {
    const result = runSample(sampleOf("class-inherit"));
    expect(result.ok).toBe(true);
    expect(result.output).toEqual(["カレー 520円", "からあげ定食 580円"]);
  });

  it("線形探索：{14, 3, 27, 8, 19} の中の 8 は 4 番目", () => {
    const result = runSample(sampleOf("linear-search"));
    expect(result.ok && result.returnValue).toBe(4);
  });

  it("二分探索：範囲 1〜8 → naka 4（210 < 300）→ 範囲 5〜8 → naka 6 で見つかる", () => {
    const result = runSample(sampleOf("binary-search"));
    expect(result.ok && result.returnValue).toBe(6);
  });

  it("挿入ソート：{7, 3, 8, 1, 5} が小さい順に並ぶ", () => {
    const result = runSample(sampleOf("insertion-sort"));
    expect(result.ok).toBe(true);
    expect(result.output).toEqual(["{1, 3, 5, 7, 8}"]);
  });

  it("キュー：A・B と並び、A を呼んだあとに C が並んでも、A・B・C の順に呼ばれる", () => {
    const result = runSample(sampleOf("queue"));
    expect(result.ok).toBe(true);
    expect(result.output).toEqual(["A", "B", "C"]);
  });

  it("クラスで作る単方向リスト：先頭から tsugi をたどって、つないだ順に出力する", () => {
    const result = runSample(sampleOf("class-list"));
    expect(result.ok).toBe(true);
    expect(result.output).toEqual(["にんじん", "たまねぎ", "じゃがいも"]);
  });

  it("二次元配列：行ごとの合計は 6+8+7=21、9+7+10=26、5+10+4=19", () => {
    const result = runSample(sampleOf("row-sum"));
    expect(result.ok).toBe(true);
    expect(result.output).toEqual(["21", "26", "19"]);
  });
});

/*
  ここから下は、「問題のプログラムを写していない」ことの確かめです。
  問題プール（content/questions/body/*.json）と配信専用の問題（content/sns/body/*.json）の
  code ブロック（blocks の中の { t: "code", text: … }）を、読むだけで読み込みます（ファイルは書き換えません）。

  比べ方：見本の行のうち、空白を除いて8文字以上の行（「endif」のような、どのプログラムにもある短い行は除く）について、
  「1つの問題の code ブロックに、空白を除いて同じ行がある」割合を出し、どの問題とも 50% 未満であることを確かめます。
  空白を除くのは、字下げの深さがちがうだけで「別の行」と見なさないようにするためです。
*/
describe("見本は、問題のプログラムを写していない", () => {
  const ROOT = join(__dirname, "..", "..");

  /** 空白（半角・全角とも）を取り除く */
  function squash(text: string): string {
    return text.replace(/[\s\u3000]/g, "");
  }

  /**
   * フォルダの中の問題の JSON を読み、問題ごとに「code ブロックの行（空白を除いたもの）の集合」を作る。
   * JSON.parse に失敗するファイルは、別の作業で書いている途中のものなので読み飛ばします。
   */
  function loadCodeLines(dir: string): { id: string; lines: Set<string> }[] {
    const result: { id: string; lines: Set<string> }[] = [];
    let files: string[];
    try {
      files = readdirSync(dir).filter((f) => f.endsWith(".json"));
    } catch {
      return result; // フォルダがない（まだ作られていない）ときは、比べるものがない
    }
    for (const file of files) {
      let question: { blocks?: { t?: string; text?: string }[] };
      try {
        question = JSON.parse(readFileSync(join(dir, file), "utf8"));
      } catch {
        continue; // 書きかけのファイル
      }
      const lines = new Set<string>();
      for (const block of question.blocks ?? []) {
        if (block.t !== "code" || typeof block.text !== "string") continue;
        for (const row of block.text.split("\n")) lines.add(squash(row));
      }
      if (lines.size > 0) result.push({ id: file, lines });
    }
    return result;
  }

  const questions = [
    ...loadCodeLines(join(ROOT, "content", "questions", "body")),
    ...loadCodeLines(join(ROOT, "content", "sns", "body")),
  ];

  it("問題のプログラムを読み込めている（読み込めないと、確かめたことにならない）", () => {
    expect(questions.length).toBeGreaterThan(100);
  });

  it("どの見本も、1つの問題の code ブロックと同じ行が 50% 未満", () => {
    for (const sample of PLAYGROUND_SAMPLES) {
      // コメントの行は比べない（説明の文で、プログラムの中身ではないため）
      const rows = sample.source
        .split("\n")
        .map(squash)
        .filter((row) => row.length >= 8 && !row.startsWith("//"));
      if (rows.length === 0) continue;
      for (const question of questions) {
        const same = rows.filter((row) => question.lines.has(row)).length;
        expect(same / rows.length, `見本 ${sample.id} と ${question.id}（同じ行 ${same}/${rows.length}）`).toBeLessThan(0.5);
      }
    }
  });
});
