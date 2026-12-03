/*
  table-layout.ts（表の列の並べ方を決める共通のルール）の単体テスト。
  開発者の画面（2026-12-03）で崩れていた「選択肢｜判定｜理由」の表が、
  短い列（折り返さない・中央）と文の列（左寄せ・上寄せ）に正しく分かれることを確かめます。
  （apps/aif の vitest.config.ts が、packages/ui のテストも読み込んで動かす）
*/
import { describe, expect, it } from "vitest";

import { createElement } from "react";

import { analyzeTable, bodyCellClass, headCellClass, isSymbolCell, nodeText, textWidth, visibleText } from "./table-layout";

describe("visibleText・textWidth", () => {
  it("太字・空欄・コードの印は数えない", () => {
    expect(visibleText("**判定**")).toBe("判定");
    expect(visibleText("{{a}}")).toBe("a");
    expect(visibleText("`x`")).toBe("x");
  });

  it("全角は1、半角の英数字は 0.5 で数える", () => {
    expect(textWidth("判定")).toBe(2);
    expect(textWidth("S3")).toBe(1);
    expect(textWidth("A（正解）")).toBe(4.5);
    expect(textWidth("")).toBe(0);
  });
});

describe("isSymbolCell", () => {
  it("〇×△✓―・数字・選択肢の記号は、記号だけのマス", () => {
    for (const s of ["〇", "○", "×", "△", "✓", "―", "12", "3.5", "80%", "A", "ア", "A・C", "B, D", "**〇**"]) {
      expect(isSymbolCell(s), s).toBe(true);
    }
  });

  it("言葉・空のマスは、記号だけのマスではない", () => {
    for (const s of ["正しい", "あり", "メモリ", "S3", "", "A（正解）", "AB"]) {
      expect(isSymbolCell(s), s).toBe(false);
    }
  });
});

describe("analyzeTable", () => {
  // 開発者の画面にあった形の表（理由の列が長い）
  const head = ["選択肢", "判定", "理由"];
  const rows = [
    ["A", "×", "件数の予測は別の目的で，振り分けのモデルの学習には使えない。"],
    ["B", "〇", "分類のモデルは正解（区分）の付いたデータから学ぶので，最初に要る。"],
  ];

  it("「選択肢」「判定」は短い列、「理由」は文の列", () => {
    expect(analyzeTable(head, rows)).toEqual({ kinds: ["short", "short", "text"], hasText: true });
  });

  it("見出しが長い列・中に長いマスがある列は、文の列", () => {
    const layout = analyzeTable(["S3 Glacier Flexible Retrieval での目安", "サービス"], [["あり", "Amazon CloudWatch の長い説明"]]);
    expect(layout.kinds).toEqual(["text", "text"]);
  });

  it("12字以下の行の名前の列は、名前の列（折り返さない・左寄せ）", () => {
    const layout = analyzeTable(
      ["項目", "内容"],
      [
        ["認定の有効期間", "3年（ベータ試験で合格した場合も同じ）"],
        ["試験コード", "AIB-C01"],
      ],
    );
    expect(analyzeTable(["選択肢", "判定", "理由"], [["D（VPC フローログ）", "〇", "VPC フローログは，ネットワークインターフェイスの通信を記録する。"]]).kinds).toEqual([
      "label",
      "short",
      "text",
    ]);
    expect(layout.kinds).toEqual(["label", "text"]);
    expect(headCellClass(layout, 0, "項目")).toContain("w-px");
    expect(bodyCellClass(layout, 0, "認定の有効期間")).toBe("whitespace-nowrap text-left align-top");
  });

  it("マスが足りない行は空のマスとみなし、行のない表は文の列にする", () => {
    expect(analyzeTable(["a", "b"], [["1"]]).kinds).toEqual(["short", "short"]);
    expect(analyzeTable(["a"], [["1"], []]).kinds).toEqual(["short"]);
    expect(analyzeTable(["a"], []).kinds).toEqual(["text"]);
  });

  it("短い列の見出しは折り返さず・中央・幅は最小、中身の記号は上下も中央", () => {
    const layout = analyzeTable(head, rows);
    expect(headCellClass(layout, 1, "判定")).toContain("whitespace-nowrap");
    expect(headCellClass(layout, 1, "判定")).toContain("text-center");
    expect(headCellClass(layout, 1, "判定")).toContain("w-px");
    expect(bodyCellClass(layout, 1, "×")).toContain("align-middle");
    expect(bodyCellClass(layout, 1, "×")).toContain("text-center");
    expect(bodyCellClass(layout, 2, rows[0][2])).toBe("text-left align-top");
  });

  it("名前の列の長い見出し（9〜12字）は、折り返してよい（中のマスは折り返さない）", () => {
    const layout = analyzeTable(["いちばん大事にすること", "例"], [["今の作りのまま", "コードを書きかえずに使えるしくみを先に考える"]]);
    expect(layout.kinds).toEqual(["label", "text"]);
    expect(headCellClass(layout, 0, "いちばん大事にすること")).not.toContain("whitespace-nowrap");
    expect(bodyCellClass(layout, 0, "今の作りのまま")).toContain("whitespace-nowrap");
  });

  it("文の列がない表では、名前の列も文の列にする（余った幅を受け持つ列を残すため）", () => {
    expect(analyzeTable(["項目", "過少学習", "過学習"], [["訓練の誤差", "大きい", "小さい"]]).kinds).toEqual(["text", "short", "short"]);
  });

  it("すべてが短い列の表では、幅を最小にしない（余った幅の配り先がなくなるため）", () => {
    const layout = analyzeTable(["予測", "迷惑"], [["迷惑", "80"]]);
    expect(layout.hasText).toBe(false);
    expect(headCellClass(layout, 0, "予測")).not.toContain("w-px");
  });

  it("文の列の見出しは、8字以下なら折り返さない", () => {
    const layout = analyzeTable(["理由", "S3 Glacier Flexible Retrieval での目安"], [["長い文の理由です", "長い文の目安です"]]);
    expect(headCellClass(layout, 0, "理由")).toContain("whitespace-nowrap");
    expect(headCellClass(layout, 1, "S3 Glacier Flexible Retrieval での目安")).not.toContain("whitespace-nowrap");
  });
});

describe("nodeText", () => {
  it("React の要素の中の文字だけをつなぐ", () => {
    const node = ["受験料：", createElement("strong", null, "50 USD"), null, false, 3];
    expect(nodeText(node)).toBe("受験料：50 USD3");
  });
});
