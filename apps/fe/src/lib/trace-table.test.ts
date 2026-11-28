/*
  解説のトレース表を表のブロックに直す処理（trace-table.ts）の単体テストです。
  中央揃えにする列の決め方と、問題プールの本物のトレース表がすべて表のブロックに直せることを確かめます。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { questionKeySchema } from "../../shared/types/question-schema";
import { SHORT_CELL_MAX, centeredTraceColumns, traceTableToBlock } from "./trace-table";

describe("centeredTraceColumns", () => {
  it("セルが全部短い列だけを中央揃えにする", () => {
    const table = {
      caption: "",
      head: ["i", "説明"],
      rows: [
        ["1", "e.next ← p.next，p.next ← e（挿入後：1 → 3 → 5）"],
        ["2", "短い"],
      ],
    };
    expect(centeredTraceColumns(table)).toEqual([0]);
  });

  it("ちょうど上限の文字数は短いとみなし、1文字でも超えたら折り返す列にする", () => {
    const just = "あ".repeat(SHORT_CELL_MAX);
    const over = "あ".repeat(SHORT_CELL_MAX + 1);
    expect(centeredTraceColumns({ caption: "", head: ["a", "b"], rows: [[just, over]] })).toEqual([0]);
  });

  it("絵文字は1文字として数える", () => {
    // 文字列の .length では絵文字1つが2と数えられ、上限を超えたように見えてしまう
    const emoji = "😀".repeat(SHORT_CELL_MAX);
    expect(centeredTraceColumns({ caption: "", head: ["a"], rows: [[emoji]] })).toEqual([0]);
  });

  it("セルが足りない行があっても止まらない（空の文字として扱う）", () => {
    expect(centeredTraceColumns({ caption: "", head: ["a", "b"], rows: [["1"]] })).toEqual([0, 1]);
  });
});

describe("traceTableToBlock", () => {
  it("題・見出し・行をそのまま写し、中央揃えの列を付ける", () => {
    const block = traceTableToBlock({
      caption: "reverse({1, 2, 3}) の交換のようす",
      head: ["i", "交換後の data"],
      rows: [
        ["開始", "{1, 2, 3}"],
        ["1", "{3, 2, 1}"],
      ],
    });
    expect(block).toEqual({
      t: "table",
      caption: "reverse({1, 2, 3}) の交換のようす",
      head: ["i", "交換後の data"],
      rows: [
        ["開始", "{1, 2, 3}"],
        ["1", "{3, 2, 1}"],
      ],
      center: [0, 1],
    });
  });

  it("題が空のときは caption を付けない", () => {
    const block = traceTableToBlock({ caption: "", head: ["i"], rows: [["1"]] });
    expect(block).not.toHaveProperty("caption");
  });

  it("問題プールのトレース表は、どれも表のブロックに直せる", () => {
    // 本物のデータで確かめる（新しい問題を足したときに、形の違うトレース表が混ざっていないか）
    const dir = path.join(process.cwd(), "content", "questions", "key");
    let count = 0;
    for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
      const key = questionKeySchema.parse(JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")));
      if (!key.traceTable) continue;
      const block = traceTableToBlock(key.traceTable);
      expect(block.head.length, name).toBeGreaterThan(0);
      expect(block.rows.length, name).toBeGreaterThan(0);
      count++;
    }
    // 2026-11-22 の時点で 252 問に付いている。0 なら読み込みの誤りなので、少なくとも1問はあること
    expect(count).toBeGreaterThan(0);
  });
});
