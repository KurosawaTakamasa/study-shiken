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

describe("クラスの継承の書き方（2026-12-13 に追加）", () => {
  /** 親クラス（どのテストでも同じもの） */
  const ANIMAL = ["クラス: Animal", "  文字列型: name", "  ○文字列型: voice()", '    return "？"', ""].join("\n");

  it("全角のかっこ・半角のかっこ・「継承する」のどれでも読める", () => {
    expect(parsePseudo(`${ANIMAL}クラス: Dog（Animal を継承）\n  整数型: tricks`).ok).toBe(true);
    expect(parsePseudo(`${ANIMAL}クラス: Dog(Animal を継承)\n  整数型: tricks`).ok).toBe(true);
    expect(parsePseudo(`${ANIMAL}クラス: Dog（Animalを継承する）\n  整数型: tricks`).ok).toBe(true);
  });

  it("継承したクラスは、中身がなくてもよい（親から引き継いだものだけで成り立つ）", () => {
    expect(parsePseudo(`${ANIMAL}クラス: Dog（Animal を継承）`).ok).toBe(true);
  });

  it("継承しないクラスの中身がないのは、今までどおり誤り", () => {
    expect(syntaxErrorOf("クラス: Empty").message).toContain("中身がありません");
  });

  it("「を継承」を書き忘れると、書き方を示すエラーになる", () => {
    const error = syntaxErrorOf(`${ANIMAL}クラス: Dog（Animal）\n  整数型: tricks`);
    expect(error.line).toBe(5); // ANIMAL が 1〜4 行目なので、「クラス: Dog」は 5 行目
    expect(error.message).toContain("クラス: Dog（Animal を継承）");
  });

  it("かっこを閉じ忘れると、その行のエラーになる", () => {
    const error = syntaxErrorOf(`${ANIMAL}クラス: Dog（Animal を継承\n  整数型: tricks`);
    expect(error.kind).toBe("syntax");
    expect(error.line).toBe(5);
  });

  it("自分自身は継承できない", () => {
    const error = syntaxErrorOf("クラス: A（A を継承）\n  整数型: x");
    expect(error.line).toBe(1);
    expect(error.message).toContain("自分自身を継承できません");
  });

  it("super のあとが「(」でも「.名前(」でもなければ、使い方を示すエラーになる", () => {
    const source = `${ANIMAL}クラス: Dog（Animal を継承）\n  ○文字列型: voice()\n    return super`;
    const error = syntaxErrorOf(source);
    expect(error.line).toBe(7); // 5 行目がクラス、6 行目が ○、7 行目が return
    expect(error.message).toContain("super.名前(引数)");
  });

  it("「super.name」（かっこなし）は、メンバ変数は名前だけで使えることを知らせる", () => {
    const source = `${ANIMAL}クラス: Dog（Animal を継承）\n  ○文字列型: who()\n    return super.name`;
    const error = syntaxErrorOf(source);
    expect(error.line).toBe(7); // 5 行目がクラス、6 行目が ○、7 行目が return
    expect(error.message).toContain("名前だけで使えます");
  });
});

describe("問題プールで使われている書き方（2026-12-13 に追加）", () => {
  it("クラスの名前に「型」を付けた宣言（Visitor型: v、Visitor型の配列: roster）が読める", () => {
    expect(parsePseudo("大域: Visitor型の配列: roster ← {}").ok).toBe(true);
    expect(parsePseudo("○show(Visitor型: v)\n  v.name を出力する").ok).toBe(true);
  });

  it("「a の n 乗」が読める（指数がかっこの式でもよい）", () => {
    expect(parsePseudo("整数型: w ← 2 の (32 − 8) 乗").ok).toBe(true);
    expect(parsePseudo("整数型: n ← 3\n整数型: w ← 2 の n 乗 + 1").ok).toBe(true);
  });

  it("「s の i 文字目の文字」は、今までどおり読める（「の … 乗」と取り違えない）", () => {
    expect(parsePseudo('文字列型: s ← "abc"\ns の 2 文字目の文字 を出力する').ok).toBe(true);
  });

  it("「a の 全ての要素 … を出力する」が読める", () => {
    expect(parsePseudo("整数型の配列: a ← {1, 2}\na の全ての要素を出力する").ok).toBe(true);
    expect(parsePseudo("整数型の配列: a ← {1, 2}\n整数型: m ← 0\na のすべての要素と m をこの順に出力する").ok).toBe(true);
  });

  it("「r の末尾に w と \" \" をこの順に連結した文字列」が読める。配列に追加する文は、今までどおり読める", () => {
    expect(parsePseudo('文字列型: r ← "", w ← "a"\nr ← r の末尾に w と " " をこの順に連結した文字列').ok).toBe(true);
    expect(parsePseudo("整数型の配列: st ← {}\nstの末尾 に 1 を追加する").ok).toBe(true);
  });

  it("「連結した」のあとに「文字列」がなければ、追加の文として読み直して、その誤りを知らせる", () => {
    const error = syntaxErrorOf('文字列型: r ← ""\nr ← r の末尾に "a" を連結した');
    expect(error.kind).toBe("syntax");
    expect(error.line).toBe(2);
  });

  it("「a と b が同じインスタンスを参照している」が読める", () => {
    expect(parsePseudo("○論理型: same(Seat: a, Seat: b)\n  return a と b が同じインスタンスを参照している").ok).toBe(true);
  });

  it("呼出しの戻り値のメンバ変数には代入できる（q.peek().wait ← 1）。戻り値の配列の要素には、今までどおり代入できない", () => {
    expect(parsePseudo("○f(Queue: q)\n  q.peek().wait ← q.peek().wait + 1").ok).toBe(true);
    const error = syntaxErrorOf("○f()\n  g()[1] ← 0");
    expect(error.line).toBe(2);
    expect(error.message).toContain("「←」の左には");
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

  it("空欄はないが、二次元配列の中身（{{1, 2}, {3}}）を書いているプログラムも、すべて読める（2026-12-13 に追加）", () => {
    /*
      上のテストは、「{{」を含むプログラムを「空欄がある」とみなして、まとめて除いています。
      そのため、空欄はないのに、二次元配列の中身「{{1, 2}, {3}}」が「{{」で始まるプログラムは、確かめられていませんでした。
      ここでは、空欄（{{a}} や {{}} のように、{{ と }} の間が英数字2文字までのもの）がなく、「{{」を含むプログラムを確かめます。

      空欄があるプログラムは、ここでも確かめません。空欄を正解で埋めれば読めますが、正解（content/questions/key）を
      テストで読むと、失敗したときの文に正解の一部が出てしまうおそれがあるためです（正解は、採点する側だけが扱う決まり）。
    */
    const BLANK = /\{\{[A-Za-z0-9]{0,2}\}\}/;
    const failures: string[] = [];
    let parsed = 0;

    for (const fileName of readdirSync(bodyDir)) {
      const question = JSON.parse(readFileSync(join(bodyDir, fileName), "utf8")) as {
        id: string;
        blocks: { t: string; text?: string }[];
      };
      if (NOT_PROGRAMS.includes(question.id)) continue;

      for (const block of question.blocks) {
        if (block.t !== "code" || block.text === undefined) continue;
        if (!block.text.includes("{{") || BLANK.test(block.text)) continue;
        const result = parsePseudo(block.text);
        if (result.ok) parsed += 1;
        else failures.push(`${question.id}：${result.error.message}`);
      }
    }

    expect(failures).toEqual([]);
    // このようなプログラムは 4 本ある（2026-12-13）。1本も確かめずに通るのを防ぐ
    expect(parsed).toBeGreaterThanOrEqual(3);
  });
});
