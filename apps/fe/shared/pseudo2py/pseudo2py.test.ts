/*
  shared/pseudo2py/（擬似言語 → Python の翻訳）の単体テスト。
  入口の translatePseudo() に擬似言語のプログラムを渡して、次のことを確かめます。

    1. 1つ1つの書き方の訳し方（期待する Python の文字列と、そのまま比べる）
    2. 往復のテスト（いちばん大事）：擬似言語のプログラムを訳し、訳した Python を本物の Python（python3）で
       動かした出力が、もとの擬似言語を実行エンジン（runPseudo）で動かした出力と、1行ずつ同じになること。
       分野（基本・探索と整列・スタックとキュー・クラスとリスト・二次元配列・再帰 など）ごとの例と、
       画面の見本のプログラム（src/lib/playground-samples.ts）の全部で確かめます。
    3. 訳せない書き方は、行番号つきのエラーになること
    4. どんな文字列を渡しても、例外を投げないこと

  ■ python3 を、テストの中で実際に動かす理由
    逆向きの翻訳のテスト（shared/py2pseudo/py2pseudo.test.ts）は、もとの Python が決まっているので、
    python3 で動かした結果を、あらかじめ文字列で書いておけます。こちらは、訳して初めて Python ができるので、
    できた Python をその場で python3 に渡して動かします。
    python3 は、Node.js の child_process（別のプログラムを起動する機能）で起動します。これを使うのは
    テストの中だけで、翻訳の本体（index.ts・emitter.ts など）は、ブラウザでも動く純粋な関数のままです。
    python3 が入っていない環境では、往復のテストだけを飛ばします（ほかのテストは動きます）。

  ■ セキュリティ
    python3 に渡すのは、このファイルに書いたプログラムと、見本のプログラムを訳したものだけです。
    利用者が入力した文字列を python3 で動かすことはありません。
*/

import { execFileSync } from "node:child_process";

import { describe, expect, it } from "vitest";

import { PLAYGROUND_SAMPLES } from "../../src/lib/playground-samples";
import { parseArgs } from "../../src/lib/playground-args";
import { formatPseudoValue, runPseudo, type PseudoValue } from "../pseudo/index";
import { translatePseudo, type TranslatePseudoOptions } from "./index";

/**
 * Python のプログラムを python3 で動かして、標準出力（print の出力）を返す。
 * プログラムは、ファイルに保存せず、標準入力（input）から渡します（python3 の「-」は、標準入力から読む、の意味）。
 * -I は、まわりの環境（環境変数や、いまのフォルダのファイル）の影響を受けずに動かすための指定です。
 */
function runPython(code: string): string {
  return execFileSync("python3", ["-I", "-X", "utf8", "-"], { input: code, encoding: "utf8", timeout: 20000 });
}

/** python3 が使えるか（使えない環境では、往復のテストを飛ばす） */
const hasPython = (() => {
  try {
    return runPython('print("ok")').trim() === "ok";
  } catch {
    return false;
  }
})();

/*
  CI（GitHub Actions。環境変数 CI が "true"）では、python3 がないのを「飛ばす」で済ませない。
  往復のテストはいちばん大事なテストなので、CI の環境が変わって python3 が消えたとき、
  黙って飛ばされたまま気づかない、ということを防ぐ（2026-12-13 に、ubuntu-latest に python3 があることを確かめた）。
*/
it("CI では python3 が使える", () => {
  if (process.env.CI === "true") expect(hasPython).toBe(true);
});

/** 訳して、成功したときの結果を返す（失敗したら、エラーの文を出してテストを失敗させる） */
function translateOk(lines: string[], options: TranslatePseudoOptions = {}) {
  const result = translatePseudo(lines.join("\n"), options);
  if (!result.ok) throw new Error(`訳せるはずが、訳せなかった：${result.errors.map((e) => e.message).join(" / ")}`);
  return result;
}

/** 訳して、失敗したときの最初のエラーを返す（成功したらテストを失敗させる） */
function translateError(lines: string[], options: TranslatePseudoOptions = {}) {
  const result = translatePseudo(lines.join("\n"), options);
  if (result.ok) throw new Error(`訳せないはずが、訳せた：\n${result.python}`);
  return result.errors[0];
}

/**
 * 往復のテストの本体：擬似言語を runPseudo で動かした出力と、訳した Python を python3 で動かした出力を比べる。
 *
 * entry（最初に呼ぶ関数）があるときは、エンジンの戻り値（returnValue）を、出力のいちばん最後の行として比べます
 * （訳した Python は、最後の行で戻り値を print するため）。文字列の戻り値は、出力と同じく " で囲まない形です。
 *
 * @param source 擬似言語のプログラム
 * @param options arrayBase と entry（翻訳と実行の両方に、同じものを渡す）
 */
function expectSameOutput(source: string, options: TranslatePseudoOptions = {}): void {
  const run = runPseudo(source, options);
  if (!run.ok) throw new Error(`もとの擬似言語が、実行でエラーになった：${run.error.message}`);
  const expected = [...run.output];
  if (run.returnValue !== undefined) {
    const value: PseudoValue = run.returnValue;
    expected.push(typeof value === "string" ? value : formatPseudoValue(value));
  }

  const result = translatePseudo(source, options);
  if (!result.ok) throw new Error(`訳せなかった：${result.errors.map((e) => e.message).join(" / ")}`);
  let stdout: string;
  try {
    stdout = runPython(result.python);
  } catch (e) {
    throw new Error(`訳した Python が、python3 でエラーになった：\n${result.python}\n\n${String(e)}`);
  }
  // 出力が1つもないときは、どちらも「空の並び」にする（"" を改行で分けると [""] になってしまうため）
  const actual = stdout === "" ? [] : stdout.replace(/\n$/, "").split("\n");
  expect(actual, `訳した Python：\n${result.python}`).toEqual(expected.length === 0 ? [] : expected.join("\n").split("\n"));
  // 行の対応は、Python の行と同じ数だけあること
  expect(result.lineMap.length).toBe(result.python.split("\n").length);
}

describe("1つ1つの書き方の訳し方", () => {
  it("宣言・代入・for・出力：初期値のない宣言は書かず、for は range にする", () => {
    const result = translateOk(["整数型: i, s ← 0", "for (i を 1 から 3 まで 1 ずつ増やす)", "  s ← s + i", "endfor", "s を出力する"]);
    expect(result.python).toBe(["s = 0", "for i in range(1, 4):", "    s = s + i", "print(s)"].join("\n"));
    // Python の各行が、擬似言語の何行目から来たか
    expect(result.lineMap).toEqual([1, 2, 3, 5]);
    expect(result.notes.some((note) => note.includes("range"))).toBe(true);
  });

  it("配列の要素番号：1 から始まる設定では 1 を引き、0 から始まる設定ではそのまま", () => {
    const source = ["整数型の配列: a ← {5, 6, 7}", "整数型: i ← 2", "a[i] ← a[1] + a[i + 1]", "a[i − 1] ← 0"];
    expect(translateOk(source).python).toBe(["a = [5, 6, 7]", "i = 2", "a[i - 1] = a[0] + a[i]", "a[i - 2] = 0"].join("\n"));
    expect(translateOk(source, { arrayBase: 0 }).python).toBe(
      ["a = [5, 6, 7]", "i = 2", "a[i] = a[1] + a[i + 1]", "a[i - 1] = 0"].join("\n"),
    );
    expect(translateOk(source).notes.some((note) => note.includes("1 を引いています"))).toBe(true);
    expect(translateOk(source, { arrayBase: 0 }).notes.some((note) => note.includes("1 を引いています"))).toBe(false);
  });

  it("if・elseif・else と、比較・論理の記号", () => {
    const result = translateOk([
      "整数型: x ← 5",
      "if (x ≧ 10 and not (x = 12))",
      '  "大" を出力する',
      "elseif (x ≠ 5 or x ≦ 0)",
      '  "中" を出力する',
      "else",
      '  "小" を出力する',
      "endif",
    ]);
    expect(result.python).toBe(
      [
        "x = 5",
        "if x >= 10 and not x == 12:",
        '    print("大")',
        "elif x != 5 or x <= 0:",
        '    print("中")',
        "else:",
        '    print("小")',
      ].join("\n"),
    );
  });

  it("while と do 〜 while（後判定は、while True の最後で条件を確かめる）", () => {
    const result = translateOk(["整数型: n ← 3", "while (n > 0)", "  n ← n − 1", "endwhile", "do", "  n ← n + 2", "while (n < 5)"]);
    expect(result.python).toBe(
      ["n = 3", "while n > 0:", "    n = n - 1", "while True:", "    n = n + 2", "    if not n < 5:", "        break"].join("\n"),
    );
  });

  it("減らす for は range(a, b - 1, -1)、増分が 2 なら range の3つ目に書く", () => {
    const result = translateOk([
      "整数型: i, j",
      "for (i を 5 から 1 まで 1 ずつ減らす)",
      "  i を出力する",
      "endfor",
      "for (j を 0 から 10 まで 2 ずつ増やす)",
      "  j を出力する",
      "endfor",
    ]);
    expect(result.python).toBe(
      ["for i in range(5, 0, -1):", "    print(i)", "for j in range(0, 11, 2):", "    print(j)"].join("\n"),
    );
  });

  it("繰返しのあとで変数を読む for は、while に書き直す（終わったあとの値を同じにするため）", () => {
    const result = translateOk(["整数型: i", "for (i を 1 から 3 まで 1 ずつ増やす)", "endfor", "i を出力する"]);
    expect(result.python).toBe(["i = 1", "while i <= 3:", "    pass", "    i += 1", "print(i)"].join("\n"));
    expect(result.notes.some((note) => note.includes("while に書き直しました"))).toBe(true);
  });

  it("「の商」は int(a / b)、mod と「の余り」は補助の関数 remainder、÷ は /", () => {
    const result = translateOk(["整数型: a ← 7, b ← 2", "整数型: q ← a ÷ b の商", "整数型: r ← a mod b", "実数型: d ← a ÷ b"]);
    const lines = result.python.split("\n");
    expect(lines.slice(-5)).toEqual(["a = 7", "b = 2", "q = int(a / b)", "r = remainder(a, b)", "d = a / b"]);
    // 補助の関数は、使ったものだけを先頭に置く（remainder はあるが、to_text はない）
    expect(result.python).toContain("def remainder(a, b):");
    expect(result.python).not.toContain("def to_text");
    // 補助の関数の行は、擬似言語のどの行にも対応しない（0）
    expect(result.lineMap[lines.indexOf("def remainder(a, b):")]).toBe(0);
  });

  it("出力：整数と文字列は print だけ。実数・論理型・配列は to_text を通す。複数の値は sep で書き分ける", () => {
    const result = translateOk([
      "整数型: a ← 1",
      "実数型: x ← 0.5",
      "整数型の配列: d ← {1, 2}",
      "a を出力する",
      "x を出力する",
      "d と (a = 1) をこの順に出力する",
      'a と "b" をこの順にコンマ区切りで出力する',
    ]);
    expect(result.python.split("\n").slice(-4)).toEqual([
      "print(a)",
      "print(to_text(x))",
      'print(to_text(d), to_text(a == 1), sep="\\n")',
      'print(a, "b", sep=",")',
    ]);
    expect(result.python).toContain("def to_text(value, nested=False, path=()):");
  });

  it("配列の操作と日本語の文：末尾・先頭への追加と削除、入れ替え、要素数、文字数、i 文字目", () => {
    const result = translateOk([
      "整数型の配列: q ← {}",
      'qの末尾 に 3 を追加する',
      "qの先頭に 1 を追加する",
      "q[1] と q[2] の値を入れ替える",
      "qの末尾の要素を削除する",
      "qの先頭の要素を削除する",
      '文字列型: s ← "abc"',
      "整数型: n ← qの要素数 + sの文字数",
      "文字型: c ← s の 2 文字目の文字",
    ]);
    expect(result.python).toBe(
      [
        "q = []",
        "q.append(3)",
        "q.insert(0, 1)",
        "q[0], q[1] = q[1], q[0]",
        "q.pop()",
        "q.pop(0)",
        's = "abc"',
        "n = len(q) + len(s)",
        "c = s[1]",
      ].join("\n"),
    );
  });

  it("配列を作る書き方：{n個の 0} は [0] * n、{n行m列の 0} は行ごとに別のリスト", () => {
    const result = translateOk(["整数型: n ← 3", "整数型の配列: a ← {n個の 0}", "整数型の二次元配列: m ← {2行n列の 0}", "m[1, 2] ← 5", "mの行数 + mの列数 を出力する"]);
    expect(result.python).toBe(
      ["n = 3", "a = [0] * n", "m = [[0] * n for _ in range(2)]", "m[0][1] = 5", "print(len(m) + len(m[0]))"].join("\n"),
    );
  });

  it("手続と関数：def にして、手続・関数の外の文より先に置く。大域変数への代入には global を足す", () => {
    const result = translateOk([
      "大域: 整数型: total ← 0",
      "add(5)",
      "double(4) を出力する",
      "",
      "○add(整数型: n)",
      "  total ← total + n",
      "",
      "○整数型: double(整数型: n)",
      "  return n × 2",
    ]);
    expect(result.python).toBe(
      [
        "def add(n):",
        "    global total",
        "    total = total + n",
        "",
        "",
        "def double(n):",
        "    return n * 2",
        "",
        "",
        "total = 0",
        "add(5)",
        "print(double(4))",
      ].join("\n"),
    );
    expect(result.lineMap).toEqual([5, 0, 6, 0, 0, 8, 9, 0, 0, 1, 2, 3]);
  });

  it("クラス：メンバ変数は __init__ で self に入れ、メソッドの中の名前だけのメンバ変数は self. を付ける。未定義は None", () => {
    const result = translateOk([
      "クラス: Counter",
      "  整数型: value ← 0",
      "  Counter: next",
      "  ○Counter(整数型: v)",
      "    value ← v",
      "  ○add(整数型: n)",
      "    value ← value + n",
      "  ○整数型: twice()",
      "    add(value)",
      "    return value",
      "",
      "Counter: c ← Counter(3)",
      "if (c.next が 未定義)",
      "  c.twice() を出力する",
      "endif",
    ]);
    expect(result.python).toBe(
      [
        "class Counter:",
        "    def __init__(self, v):",
        "        self.value = 0",
        "        self.next = None",
        "        self.value = v",
        "",
        "    def add(self, n):",
        "        self.value = self.value + n",
        "",
        "    def twice(self):",
        "        self.add(self.value)",
        "        return self.value",
        "",
        "",
        "c = Counter(3)",
        "if c.next is None:",
        "    print(c.twice())",
      ].join("\n"),
    );
  });

  it("文字列に数をつなげるところは str( ) を補う", () => {
    const result = translateOk(['文字列型: s ← "n="', "整数型: n ← 3", "s ← s + n", 's + "!" を出力する']);
    expect(result.python).toBe(['s = "n="', "n = 3", "s = s + str(n)", 'print(s + "!")'].join("\n"));
  });

  it("クラスの継承：class 子(親)、super(…) は super().__init__(…)、super.名前(…) は super().名前(…)", () => {
    const result = translateOk([
      "クラス: Animal",
      "  文字列型: name",
      "  ○Animal(文字列型: n)",
      "    name ← n",
      "  ○文字列型: voice()",
      '    return "?"',
      "  ○show()",
      '    name + "：" + voice() を出力する',
      "",
      "クラス: Dog（Animal を継承）",
      "  整数型: tricks ← 0",
      "  ○Dog(文字列型: n, 整数型: t)",
      "    super(n)",
      "    tricks ← t",
      "  ○文字列型: voice()",
      '    return "ワン"',
      "  ○show()",
      "    super.show()",
      "    tricks を出力する",
      "",
      'Animal: a ← Dog("ポチ", 3)',
      "a.show()",
    ]);
    expect(result.python).toBe(
      [
        "class Animal:",
        "    def __init__(self, n):",
        "        self.name = None",
        "        self.name = n",
        "",
        "    def voice(self):",
        '        return "?"',
        "",
        "    def show(self):",
        '        print(self.name + "：" + self.voice())',
        "",
        "",
        "class Dog(Animal):",
        "    def __init__(self, n, t):",
        "        super().__init__(n)",
        "        self.tricks = 0",
        "        self.tricks = t",
        "",
        "    def voice(self):",
        '        return "ワン"',
        "",
        "    def show(self):",
        "        super().show()",
        "        print(self.tricks)",
        "",
        "",
        'a = Dog("ポチ", 3)',
        "a.show()",
      ].join("\n"),
    );
  });

  it("累乗・全ての要素・substr・toInt・isDigit（2026-12-13 にエンジンに足された書き方）", () => {
    const result = translateOk([
      "整数型の配列: t ← {1, 2}",
      '文字列型: s ← "2026年"',
      "整数型: n ← 2 の 10 乗 + toInt(substr(s, 1, 4))",
      "t の全ての要素を出力する",
      "t の全ての要素と n をこの順に出力する",
      "isDigit(s の 1 文字目の文字) を出力する",
      "substr(s, n, 2) を出力する",
    ]);
    expect(result.python.split("\n").slice(-8)).toEqual([
      "t = [1, 2]",
      's = "2026年"',
      "n = 2 ** 10 + int(s[0:4])",
      "for element in t:",
      "    print(element)",
      'print(*t, n, sep="\\n")',
      "print(to_text(s[0].isascii() and s[0].isdigit()))",
      "print(s[n - 1:n - 1 + 2])",
    ]);
  });

  it("注釈（// の行）は、Python の # の行として写す", () => {
    const result = translateOk(["// 合計を求める", "整数型: s ← 1", "// 出力する", "s を出力する"]);
    expect(result.python).toBe(["# 合計を求める", "s = 1", "# 出力する", "print(s)"].join("\n"));
    expect(result.lineMap).toEqual([1, 2, 3, 4]);
  });

  it("Python で特別な意味をもつ名前は、後ろに _ を付ける", () => {
    const result = translateOk(["整数型: list ← 1, in ← 2", "list + in を出力する"]);
    expect(result.python).toBe(["list_ = 1", "in_ = 2", "print(list_ + in_)"].join("\n"));
    expect(result.notes.some((note) => note.includes("list_"))).toBe(true);
  });

  it("entry を指定すると、最後に呼び出す行を足す（関数なら戻り値を出力する）", () => {
    const source = ["○整数型: add(整数型: a, 整数型の配列: b)", "  return a + b[1]"];
    const result = translateOk(source, { entry: { name: "add", args: [2, [5, 6]] } });
    expect(result.python).toBe(["def add(a, b):", "    return a + b[0]", "", "", "print(add(2, [5, 6]))"].join("\n"));
    // entry がなく、呼び出す文もないときは、そのことを説明に書く
    expect(translateOk(source).notes.some((note) => note.includes("何も出力されません"))).toBe(true);
  });
});

/**
 * 往復のテストに使うプログラム。
 *   category … 分野（describe の見出し）
 *   base     … 配列の要素番号の始まり（省略時は 1）
 *   entry    … 最初に呼ぶ関数（省略時は、手続・関数の外の文を上から実行する）
 */
const ROUND_TRIPS: { category: string; title: string; source: string[]; base?: 0 | 1; entry?: { name: string; args: PseudoValue[] } }[] = [
  // ---------------- 基本 ----------------
  {
    category: "基本",
    title: "合計・平均（実数の出力は、割り切れたら整数の形）",
    source: [
      "整数型の配列: ten ← {70, 80, 90, 61}",
      "整数型: i, kei ← 0",
      "for (i を 1 から tenの要素数 まで 1 ずつ増やす)",
      "  kei ← kei + ten[i]",
      "endfor",
      "kei を出力する",
      "実数型: hei ← kei ÷ tenの要素数",
      "hei を出力する",
      "kei ÷ 7 を出力する",
      "(kei − 1) ÷ 4 を出力する",
      "0.1 + 0.2 を出力する",
    ],
  },
  {
    category: "基本",
    title: "if・elseif・else、and・or・not、論理型の出力",
    source: [
      "整数型: i",
      "論理型: guu",
      "for (i を −2 から 4 まで 1 ずつ増やす)",
      "  guu ← (i mod 2 = 0)",
      "  if (i < 0 and not guu)",
      '    "負の奇数" を出力する',
      "  elseif (i < 0 or i = 0)",
      '    "0 以下" を出力する',
      "  elseif (guu)",
      '    "正の偶数" を出力する',
      "  else",
      '    "正の奇数" を出力する',
      "  endif",
      "  guu を出力する",
      "endfor",
    ],
  },
  {
    category: "基本",
    title: "while・do 〜 while・繰返し処理を終了する",
    source: [
      "整数型: n ← 27, kai ← 0",
      "while (n ≠ 1)",
      "  if (n mod 2 = 0)",
      "    n ← n ÷ 2 の商",
      "  else",
      "    n ← n × 3 + 1",
      "  endif",
      "  kai ← kai + 1",
      "  if (kai ≧ 50)",
      "    繰返し処理を終了する",
      "  endif",
      "endwhile",
      "kai と n をこの順に出力する",
      "do",
      "  n ← n − 7",
      "  n を出力する",
      "while (n > 0)",
    ],
  },
  {
    category: "基本",
    title: "for：減らす・増分 3・1回も回らない・途中で抜けたあとの変数の値",
    source: [
      "整数型: i, j, k, m",
      "for (i を 10 から 1 まで 3 ずつ減らす)",
      "  i を出力する",
      "endfor",
      "for (j を 5 から 4 まで 1 ずつ増やす)",
      '  "回らない" を出力する',
      "endfor",
      "for (k を 1 から 10 まで 1 ずつ増やす)",
      "  if (k × k > 20)",
      "    繰返し処理を終了する",
      "  endif",
      "endfor",
      "k を出力する",
      "for (m を 1 から 4 まで 1 ずつ増やす)",
      "endfor",
      "m を出力する",
    ],
  },
  {
    category: "基本",
    title: "for：中身で終わりの値・変数を書き換える（while に書き直される形）",
    source: [
      "整数型: i, owari ← 3",
      "整数型の配列: a ← {1}",
      "for (i を 1 から owari まで 1 ずつ増やす)",
      "  if (i = 2)",
      "    owari ← 5",
      "  endif",
      "  i を出力する",
      "endfor",
      "for (i を 1 から aの要素数 まで 1 ずつ増やす)",
      "  if (aの要素数 < 4)",
      "    aの末尾 に i を追加する",
      "  endif",
      "endfor",
      "a を出力する",
      "for (i を 1 から 10 まで 1 ずつ増やす)",
      "  i ← i + 2",
      "  i を出力する",
      "endfor",
    ],
  },
  {
    category: "基本",
    title: "負の数の商と余り（÷ … の商、mod、÷ … の余り）",
    source: [
      "整数型: a, b",
      "整数型の配列: x ← {7, −7, 7, −7, 6, −6, 0}",
      "整数型の配列: y ← {2, 2, −2, −2, 3, 3, 5}",
      "整数型: i",
      "for (i を 1 から xの要素数 まで 1 ずつ増やす)",
      "  a ← x[i]",
      "  b ← y[i]",
      "  a ÷ b の商 と a mod b と a ÷ b の余り と a ÷ b をこの順にコンマ区切りで出力する",
      "endfor",
      "−7.5 mod 2 を出力する",
    ],
  },
  {
    category: "基本",
    title: "出力の形：この順に・コンマ区切り・続けて、未定義、文字列と数の連結",
    source: [
      "整数型: a ← 3, mada",
      "実数型: x ← 2.5",
      '文字列型: s ← "ab"',
      "論理型: f ← true",
      "a と s と x と f をこの順に出力する",
      "a と s と x と f をこの順にコンマ区切りで出力する",
      "a と s と x と f をこの順に続けて出力する",
      "mada を出力する",
      's + a + "/" + x + "/" + f を出力する',
      "a + a + s を出力する",
      "str(a) + str(x) を出力する",
      'int("12") + 1 を出力する',
      "max(a, 10) と min(a, 10) と abs(0 − a) をこの順に出力する",
      "8 ÷ 2 を出力する",
      "1 ÷ 3 を出力する",
      "2 ÷ 3 × 3 を出力する",
    ],
  },
  {
    category: "基本",
    title: "ビットの演算と、演算子の優先順位・かっこ",
    source: [
      "整数型: a ← 12, b ← 10",
      "a ∧ b を出力する",
      "a ∨ b を出力する",
      "a << 2 を出力する",
      "a >> 1 を出力する",
      "(a + b) × (a − b) を出力する",
      "a − (b − 3) を出力する",
      "−(a + b) × 2 を出力する",
      "a − b − 1 を出力する",
      "((a < b) = (b < a)) を出力する",
      "(not (a > b) or a = 12) を出力する",
      "(a + b) ÷ 4 の商 × 3 を出力する",
    ],
  },
  {
    category: "基本",
    title: "文字列：文字数・i 文字目・文字の比較・回文の判定",
    source: [
      "○論理型: kaibun(文字列型: s)",
      "  整数型: hidari ← 1, migi ← sの文字数",
      "  while (hidari < migi)",
      "    if (s の hidari 文字目の文字 ≠ s の migi 文字目の文字)",
      "      return false",
      "    endif",
      "    hidari ← hidari + 1",
      "    migi ← migi − 1",
      "  endwhile",
      "  return true",
      "",
      '文字列型: go ← "しんぶんし"',
      "整数型: i",
      '文字列型: gyaku ← ""',
      "for (i を goの文字数 から 1 まで 1 ずつ減らす)",
      "  gyaku ← gyaku + go の i 文字目の文字",
      "endfor",
      "gyaku を出力する",
      "kaibun(go) を出力する",
      'kaibun("abca") を出力する',
      'if ("a" < "b")',
      '  "a が先" を出力する',
      "endif",
    ],
  },
  {
    category: "基本",
    title: "大域変数：手続の中で読む・代入する・配列の要素を書き換える",
    source: [
      "大域: 整数型: kaisu ← 0",
      "大域: 整数型の配列: kiroku ← {0, 0, 0}",
      "大域: 整数型: mada",
      "",
      "○kazoeru(整数型: n)",
      "  kaisu ← kaisu + 1",
      "  kiroku[n] ← kiroku[n] + kaisu",
      "",
      "○整数型: yomu()",
      "  return kaisu × 10",
      "",
      "kazoeru(2)",
      "kazoeru(3)",
      "kazoeru(2)",
      "kaisu と kiroku と yomu() と mada をこの順に出力する",
    ],
  },
  {
    category: "基本",
    title: "要素番号が 0 から始まる設定（arrayBase: 0）",
    base: 0,
    source: [
      "整数型の配列: a ← {4, 9, 2}",
      "整数型: i, saidai ← a[0]",
      "for (i を 1 から aの要素数 − 1 まで 1 ずつ増やす)",
      "  if (a[i] > saidai)",
      "    saidai ← a[i]",
      "  endif",
      "endfor",
      "saidai を出力する",
      '文字列型: s ← "xyz"',
      "s の 1 文字目の文字 を出力する",
      "a[aの要素数 − 1] を出力する",
    ],
  },

  // ---------------- 探索と整列 ----------------
  {
    category: "探索と整列",
    title: "線形探索（見つからないときは −1）",
    source: [
      "○整数型: sagasu(整数型の配列: d, 整数型: x)",
      "  整数型: i",
      "  for (i を 1 から dの要素数 まで 1 ずつ増やす)",
      "    if (d[i] = x)",
      "      return i",
      "    endif",
      "  endfor",
      "  return −1",
      "",
      "整数型の配列: kazu ← {31, 4, 15, 9, 26}",
      "sagasu(kazu, 15) を出力する",
      "sagasu(kazu, 5) を出力する",
    ],
  },
  {
    category: "探索と整列",
    title: "二分探索（entry で呼ぶ）",
    entry: { name: "nibun", args: [[2, 5, 8, 12, 16, 23, 38, 56], 23] },
    source: [
      "○整数型: nibun(整数型の配列: d, 整数型: x)",
      "  整数型: lo ← 1, hi ← dの要素数, mid",
      "  while (lo ≦ hi)",
      "    mid ← (lo + hi) ÷ 2 の商",
      "    if (d[mid] = x)",
      "      return mid",
      "    elseif (d[mid] < x)",
      "      lo ← mid + 1",
      "    else",
      "      hi ← mid − 1",
      "    endif",
      "  endwhile",
      "  return −1",
    ],
  },
  {
    category: "探索と整列",
    title: "選択ソート（入れ替えの文）と、引数の配列を書き換える手続",
    source: [
      "○sentaku(整数型の配列: d)",
      "  整数型: i, j, saisho",
      "  for (i を 1 から dの要素数 − 1 まで 1 ずつ増やす)",
      "    saisho ← i",
      "    for (j を i + 1 から dの要素数 まで 1 ずつ増やす)",
      "      if (d[j] < d[saisho])",
      "        saisho ← j",
      "      endif",
      "    endfor",
      "    d[i] と d[saisho] の値を入れ替える",
      "  endfor",
      "",
      "整数型の配列: kazu ← {8, 3, 5, 1, 9, 2}",
      "sentaku(kazu)",
      "kazu を出力する",
    ],
  },
  {
    category: "探索と整列",
    title: "挿入ソート（短絡評価：j が 0 のとき d[j] を読まない）と、バブルソート（do 〜 while）",
    source: [
      "整数型の配列: d ← {6, 2, 7, 1, 4}",
      "整数型: i, j, te",
      "for (i を 2 から dの要素数 まで 1 ずつ増やす)",
      "  te ← d[i]",
      "  j ← i − 1",
      "  while ((j ≧ 1) and (d[j] > te))",
      "    d[j + 1] ← d[j]",
      "    j ← j − 1",
      "  endwhile",
      "  d[j + 1] ← te",
      "endfor",
      "d を出力する",
      '文字列型の配列: w ← {"なし", "あけび", "くり"}',
      "論理型: kawatta",
      "do",
      "  kawatta ← false",
      "  for (i を 1 から wの要素数 − 1 まで 1 ずつ増やす)",
      "    if (w[i] > w[i + 1])",
      "      w[i] と w[i + 1] を入れ替える",
      "      kawatta ← true",
      "    endif",
      "  endfor",
      "while (kawatta)",
      "w を出力する",
    ],
  },

  // ---------------- スタックとキュー ----------------
  {
    category: "スタックとキュー",
    title: "スタック（末尾に追加・末尾を削除）と、キュー（末尾に追加・先頭を削除）",
    source: [
      "整数型の配列: st ← {}",
      "整数型の配列: q ← {}",
      "整数型: i",
      "for (i を 1 から 4 まで 1 ずつ増やす)",
      "  stの末尾 に i × 10 を追加する",
      "  qの末尾 に i × 10 を追加する",
      "endfor",
      "while (stの要素数 > 1)",
      "  st[stの要素数] を出力する",
      "  stの末尾の要素を削除する",
      "endwhile",
      "while (qの要素数 > 1)",
      "  q[1] を出力する",
      "  qの先頭の要素を削除する",
      "endwhile",
      "st と q をこの順に出力する",
    ],
  },
  {
    category: "スタックとキュー",
    title: "両端キュー（先頭に追加）と、手続で包んだ push・pop（大域の配列）",
    source: [
      "大域: 整数型の配列: yama ← {}",
      "",
      "○push(整数型: x)",
      "  yamaの末尾 に x を追加する",
      "",
      "○整数型: pop()",
      "  整数型: ue ← yama[yamaの要素数]",
      "  yamaの末尾の要素を削除する",
      "  return ue",
      "",
      "push(1)",
      "push(2)",
      "push(3)",
      "pop() + pop() × 10 を出力する",
      "yama を出力する",
      '文字列型の配列: dq ← {"b"}',
      'dqの先頭に "a" を追加する',
      'dqの末尾 に "c" を追加する',
      "dq を出力する",
    ],
  },

  // ---------------- クラスとリスト ----------------
  {
    category: "クラスとリスト",
    title: "単方向リスト：末尾に追加・たどる・未定義の判定・インスタンスの出力",
    source: [
      "クラス: Yoso",
      "  整数型: atai",
      "  Yoso: tsugi",
      "  ○Yoso(整数型: v)",
      "    atai ← v",
      "",
      "大域: Yoso: sento",
      "",
      "○tsuika(整数型: v)",
      "  Yoso: ima",
      "  if (sento が 未定義)",
      "    sento ← Yoso(v)",
      "  else",
      "    ima ← sento",
      "    while (ima.tsugi が 未定義でない)",
      "      ima ← ima.tsugi",
      "    endwhile",
      "    ima.tsugi ← Yoso(v)",
      "  endif",
      "",
      "tsuika(5)",
      "tsuika(8)",
      "tsuika(2)",
      "Yoso: p ← sento",
      "整数型: kei ← 0",
      "while (p ≠ 未定義)",
      "  kei ← kei + p.atai",
      "  p ← p.tsugi",
      "endwhile",
      "kei を出力する",
      "sento.tsugi を出力する",
      "sento を出力する",
      "p を出力する",
      "(sento.tsugi.tsugi.tsugi = 未定義) を出力する",
    ],
  },
  {
    category: "クラスとリスト",
    title: "メソッド・メンバ変数の初期値・参照（同じインスタンスを指す）・インスタンスの配列・メンバの入れ替え",
    source: [
      "クラス: Kouza",
      '  文字列型: namae ← "なし"',
      "  整数型: zandaka ← 0",
      "  整数型の配列: rireki ← {}",
      "  ○Kouza(文字列型: n)",
      "    namae ← n",
      "  ○azukeru(整数型: gaku)",
      "    zandaka ← zandaka + gaku",
      "    rirekiの末尾 に gaku を追加する",
      "  ○論理型: hikidasu(整数型: gaku)",
      "    if (gaku > zandaka)",
      "      return false",
      "    endif",
      "    azukeru(0 − gaku)",
      "    return true",
      "  ○整数型: kaisu()",
      "    return rirekiの要素数",
      "",
      'Kouza: a ← Kouza("A")',
      "Kouza: b ← a",
      "b.azukeru(500)",
      "a.hikidasu(200) と a.hikidasu(900) をこの順に出力する",
      "a.zandaka と b.kaisu() と (a = b) をこの順にコンマ区切りで出力する",
      'Kouzaの配列: retsu ← {a, Kouza("C")}',
      "retsu[2].azukeru(70)",
      "retsu[2].namae + retsu[2].zandaka を出力する",
      "a.rireki を出力する",
      "retsu[1].zandaka と retsu[2].zandaka の値を入れ替える",
      "a を出力する",
      "retsu を出力する",
    ],
  },

  // ---------------- 二次元配列 ----------------
  {
    category: "二次元配列",
    title: "行ごと・列ごとの合計、行数と列数、{n行m列の 0}、転置",
    source: [
      "整数型の二次元配列: hyo ← {{1, 2, 3}, {4, 5, 6}}",
      "整数型の二次元配列: ten ← {3行2列の 0}",
      "整数型: g, r, kei",
      "for (g を 1 から hyoの行数 まで 1 ずつ増やす)",
      "  kei ← 0",
      "  for (r を 1 から hyoの列数 まで 1 ずつ増やす)",
      "    kei ← kei + hyo[g, r]",
      "    ten[r, g] ← hyo[g, r]",
      "  endfor",
      "  kei を出力する",
      "endfor",
      "ten を出力する",
      "ten[3][1] + ten[1, 2] を出力する",
      "hyo[2] を出力する",
    ],
  },
  {
    category: "二次元配列",
    title: "{n個の 配列}：行ごとに別の配列になる（1行を書き換えても、ほかの行は変わらない）",
    source: [
      "整数型の配列: gyo ← {3個の 0}",
      "整数型の二次元配列: m ← {2個の gyo}",
      "整数型の二次元配列: k ← {2個の {1, 2}}",
      "m[1][2] ← 5",
      "k[2, 1] ← 9",
      "gyo[3] ← 7",
      "m と k と gyo をこの順に出力する",
      "整数型の配列の配列: gizagiza ← {{1}, {2, 3}, {}}",
      "gizagiza[2]の要素数 を出力する",
    ],
  },

  // ---------------- 再帰 ----------------
  {
    category: "再帰",
    title: "階乗・フィボナッチ・最大公約数（mod）",
    source: [
      "○整数型: kaijo(整数型: n)",
      "  if (n ≦ 1)",
      "    return 1",
      "  endif",
      "  return n × kaijo(n − 1)",
      "",
      "○整数型: fib(整数型: n)",
      "  if (n < 2)",
      "    return n",
      "  endif",
      "  return fib(n − 1) + fib(n − 2)",
      "",
      "○整数型: gcd(整数型: a, 整数型: b)",
      "  if (b = 0)",
      "    return a",
      "  endif",
      "  return gcd(b, a mod b)",
      "",
      "kaijo(10) と fib(15) と gcd(1071, 462) をこの順に出力する",
    ],
  },
  {
    category: "再帰",
    title: "ハノイの塔（手続の再帰と大域変数）と、配列を再帰でたどる合計",
    source: [
      "大域: 整数型: te ← 0",
      "",
      "○hanoi(整数型: n, 文字列型: kara, 文字列型: made, 文字列型: yobi)",
      "  if (n = 0)",
      "    return",
      "  endif",
      "  hanoi(n − 1, kara, yobi, made)",
      "  te ← te + 1",
      '  kara + "→" + made を出力する',
      "  hanoi(n − 1, yobi, made, kara)",
      "",
      "○整数型: gokei(整数型の配列: d, 整数型: n)",
      "  if (n = 0)",
      "    return 0",
      "  endif",
      "  return d[n] + gokei(d, n − 1)",
      "",
      'hanoi(3, "A", "C", "B")',
      "te を出力する",
      "gokei({3, 1, 4, 1, 5}, 5) を出力する",
    ],
  },

  // ---------------- 細かい決まり ----------------
  {
    category: "細かい決まり",
    title: "「÷」の結果を整数型に入れる・要素番号に使う（Python では int に直す）",
    source: [
      "整数型の配列: d ← {10, 20, 30, 40}",
      "整数型: naka ← dの要素数 ÷ 2",
      "naka を出力する",
      "d[naka] を出力する",
      "d[8 ÷ 2] を出力する",
      "d[naka] ← 6 ÷ 3",
      "d を出力する",
    ],
  },
  {
    category: "細かい決まり",
    title: "宣言しただけの変数は未定義（None を入れておく形）・配列の参照（b ← a）",
    source: [
      "整数型: x",
      "整数型の配列: a ← {1, 2}",
      "整数型の配列: b",
      "if (x が 未定義)",
      '  "まだ" を出力する',
      "endif",
      "b ← a",
      "b[1] ← 9",
      "a を出力する",
      "(a = b) を出力する",
      "(a = {9, 2}) を出力する",
    ],
  },
  {
    category: "細かい決まり",
    title: "長い配列（20 個まで出して、あとは省く）と、入れ子の深いリストの出力",
    source: [
      "クラス: N",
      "  整数型: v",
      "  N: next",
      "  ○N(整数型: x)",
      "    v ← x",
      "",
      "整数型の配列: nagai ← {25個の 1}",
      "nagai を出力する",
      "N: a ← N(1)",
      "a.next ← N(2)",
      "a.next.next ← N(3)",
      "a.next.next.next ← N(4)",
      "a を出力する",
      "a.next.next.next.next ← a",
      "a.next.next を出力する",
    ],
  },
  // ---------------- クラスの継承 ----------------
  {
    category: "クラスの継承",
    title: "上書きと多態・super・3段の継承・コンストラクタのない子クラス・インスタンスの出力（メンバ変数は親の分が先）",
    source: [
      "クラス: Animal",
      "  文字列型: name",
      "  整数型: legs ← 4",
      "  ○Animal(文字列型: n)",
      "    name ← n",
      "  ○文字列型: voice()",
      '    return "?"',
      "  ○show()",
      '    name + "：" + voice() + legs を出力する',
      "",
      "// 子クラスを、孫クラスより後に書いても、Python では親が先に並ぶ",
      "クラス: Puppy（Dog を継承）",
      "  整数型: age ← 1",
      "  ○文字列型: voice()",
      '    return "キャン" + super.voice()',
      "",
      "クラス: Dog（Animal を継承）",
      "  整数型: tricks ← 0",
      "  ○Dog(文字列型: n, 整数型: t)",
      "    super(n)",
      "    tricks ← t",
      "  ○文字列型: voice()",
      '    return "ワン"',
      "  ○show()",
      "    super.show()",
      "    tricks を出力する",
      "",
      "クラス: Bird（Animal を継承）",
      "  ○fly()",
      "    legs ← 2",
      '    name + "が飛ぶ" を出力する',
      "",
      'Animalの配列: minna ← {Animal("ねこ"), Dog("ポチ", 3), Puppy("コロ", 1), Bird("すずめ")}',
      "整数型: i",
      "for (i を 1 から minnaの要素数 まで 1 ずつ増やす)",
      "  minna[i].show()",
      "endfor",
      'Bird: b ← Bird("つばめ")',
      "b.fly()",
      "b.show()",
      "minna[3] を出力する",
      "minna[2] を出力する",
      "b を出力する",
      "Animal: a ← minna[2]",
      "if (a と minna[2] が同じインスタンスを参照している)",
      '  "同じ" を出力する',
      "endif",
      "if (a と b が異なるインスタンスを参照している)",
      '  "ちがう" を出力する',
      "endif",
    ],
  },
  {
    category: "クラスの継承",
    title: "親にコンストラクタがなく、子のコンストラクタが super を呼ばない形（親のメンバ変数を用意する行を補う）",
    source: [
      "クラス: Kihon",
      "  整数型: ten ← 10",
      "  整数型の配列: rireki ← {}",
      "  ○kasan(整数型: n)",
      "    ten ← ten + n",
      "    rirekiの末尾 に n を追加する",
      "",
      "クラス: Bai（Kihon を継承）",
      "  整数型: bairitsu",
      "  ○Bai(整数型: b)",
      "    bairitsu ← b",
      "  ○kasan(整数型: n)",
      "    super.kasan(n × bairitsu)",
      "",
      "Kihon: k ← Kihon()",
      "Bai: b ← Bai(3)",
      "k.kasan(5)",
      "b.kasan(5)",
      "b.kasan(1)",
      "k と b をこの順に出力する",
    ],
  },

  // ---------------- あとから足された書き方 ----------------
  {
    category: "あとから足された書き方",
    title: "累乗（a の b 乗）：負の指数は実数・単項の − との順番・× より先",
    source: [
      "整数型: n ← 5",
      "整数型: x ← 2 の n 乗",
      "x を出力する",
      "2 の 10 乗 と 2 の (−1) 乗 と 3 × 2 の 3 乗 をこの順に出力する",
      "(0 − 2) の 2 乗 を出力する",
      "−(2 の 2 乗) を出力する",
      "2 の (n − 1) 乗 + 1 を出力する",
      "2.5 の 2 乗 を出力する",
      "9 の 0.5 乗 を出力する",
    ],
  },
  {
    category: "あとから足された書き方",
    title: "「の全ての要素」の出力：1つずつ・空の配列・ほかの値と並べる・コンマ区切り・実数の配列",
    source: [
      "整数型の配列: t ← {3, 1, 2}",
      "整数型の配列: kara ← {}",
      "実数型の配列: r ← {0.5, 2, 1.25}",
      "整数型: moves ← 7",
      "t の全ての要素を出力する",
      "kara の全ての要素を出力する",
      "t の全ての要素と moves をこの順に出力する",
      "t の全ての要素と moves をこの順にコンマ区切りで出力する",
      "r の全ての要素を出力する",
      "r の全ての要素と moves をこの順にコンマ区切りで出力する",
      '"終わり" を出力する',
    ],
  },
  {
    category: "あとから足された書き方",
    title: "substr・toInt・isDigit（文字は 1 文字目から数える）",
    source: [
      '文字列型: s ← "tel:0312345678"',
      "整数型: i, kazu ← 0",
      "substr(s, 1, 3) を出力する",
      "substr(s, 5, 2) を出力する",
      "for (i を 1 から sの文字数 まで 1 ずつ増やす)",
      "  if (isDigit(s の i 文字目の文字))",
      "    kazu ← kazu + 1",
      "  endif",
      "endfor",
      "kazu を出力する",
      "i ← 7",
      "toInt(substr(s, i, 4)) + 1 を出力する",
      'isDigit("12") と isDigit("1a") と isDigit("") と isDigit("２") をこの順に出力する',
      "substr(s, i + 1, 0) + substr(s, sの文字数, 1) を出力する",
    ],
  },
];

describe.skipIf(!hasPython)("往復のテスト：訳した Python を python3 で動かすと、runPseudo と同じ出力になる", () => {
  const categories = [...new Set(ROUND_TRIPS.map((program) => program.category))];
  for (const category of categories) {
    describe(category, () => {
      for (const program of ROUND_TRIPS.filter((p) => p.category === category)) {
        it(program.title, () => {
          expectSameOutput(program.source.join("\n"), { arrayBase: program.base ?? 1, entry: program.entry });
        });
      }
    });
  }
});

describe("「空白を出力する」「改行を出力する」（2026-12-13 に追加。alg-0252）", () => {
  /** 字下げした右寄せの三角形（n 段）。段ごとに、空白を n − i 個、「*」を i 個出してから改行する */
  const triangle = [
    "整数型: n ← 3",
    "整数型: i, j",
    "for (i を 1 から n まで 1 ずつ増やす)",
    "  for (j を 1 から n − i まで 1 ずつ増やす)",
    "    空白を出力する",
    "  endfor",
    "  for (j を 1 から i まで 1 ずつ増やす)",
    '    "*" を出力する',
    "  endfor",
    "  改行を出力する",
    "endfor",
  ];

  it("改行するまで同じ行につなげる訳になる（print の end=\"\"）。改行は print()", () => {
    const { python } = translateOk(triangle);
    expect(python).toContain('print(" ", end="")');
    expect(python).toContain('print("*", end="")');
    expect(python).toContain("print()");
  });

  it("「改行を出力する」がないプログラムは、今までどおり1回で1行（空白も1行）", () => {
    const { python } = translateOk(["空白を出力する", '"a" を出力する']);
    expect(python).toContain('print(" ")');
    expect(python).toContain('print("a")');
    expect(python).not.toContain('end=""');
  });

  it.skipIf(!hasPython)("訳した Python を動かすと、エンジンと同じ形になる", () => {
    expectSameOutput(triangle.join("\n"));
    // 最後に改行しないで終わったプログラムも、残った行が同じになる
    expectSameOutput(['"a" を出力する', "改行を出力する", '"b" と "c" をこの順に出力する'].join("\n"));
  });
});

describe.skipIf(!hasPython)("画面の見本のプログラム（playground-samples.ts）は、全部訳せて、出力が同じになる", () => {
  for (const sample of PLAYGROUND_SAMPLES) {
    // 「終わらない繰返し」の見本は、わざと止まらないプログラム（エンジンでは上限のエラーになる）なので、
    // 出力は比べられない。訳せること（Python の while になること）だけを確かめる
    if (sample.id === "infinite-loop") {
      it(`${sample.title}：訳せる（止まらないプログラムなので、実行はしない）`, () => {
        const result = translatePseudo(sample.source);
        expect(result.ok && result.python).toContain("while n != 0:");
      });
      continue;
    }
    it(sample.title, () => {
      // 画面と同じように、引数の文字列（例：`{14, 3, 27}, 8`）を値に直してから渡す
      const args = parseArgs(sample.args);
      if (!args.ok) throw new Error(`見本の引数が読めない：${args.message}`);
      const entry = sample.entry === null ? undefined : { name: sample.entry, args: args.args };
      expectSameOutput(sample.source, { arrayBase: 1, entry });
    });
  }
});

describe("訳せない書き方は、行番号つきのエラーにする", () => {
  it("文法の誤りは、実行エンジンと同じエラー（行番号つき）", () => {
    const error = translateError(["整数型: x ← 1", "if (x > 0)", "  x を出力する"]);
    expect(error.message).toMatch(/^\d+行目：/);
    expect(error.line).toBeGreaterThan(0);
  });

  it("宣言していない変数・見つからない手続", () => {
    expect(translateError(["整数型: x ← 1", "y ← x"]).message).toBe(
      "2行目：変数 y が宣言されていません。使う前に「整数型: y」のように宣言してください",
    );
    expect(translateError(["整数型: x ← 1", "", "x ← nai(x)"]).message).toContain("3行目：手続・関数 nai が見つかりません");
  });

  it("手続・関数の外で宣言した変数を、手続の中で使う（エンジンでもエラーになる形）", () => {
    const error = translateError(["整数型: soto ← 1", "○f()", "  soto を出力する"]);
    expect(error.line).toBe(3);
    expect(error.message).toContain("「大域:」を付けて宣言します");
  });

  it("手続・関数の外の return", () => {
    expect(translateError(["整数型: x ← 1", "return"]).message).toContain("2行目：手続・関数の外に書いた return");
  });

  it("入れ替えの片方が、もう片方の要素番号に使われている形", () => {
    const error = translateError(["整数型の配列: a ← {3, 1, 2}", "整数型: i ← 1", "i と a[i] の値を入れ替える"]);
    expect(error.line).toBe(3);
  });

  it("親クラスにコンストラクタがあるのに、子のコンストラクタの最初の行で super(…) を呼んでいない形", () => {
    const source = ["クラス: A", "  整数型: v", "  ○A(整数型: x)", "    v ← x", "クラス: B（A を継承）", "  整数型: w", "  ○B()", "    w ← 1", "    super(2)"];
    const error = translateError(source);
    expect(error.line).toBe(7);
    expect(error.message).toContain("最初の行で super(…) を呼ぶ形");
    // 親クラスが見つからないときも、行番号つきのエラー
    expect(translateError(["クラス: C（Nai を継承）", "  整数型: v"]).message).toContain("1行目：クラス C の親クラス Nai が見つかりません");
  });

  it("entry の手続がない・プログラムが空", () => {
    expect(translateError(["整数型: x ← 1"], { entry: { name: "nai", args: [] } }).message).toContain("nai が、プログラムにありません");
    expect(translateError(["// 注釈だけ"]).message).toBe("1行目：訳す擬似言語のプログラムがありません");
    expect(translateError([""]).line).toBe(1);
  });
});

describe("どんな文字列を渡しても、例外を投げない", () => {
  it("おかしな入力でも、ok: false を返すだけ", () => {
    const inputs = ["", "   ", "\n\n", "if", "○", "クラス:", "x ← ", '"閉じない', "{{{{", "整数型: __proto__ ← 1", "/* 閉じない", "a".repeat(5000), "(".repeat(3000)];
    for (const input of inputs) {
      expect(() => translatePseudo(input)).not.toThrow();
      expect(() => translatePseudo(input, { arrayBase: 0, entry: { name: "x", args: [] } })).not.toThrow();
    }
  });

  it("文字列でないものや、おかしな設定を渡しても、例外を投げない", () => {
    expect(translatePseudo(undefined as unknown as string).ok).toBe(false);
    expect(translatePseudo(123 as unknown as string).ok).toBe(false);
    expect(() => translatePseudo("整数型: x ← 1", null as unknown as TranslatePseudoOptions)).not.toThrow();
    expect(() =>
      translatePseudo("○f(整数型: a)\n  a を出力する", { entry: { name: "f", args: "x" as unknown as PseudoValue[] } }),
    ).not.toThrow();
  });
});
