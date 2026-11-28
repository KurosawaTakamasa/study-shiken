/*
  shared/pseudo/ の構文解析（parser.ts）の単体テスト。
  入口の parsePseudo()（実行はせず、文法だけを確かめる関数）を使って、次の2つを確かめます。

    1. 文法の誤りが、行番号つきのやさしい文で返ること（例外は外に出ない）
    2. 問題プール（content/questions/body）の実際のプログラムが、すべて読めること

  2 は「回帰テスト」です。回帰テスト＝前に動いていたものが、あとの変更で壊れていないかを確かめるテスト。
  構文解析を直したときに、問題プールで使われている書き方が読めなくなったら、ここで気づけます。
*/

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { parsePseudo } from "./index";

/** 文法の誤りがあるはずのプログラムを渡して、エラーを返す（誤りが見つからなければテストを失敗させる） */
function syntaxErrorOf(source: string) {
  const result = parsePseudo(source);
  if (result.ok) throw new Error("文法の誤りになるはずが、ならなかった");
  return result.error;
}

describe("parsePseudo（手続・関数の一覧）", () => {
  it("関数の名前・引数・戻り値の型・行番号が分かる", () => {
    const source = ["○整数型: gcd(整数型: a, 整数型: b)", "  return a", "", "○show(整数型の配列: data)", "  data を出力する"].join(
      "\n",
    );
    const result = parsePseudo(source);
    expect(result).toEqual({
      ok: true,
      procedures: [
        {
          name: "gcd",
          params: [
            { name: "a", type: "整数型" },
            { name: "b", type: "整数型" },
          ],
          returnType: "整数型",
          line: 1,
        },
        // 値を返さない「手続」は、戻り値の型が null
        { name: "show", params: [{ name: "data", type: "整数型の配列" }], returnType: null, line: 4 },
      ],
      hasTopLevel: false,
    });
  });

  it("手続・関数の外に実行する文があれば、hasTopLevel が true", () => {
    const result = parsePseudo("整数型: x ← 1\nx を出力する");
    expect(result.ok && result.hasTopLevel).toBe(true);
  });

  it("「大域:」の宣言だけなら、実行する文はないとみなす（hasTopLevel が false）", () => {
    const result = parsePseudo("大域: 整数型: total ← 0\n\n○add(整数型: n)\n  total ← total + n");
    expect(result.ok && result.hasTopLevel).toBe(false);
  });

  it("注釈（/* 〜 */ と // 〜）は読み飛ばす", () => {
    const result = parsePseudo("/* 合計を求める */\n整数型: s ← 0 // 合計\ns を出力する");
    expect(result.ok).toBe(true);
  });
});

describe("文法の誤り", () => {
  it("endif がない", () => {
    const error = syntaxErrorOf("if (1 = 1)\n  1 を出力する");
    expect(error.kind).toBe("syntax");
    expect(error.message).toMatch(/^\d+行目：/);
  });

  it("endwhile がない", () => {
    expect(syntaxErrorOf("while (1 = 1)\n  1 を出力する").kind).toBe("syntax");
  });

  it("対応しない閉じの語（if を endwhile で閉じた）", () => {
    const error = syntaxErrorOf("if (1 = 1)\n  1 を出力する\nendwhile");
    expect(error.kind).toBe("syntax");
    expect(error.line).toBe(3);
  });

  it("かっこが閉じていない", () => {
    const error = syntaxErrorOf("整数型: x ← (1 + 2");
    expect(error.kind).toBe("syntax");
    expect(error.line).toBe(1);
  });

  it("繰返しの外に「繰返し処理を終了する」がある", () => {
    const error = syntaxErrorOf("繰返し処理を終了する");
    expect(error.kind).toBe("syntax");
    expect(error.line).toBe(1);
  });

  it("誤りのある行の番号が返る（空行や注釈の行も数える）", () => {
    const error = syntaxErrorOf("整数型: x ← 1\n\n// 注釈\nx ← ← 2");
    expect(error.line).toBe(4);
  });
});

describe("問題で使われる日本語の文（2026-11-21 に追加）", () => {
  it("「a と b の値を入れ替える」「の値」を省いた形、「の値」を両方に付けた形が読める", () => {
    expect(parsePseudo("整数型の配列: a ← {1, 2}\na[1] と a[2] の値を入れ替える").ok).toBe(true);
    expect(parsePseudo("整数型: x ← 1, y ← 2\nx と y を入れ替える").ok).toBe(true);
    expect(parsePseudo("整数型: x ← 1, y ← 2\nx の値と y の値を入れ替える").ok).toBe(true);
  });

  it("「qの先頭に 1 を追加する」「の値を追加する」の形が読める", () => {
    expect(parsePseudo("整数型の配列: q ← {2, 3}\nqの先頭に 1 を追加する").ok).toBe(true);
    expect(parsePseudo("整数型の配列: q ← {2, 3}\n整数型: v ← 1\nq の先頭に v の値を追加する").ok).toBe(true);
  });

  it("「a ÷ b の余り」が読める", () => {
    expect(parsePseudo("整数型: r ← 7 ÷ 2 の余り\nr を出力する").ok).toBe(true);
  });

  it("「と」を使う出力の文は、今までどおり出力として読める（入れ替えと取り違えない）", () => {
    expect(parsePseudo("整数型: x ← 1, y ← 2\nx と y をこの順に出力する").ok).toBe(true);
    expect(parsePseudo("整数型: x ← 1, y ← 2\nx の値と y の値をこの順に出力する").ok).toBe(true);
  });

  it("「1 と 2 の値を入れ替える」は、入れ替えられるものを示すエラーになる", () => {
    const error = syntaxErrorOf("1 と 2 の値を入れ替える");
    expect(error.kind).toBe("syntax");
    expect(error.line).toBe(1);
    expect(error.message).toContain("入れ替えられるのは、変数・配列の要素・メンバ変数");
  });

  it("片方だけが代入できない式（x と 2）でも、同じエラーになる", () => {
    const error = syntaxErrorOf("整数型: x ← 1\nx と 2 を入れ替える");
    expect(error.line).toBe(2);
    expect(error.message).toContain("入れ替えられるのは");
  });

  it("「先頭」のあとが「に」でも「の」でもなければ、両方の書き方を示すエラーになる", () => {
    const error = syntaxErrorOf("整数型の配列: q ← {1}\nq の先頭 を削除する");
    expect(error.line).toBe(2);
    expect(error.message).toContain("「先頭」のあとに「に 値 を追加する」か");
  });
});

describe("問題プールのプログラム（回帰テスト）", () => {
  /*
    読めなくてよいもの（プログラムではない、または実行できない書き方）。
      alg-0074 … 「回転前  回転後」の図
      alg-0089 … 数を並べた図
      alg-0126 … 「p[1]，p[2]，…，p[pの要素数]」のように「…」で途中を省いた文
      alg-0197 … 座席番号を3行3列に並べた図（alg-0089 と同じく、数のマス目を桁をそろえて見せるため code にしている）
      alg-0252 … 「*」と「.」で描いた山の形の出力例（alg-0074 と同じく、文字の位置をそろえて見せるため code にしている）
    ここに問題を足すときは、理由を必ず書いてください（読めない問題を黙って増やさないため）。
    なお、字の位置をそろえる必要のないデータ（1行の文字列など）は、code ではなく box（枠で囲んだ図）にします（alg-0182）。
  */
  const NOT_PROGRAMS = ["alg-0074", "alg-0089", "alg-0126", "alg-0197", "alg-0252"];

  // __dirname はこのファイルがあるフォルダー（shared/pseudo）。2つ上がリポジトリの一番上
  const bodyDir = join(__dirname, "..", "..", "content", "questions", "body");

  it("空欄のないプログラムは、すべて文法の誤りなしで読める", () => {
    const failures: string[] = [];
    let parsed = 0;

    for (const fileName of readdirSync(bodyDir)) {
      const question = JSON.parse(readFileSync(join(bodyDir, fileName), "utf8")) as {
        id: string;
        blocks: { t: string; text?: string }[];
      };
      if (NOT_PROGRAMS.includes(question.id)) continue;

      for (const block of question.blocks) {
        // t: "code" がプログラムのブロック。{{a}} は空欄（穴埋め）で、そのままでは文法にならないので除く
        if (block.t !== "code" || block.text === undefined || block.text.includes("{{")) continue;
        const result = parsePseudo(block.text);
        if (result.ok) parsed += 1;
        else failures.push(`${question.id}：${result.error.message}`);
      }
    }

    // 失敗した問題の番号と理由が、テストの結果にそのまま出るようにする
    expect(failures).toEqual([]);
    // 空欄のないプログラムは 55 本ある（2026-11-15）。読んだ数が極端に少なければ、フォルダーの場所や絞り込みを間違えている（1本も確かめずに通るのを防ぐ）
    expect(parsed).toBeGreaterThanOrEqual(50);
  });
});
