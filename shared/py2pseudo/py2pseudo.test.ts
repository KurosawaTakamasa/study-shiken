/*
  shared/py2pseudo/（Python → 擬似言語の翻訳）の単体テスト。
  入口の translatePython() に Python のプログラムを渡して、次のことを確かめます。

    1. 1つ1つの書き方の訳し方（期待する擬似言語の文字列と、そのまま比べる）
    2. 往復のテスト（いちばん大事）：Python のプログラムを訳し、訳した擬似言語を実行エンジン（runPseudo）で
       動かした出力が、そのプログラムを本物の Python（python3）で動かした出力と同じになること。
       arrayBase が 1 のときと 0 のときの両方で確かめます（訳すときと実行するときで、同じ arrayBase を使う）。
       期待する出力は、テストを書くときに python3 で実際に実行して求め、その結果の文字列をここに書いています。
    3. 訳せない書き方は、行番号つきのエラーになること
    4. どんな文字列を渡しても、例外を投げないこと

  ■ 往復のテストで、出力を「空白で区切った並び」にして比べる理由
    Python の print(a, b) は「a b」を1行に出力します。これは擬似言語でも
    「a と " " と b をこの順に続けて出力する」と訳すので、同じ1行になります。
    ただし print(x, end=" ") は改行せずに続けて出力し、擬似言語には「改行しない」の書き分けがないので、
    end= を使ったプログラムだけは、行の区切り方が Python と違います。
    そこで、ふだんは両方の出力を空白と改行で区切って並べたもの（["1", "2", "5"] のような配列）にしてから比べます。
    値そのものと、出てくる順番は、きちんと比べられます。
    print(a, b) の訳し方を確かめるプログラム（lines: true を付けたもの）は、空白も行の区切りも大事なので、
    出力を改行で区切った「行の配列」どうしで比べます。
*/

import { describe, expect, it } from "vitest";

import { runPseudo } from "../pseudo/index";
import { translatePython, type TranslateResult } from "./index";

/** 訳して、成功したときの結果を返す（失敗したら、エラーの文を出してテストを失敗させる） */
function translateOk(lines: string[], arrayBase: 0 | 1 = 1) {
  const result = translatePython(lines.join("\n"), { arrayBase });
  if (!result.ok) throw new Error(`訳せるはずが、訳せなかった：${result.errors.map((e) => e.message).join(" / ")}`);
  return result;
}

/** 訳して、失敗したときの最初のエラーを返す（成功したらテストを失敗させる） */
function translateError(lines: string[]) {
  const result = translatePython(lines.join("\n"));
  if (result.ok) throw new Error(`訳せないはずが、訳せた：\n${result.pseudo}`);
  return result.errors[0];
}

/** 出力を、空白と改行で区切った並びにする（ファイルの先頭の説明を参照） */
function words(text: string): string[] {
  return text.split(/\s+/).filter((w) => w !== "");
}

describe("1つ1つの書き方の訳し方", () => {
  it("代入と print：宣言を先頭にまとめ、x ← 1、x を出力する にする", () => {
    const result = translateOk(["x = 1", "print(x)"]);
    expect(result.pseudo).toBe(["整数型: x", "", "x ← 1", "x を出力する"].join("\n"));
  });

  it("複合代入と算術：+= は ← x + …、// は「÷ … の商」、% は mod", () => {
    const result = translateOk(["x = 7", "y = 2", "x += 3", "x -= 1", "x *= 2", "x //= y", "x %= 5", "print(x)"]);
    expect(result.pseudo).toBe(
      [
        "整数型: x, y",
        "",
        "x ← 7",
        "y ← 2",
        "x ← x + 3",
        "x ← x − 1",
        "x ← x × 2",
        "x ← x ÷ y の商",
        "x ← x mod 5",
        "x を出力する",
      ].join("\n"),
    );
  });

  it("/ は ÷ にして、変数は実数型にする", () => {
    const result = translateOk(["a = 7", "c = a / 2", "print(c)"]);
    expect(result.pseudo).toBe(["整数型: a", "実数型: c", "", "a ← 7", "c ← a ÷ 2", "c を出力する"].join("\n"));
  });

  // 2026-11-21：複数の値の print は、Python と同じ1行になるように「" " をはさんで続けて出力する」形に変えたので、
  // 期待する訳もその形に直した（このテストが確かめたいのは比較の記号の訳し方で、print の形は付随するもの）。
  it("比較の記号：== は =、!= は ≠、<= は ≦、>= は ≧。複数の値の print は「\" \" をはさんで続けて出力する」", () => {
    const result = translateOk(["a = 3", "b = 5", "print(a == b, a != b, a <= b, a >= b)"]);
    expect(result.pseudo.split("\n").at(-1)).toBe(
      'a = b と " " と a ≠ b と " " と a ≦ b と " " と a ≧ b をこの順に続けて出力する',
    );
    expect(result.notes).toContain("True・False は，擬似言語では true・false と出力されます");
  });

  it("and・or・not と、かっこ（Python の not a == b は not (a = b) にする）", () => {
    const result = translateOk([
      "p = True",
      "q = False",
      "x = 1",
      "r = not p or q and p",
      "s = not x == 1",
      "t = (x + 1) * 2 - (3 - x)",
    ]);
    expect(result.pseudo).toBe(
      [
        "論理型: p, q, r, s",
        "整数型: x, t",
        "",
        "p ← true",
        "q ← false",
        "x ← 1",
        "r ← not p or q and p",
        "s ← not (x = 1)",
        "t ← (x + 1) × 2 − (3 − x)",
      ].join("\n"),
    );
  });

  it("range(n) の i が添字としてだけ使われていれば、1 から n までの for にする（添字はそのまま）", () => {
    const result = translateOk(["n = 5", "a = [0] * n", "for i in range(n):", "    a[i] = 1"]);
    expect(result.pseudo).toBe(
      [
        "整数型: n, i",
        "整数型の配列: a",
        "",
        "n ← 5",
        "a ← {n個の 0}",
        "for (i を 1 から n まで 1 ずつ増やす)",
        "  a[i] ← 1",
        "endfor",
      ].join("\n"),
    );
  });

  it("arrayBase が 0 なら、範囲を変えずに 0 から n − 1 までにする", () => {
    const result = translateOk(["n = 5", "a = [0] * n", "for i in range(n):", "    a[i] = 1"], 0);
    expect(result.pseudo).toContain("for (i を 0 から n − 1 まで 1 ずつ増やす)\n  a[i] ← 1");
    expect(result.notes).toContain("range の終わりの値は含まないので，「まで」の値を n − 1 にしました");
  });

  it("range(a, b, step) と、負の増分（ずつ減らす）", () => {
    const result = translateOk(["for i in range(2, 10, 3):", "    print(i)", "for j in range(5, 0, -1):", "    print(j)"]);
    expect(result.pseudo).toBe(
      [
        "整数型: i, j",
        "",
        "for (i を 2 から 9 まで 3 ずつ増やす)",
        "  i を出力する",
        "endfor",
        "for (j を 5 から 1 まで 1 ずつ減らす)",
        "  j を出力する",
        "endfor",
      ].join("\n"),
    );
  });

  it("i を出力しているなら範囲は変えず、添字に 1 を足す（a[i] → a[i + 1]）", () => {
    const result = translateOk(["a = [4, 5]", "for i in range(len(a)):", "    print(i, a[i])"]);
    // 2026-11-21：print(i, a[i]) の訳を「" " をはさんで続けて出力する」形に変えたので、期待する訳を直した
    expect(result.pseudo).toContain(
      'for (i を 0 から aの要素数 − 1 まで 1 ずつ増やす)\n  i と " " と a[i + 1] をこの順に続けて出力する',
    );
    expect(result.notes).toContain("配列の要素番号は 1 から始まるので，Python の添字に 1 を足しました（例：a[i] → a[i + 1]）");
  });

  it("for x in リスト は、要素番号の変数を作って、1つずつ取り出す for にする", () => {
    const result = translateOk(["a = [3, 1]", "for x in a:", "    print(x)"]);
    expect(result.pseudo).toBe(
      [
        "整数型の配列: a",
        "整数型: x, i",
        "",
        "a ← {3, 1}",
        "for (i を 1 から aの要素数 まで 1 ずつ増やす)",
        "  x ← a[i]",
        "  x を出力する",
        "endfor",
      ].join("\n"),
    );
  });

  it("for c in 文字列 は、「s の i 文字目の文字」で1文字ずつ取り出す", () => {
    const result = translateOk(['s = "ab"', "for c in s:", "    print(c)"]);
    expect(result.pseudo).toContain("for (i を 1 から sの文字数 まで 1 ずつ増やす)\n  c ← s の i 文字目の文字");
  });

  it("append・pop()・pop(0)。x = a.pop() は「値を読む」と「削除する」の2行にする", () => {
    const result = translateOk(["a = [1, 2]", "a.append(3)", "a.pop()", "a.pop(0)", "x = a.pop()"]);
    expect(result.pseudo).toBe(
      [
        "整数型の配列: a",
        "整数型: x",
        "",
        "a ← {1, 2}",
        "aの末尾に 3 を追加する",
        "aの末尾の要素を削除する",
        "aの先頭の要素を削除する",
        "x ← a[aの要素数]",
        "aの末尾の要素を削除する",
      ].join("\n"),
    );
  });

  it("len() は、文字列なら文字数、二次元なら行数・列数、リストなら要素数", () => {
    const result = translateOk(['s = "abc"', "m = [[1, 2], [3, 4]]", "print(len(s), len(m), len(m[0]), len(m[1]))"]);
    // 2026-11-21：複数の値の print の訳を「" " をはさんで続けて出力する」形に変えたので、期待する訳を直した
    expect(result.pseudo.split("\n").at(-1)).toBe(
      'sの文字数 と " " と mの行数 と " " と mの列数 と " " と m[2]の要素数 をこの順に続けて出力する',
    );
  });

  it("二次元のリスト [[0] * m for _ in range(n)] は {n行m列の 0}、m[i][j] は m[i, j]", () => {
    const result = translateOk(["m = [[0] * 3 for _ in range(2)]", "m[1][2] = 5", "print(m[1][2])"]);
    expect(result.pseudo).toBe(
      ["整数型の二次元配列: m", "", "m ← {2行3列の 0}", "m[2, 3] ← 5", "m[2, 3] を出力する"].join("\n"),
    );
  });

  it("文字列の s[i] は「s の (i + 1) 文字目の文字」（arrayBase が 0 でも、文字目は 1 から数える）", () => {
    for (const base of [1, 0] as const) {
      const result = translateOk(['s = "abc"', "i = 1", "print(s[i])"], base);
      expect(result.pseudo.split("\n").at(-1)).toBe("s の (i + 1) 文字目の文字 を出力する");
    }
  });

  it("def：値を返す関数は「○整数型: add(…)」、返さない関数は「○show(…)」。型は呼び出し側の値から推測する", () => {
    const result = translateOk(["def add(a, b):", "    return a + b", "", "def show(x):", "    print(x)", "", "show(add(1, 2))"]);
    expect(result.pseudo).toBe(
      ["○整数型: add(整数型: a, 整数型: b)", "  return a + b", "", "○show(整数型: x)", "  x を出力する", "", "show(add(1, 2))"].join(
        "\n",
      ),
    );
    expect(result.lineMap).toEqual([1, 2, 0, 4, 5, 0, 7]);
  });

  it("関数から使う外側の変数は「大域:」を付けて宣言する（global）", () => {
    const result = translateOk(["count = 0", "def inc():", "    global count", "    count += 1", "inc()", "print(count)"]);
    expect(result.pseudo).toBe(
      ["大域: 整数型: count", "", "○inc()", "  count ← count + 1", "", "count ← 0", "inc()", "count を出力する"].join("\n"),
    );
  });

  it("a, b = b, a は、一時変数 tmp を使って1つずつ代入する", () => {
    const result = translateOk(["x = 1", "y = 2", "x, y = y, x"]);
    expect(result.pseudo).toBe(["整数型: x, y, tmp", "", "x ← 1", "y ← 2", "tmp ← x", "x ← y", "y ← tmp"].join("\n"));
    expect(result.lineMap).toEqual([0, 0, 1, 2, 3, 3, 3]);
  });

  it("if・elif・else と break（繰返し処理を終了する）。endif などの行の lineMap は 0", () => {
    const result = translateOk([
      "for i in range(3):",
      "    if i == 1:",
      "        break",
      "    elif i == 0:",
      '        print("zero")',
      "    else:",
      "        print(i)",
    ]);
    expect(result.pseudo).toBe(
      [
        "整数型: i",
        "",
        "for (i を 0 から 2 まで 1 ずつ増やす)",
        "  if (i = 1)",
        "    繰返し処理を終了する",
        "  elseif (i = 0)",
        '    "zero" を出力する',
        "  else",
        "    i を出力する",
        "  endif",
        "endfor",
      ].join("\n"),
    );
    expect(result.lineMap).toEqual([0, 0, 1, 2, 3, 4, 5, 0, 7, 0, 0]);
  });

  it("while stack: のような条件は、「stackの要素数 > 0」のような比較の式に直す", () => {
    const result = translateOk(["st = [1]", "while st:", "    st.pop()", "n = 0", "if not n:", "    print(n)"]);
    expect(result.pseudo).toContain("while (stの要素数 > 0)");
    expect(result.pseudo).toContain("if (n = 0)");
  });

  it("組み込み関数 str・int・abs・max・min", () => {
    const result = translateOk(["x = 3", 'print(str(x) + "!", int("12"), abs(-x), max(x, 4), min(x, 4))']);
    // 2026-11-21：複数の値の print の訳を「" " をはさんで続けて出力する」形に変えたので、期待する訳を直した
    expect(result.pseudo.split("\n").at(-1)).toBe(
      'str(x) + "!" と " " と int("12") と " " と abs(−x) と " " と max(x, 4) と " " と min(x, 4) をこの順に続けて出力する',
    );
  });

  it("累乗 ** は、掛け算をくり返す形にする", () => {
    const result = translateOk(["x = 3", "y = (x + 1) ** 3", "print(x ** 2)"]);
    expect(result.pseudo).toContain("y ← (x + 1) × (x + 1) × (x + 1)");
    expect(result.pseudo).toContain("x × x を出力する");
  });

  it("擬似言語の予約語と重なる名前（mod・do）は、後ろに _ を付けた名前に変えて notes に書く", () => {
    const result = translateOk(["mod = 7", "do = 3", "print(mod + do)"]);
    expect(result.pseudo).toBe(["整数型: mod_, do_", "", "mod_ ← 7", "do_ ← 3", "mod_ + do_ を出力する"].join("\n"));
    expect(result.notes).toContain("mod は擬似言語では決まった意味のある語なので，名前を mod_ に変えました");
  });

  it("注釈（#）と、関数の説明（docstring）は訳さずに飛ばす", () => {
    const result = translateOk(["def sq(x):", '    """x の2乗を返す"""', "    return x * x  # 2乗", "# 外側の注釈", "print(sq(4))"]);
    expect(result.pseudo).toBe(["○整数型: sq(整数型: x)", "  return x × x", "", "sq(4) を出力する"].join("\n"));
  });

  it("型を推測した結果を notes に書く", () => {
    const result = translateOk(["i = 0", 's = "a"', "a = [1.5]"]);
    expect(result.notes).toContain("型は，値と使われ方から推測しました（i：整数型，s：文字列型，a：実数型の配列）");
  });

  it("型が分からない変数（None だけを入れた変数）は整数型にして、notes に書く", () => {
    const result = translateOk(["x = None"]);
    expect(result.pseudo).toBe(["整数型: x", "", "x ← 未定義"].join("\n"));
    expect(result.notes).toContain("変数 x の型が分からなかったので，整数型にしました");
  });

  it("呼ばれていない関数の引数は、使われ方（for x in a、a[i]）から配列とみなして、notes に書く", () => {
    const result = translateOk(["def total(a):", "    s = 0", "    for x in a:", "        s += x", "    return s"]);
    expect(result.pseudo.split("\n")[0]).toBe("○整数型: total(整数型の配列: a)");
    expect(result.notes).toContain("関数 total の引数 a の型が分からなかったので，整数型の配列にしました");
  });

  it("print(a, b) は、値のあいだに \" \" をはさんで、1行に続けて出力する形にし、notes で知らせる", () => {
    const result = translateOk(["a = 3", "b = 5", "print(a, b)"]);
    expect(result.pseudo.split("\n").at(-1)).toBe('a と " " と b をこの順に続けて出力する');
    expect(result.notes).toContain("print(a, b) は，値のあいだに空白（sep= を書いたときはその文字列）をはさんで1行に出力する形にしました");
  });

  it("print の値が1つなら、今までどおり「x を出力する」で、print(a, b) の notes は出ない", () => {
    const result = translateOk(["x = 1", "print(x)"]);
    expect(result.pseudo.split("\n").at(-1)).toBe("x を出力する");
    expect(result.notes).not.toContain("print(a, b) は，値のあいだに空白（sep= を書いたときはその文字列）をはさんで1行に出力する形にしました");
  });

  it('sep="-" ならあいだに "-" を、sep="" なら何もはさまない', () => {
    const dash = translateOk(['print(1, 2, sep="-")']);
    expect(dash.pseudo.split("\n").at(-1)).toBe('1 と "-" と 2 をこの順に続けて出力する');
    const none = translateOk(['print(1, 2, 3, sep="")']);
    expect(none.pseudo.split("\n").at(-1)).toBe("1 と 2 と 3 をこの順に続けて出力する");
    // notes の文が「空白をはさんで」だけだと sep= の訳と食い違って見えるので、sep= のことも書いてあるかを確かめる
    expect(dash.notes).toContain(
      "print(a, b) は，値のあいだに空白（sep= を書いたときはその文字列）をはさんで1行に出力する形にしました",
    );
  });

  it("end= を付けた print(a, b) も1行にまとめて出力し、end= の notes は「print 1回ごとに1行」と知らせる", () => {
    const result = translateOk(['print(1, 2, end="")']);
    expect(result.pseudo.split("\n").at(-1)).toBe('1 と " " と 2 をこの順に続けて出力する');
    expect(result.notes).toContain(
      "print の end= は擬似言語にないので，print 1回ごとに1行ずつ出力する形にしました（改行の位置は Python と違います）",
    );
  });

  it("論理型・実数を含む print(a, b) でも、true・false や実数の表記の notes は今までどおり出る", () => {
    const result = translateOk(["ok = True", "r = 7 / 2", "print(ok, r)"]);
    expect(result.pseudo.split("\n").at(-1)).toBe('ok と " " と r をこの順に続けて出力する');
    expect(result.notes).toContain("True・False は，擬似言語では true・false と出力されます");
    expect(result.notes).toContain(
      "実数は，Python では 2.0 のように出力されることがありますが，擬似言語では 2 のように出力されます",
    );
    expect(result.notes).toContain("print(a, b) は，値のあいだに空白（sep= を書いたときはその文字列）をはさんで1行に出力する形にしました");
  });

  it('f 文字列 f"x={x}" は、"x=" + str(x) の形にして、notes で知らせる', () => {
    const result = translateOk(["x = 3", 'print(f"x={x}")']);
    expect(result.pseudo.split("\n").at(-1)).toBe('"x=" + str(x) を出力する');
    expect(result.notes).toContain("f 文字列は，文字列を + でつなぐ形にしました");
  });

  it("f 文字列の { } の中が文字列なら str() を付けず、全体が式1つなら str(x) だけにする", () => {
    const name = translateOk(['name = "太郎"', 'print(f"{name}さん")']);
    expect(name.pseudo.split("\n").at(-1)).toBe('name + "さん" を出力する');
    const only = translateOk(["n = 5", 'm = f"{n}"', "print(m)"]);
    expect(only.pseudo.split("\n")).toContain("m ← str(n)");
    // 文字列型の変数 m に入るので、宣言も文字列型になる
    expect(only.pseudo.split("\n")).toContain("文字列型: m");
  });

  it("f 文字列の {{ と }} は文字の { と }、式は + の優先順位に合わせてかっこを付ける", () => {
    expect(translateOk(['print(f"{{}}")']).pseudo).toBe('"{}" を出力する');
    const sum = translateOk(["a = 2", "b = 3", 'print(f"{a + b}={a}+{b}")']);
    expect(sum.pseudo.split("\n").at(-1)).toBe('str(a + b) + "=" + str(a) + "+" + str(b) を出力する');
    // { } の中が文字列どうしの + なら、2つ目以降はかっこで囲む（左から順に計算する + の意味を変えないため）
    const words = translateOk(['s = "a"', 't = "b"', 'print(f"[{s + t}]")']);
    expect(words.pseudo.split("\n").at(-1)).toBe('"[" + (s + t) + "]" を出力する');
  });

  it("並べて書いた文字列と f 文字列（\"a\" f\"{x}\"）は、1つの文字列としてつなぐ", () => {
    const result = translateOk(["x = 1", 'print("a" f"{x}" "b")']);
    expect(result.pseudo.split("\n").at(-1)).toBe('"a" + str(x) + "b" を出力する');
  });

  it("lineMap の長さは、擬似言語の行数と同じ", () => {
    const result = translateOk(["a = [5, 3]", "for x in a:", "    if x > 4:", "        print(x)"]);
    expect(result.lineMap).toHaveLength(result.pseudo.split("\n").length);
  });
});

/**
 * 往復のテストに使うプログラム。
 * expected は、python の行をファイルに保存して python3 で実際に実行したときの出力（標準出力）そのもの。
 */
const ROUND_TRIPS: { title: string; python: string[]; expected: string; lines?: boolean }[] = [
  {
    // print(a, b) の訳し方（" " をはさんで続けて出力する）を確かめるプログラム。
    // 空白と行の区切りまで Python と同じになることを確かめたいので、lines: true で「行の配列」どうしを比べる。
    title: "print(a, b)：値のあいだに空白をはさんで1行に出力する（行ごとに比べる）",
    lines: true,
    python: [
      "a = 3",
      "b = 5",
      "print(a, b)",
      'name = "太郎"',
      "age = 20",
      'print("名前:", name, "年齢:", age)',
      "q = [4, 7, 1]",
      "x = 2",
      "print(x, len(q))",
      "for i in range(len(q)):",
      "    print(i, q[i])",
      'print(1, 2, sep="-")',
      'print(1, 2, 3, sep="")',
      // 「と」を含む文字列・空の文字列・2文字の sep でも、値の区切りと出力が崩れないこと
      'print("AとB", "", 3)',
      'print(1, 2, sep=", ")',
    ],
    expected: "3 5\n名前: 太郎 年齢: 20\n2 3\n0 4\n1 7\n2 1\n1-2\n123\nAとB  3\n1, 2\n",
  },
  {
    // f 文字列の訳し方（+ でつなぐ形）を確かめるプログラム。空白の位置まで同じになるか、行ごとに比べる。
    title: "f 文字列：文字の部分と str(式) を + でつなぐ（行ごとに比べる）",
    lines: true,
    python: ["x = 3", "y = 4", 'print(f"x={x}, y={y}, sum={x + y}")', 'name = "花子"', 'print(f"{name}さん、{{ok}}")'],
    expected: "x=3, y=4, sum=7\n花子さん、{ok}\n",
  },
  {
    // for の中で f 文字列を使う。i を出力するので、arrayBase 1 では添字のほうに 1 を足す形になる
    title: "f 文字列：for の中で、番号と要素を1行ずつ出力する（行ごとに比べる）",
    lines: true,
    python: [
      "scores = [70, 85, 92]",
      "total = 0",
      "for i in range(len(scores)):",
      "    total += scores[i]",
      '    print(f"{i + 1}番目: {scores[i]}点")',
      // 平均は // で整数にする（/ の実数は、Python と擬似言語で表示の桁数が違うため。notes の「実数は…」を参照）
      'print(f"合計 {total} 点、平均 {total // len(scores)} 点")',
    ],
    expected: "1番目: 70点\n2番目: 85点\n3番目: 92点\n合計 247 点、平均 82 点\n",
  },
  {
    title: "合計の for（range(1, 11)）",
    python: [
      "s = 0",
      "for i in range(1, 11):",
      "    s += i",
      "print(s)",
    ],
    expected: "55\n",
  },
  {
    title: "for x in リスト の合計",
    python: [
      "a = [3, 1, 4, 1, 5, 9, 2, 6]",
      "total = 0",
      "for x in a:",
      "    total += x",
      "print(total)",
    ],
    expected: "31\n",
  },
  {
    title: "二分探索（関数・while・elif・// ）",
    python: [
      "def binary_search(a, target):",
      "    lo, hi = 0, len(a) - 1",
      "    while lo <= hi:",
      "        mid = (lo + hi) // 2",
      "        if a[mid] == target:",
      "            return mid",
      "        elif a[mid] < target:",
      "            lo = mid + 1",
      "        else:",
      "            hi = mid - 1",
      "    return -1",
      "",
      "data = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]",
      "print(binary_search(data, 23))",
      "print(binary_search(data, 2))",
      "print(binary_search(data, 7))",
    ],
    expected: "5\n0\n-1\n",
  },
  {
    title: "バブルソート（入れ替えと print の end）",
    python: [
      "def bubble_sort(a):",
      "    n = len(a)",
      "    for i in range(n - 1):",
      "        for j in range(n - 1 - i):",
      "            if a[j] > a[j + 1]:",
      "                a[j], a[j + 1] = a[j + 1], a[j]",
      "",
      "data = [5, 2, 9, 1, 5, 6]",
      "bubble_sort(data)",
      "for v in data:",
      "    print(v, end=\" \")",
      "print()",
    ],
    expected: "1 2 5 5 6 9 \n",
  },
  {
    title: "再帰の階乗",
    python: [
      "def fact(n):",
      "    if n <= 1:",
      "        return 1",
      "    return n * fact(n - 1)",
      "",
      "print(fact(5))",
      "print(fact(10))",
    ],
    expected: "120\n3628800\n",
  },
  {
    title: "再帰のフィボナッチ",
    python: [
      "def fib(n):",
      "    if n < 2:",
      "        return n",
      "    return fib(n - 1) + fib(n - 2)",
      "",
      "for k in range(10):",
      "    print(fib(k))",
    ],
    expected: "0\n1\n1\n2\n3\n5\n8\n13\n21\n34\n",
  },
  {
    title: "文字列の反転（負の増分の range と s[i]）",
    python: [
      "s = \"hello\"",
      "r = \"\"",
      "for i in range(len(s) - 1, -1, -1):",
      "    r += s[i]",
      "print(r)",
    ],
    expected: "olleh\n",
  },
  {
    title: "スタック（append・pop と while stack:）",
    python: [
      "stack = []",
      "for i in range(5):",
      "    stack.append(i * i)",
      "while stack:",
      "    x = stack.pop()",
      "    print(x)",
    ],
    expected: "16\n9\n4\n1\n0\n",
  },
  {
    title: "二次元配列（[[0] * m for _ in range(n)]、len(m[0])）",
    python: [
      "rows = 3",
      "cols = 4",
      "m = [[0] * cols for _ in range(rows)]",
      "for i in range(rows):",
      "    for j in range(cols):",
      "        m[i][j] = i * cols + j",
      "total = 0",
      "for i in range(len(m)):",
      "    for j in range(len(m[0])):",
      "        total += m[i][j]",
      "print(total)",
      "print(m[2][3], len(m), len(m[0]))",
    ],
    expected: "66\n11 3 4\n",
  },
  {
    title: "while True と break",
    python: [
      "n = 1",
      "while True:",
      "    if n * n > 50:",
      "        break",
      "    n += 1",
      "print(n)",
    ],
    expected: "8\n",
  },
  {
    title: "global（大域変数）",
    python: [
      "count = 0",
      "",
      "def inc(k):",
      "    global count",
      "    count += k",
      "",
      "def show():",
      "    print(count)",
      "",
      "for i in range(4):",
      "    inc(i)",
      "show()",
    ],
    expected: "6\n",
  },
  {
    title: "タプルの入れ替え a, b = b, a + b",
    python: [
      "a, b = 0, 1",
      "for _ in range(10):",
      "    print(a)",
      "    a, b = b, a + b",
    ],
    expected: "0\n1\n1\n2\n3\n5\n8\n13\n21\n34\n",
  },
  {
    title: "キュー（pop(0)）",
    python: [
      "q = [10, 20, 30]",
      "q.append(40)",
      "while len(q) > 0:",
      "    v = q.pop(0)",
      "    print(v)",
    ],
    expected: "10\n20\n30\n40\n",
  },
  {
    title: "ユークリッドの互除法（%）",
    python: [
      "def gcd(a, b):",
      "    while b != 0:",
      "        a, b = b, a % b",
      "    return a",
      "",
      "print(gcd(48, 18))",
      "print(gcd(17, 5))",
    ],
    expected: "6\n1\n",
  },
  {
    title: "最大値の要素番号（添字を出力する）",
    python: [
      "a = [4, 8, 2, 9, 3]",
      "best = 0",
      "for i in range(1, len(a)):",
      "    if a[i] > a[best]:",
      "        best = i",
      "print(best, a[best])",
    ],
    expected: "3 9\n",
  },
  {
    title: "エラトステネスのふるい（変数の増分、論理型の配列）",
    python: [
      "n = 30",
      "is_p = [True] * (n + 1)",
      "is_p[0] = False",
      "is_p[1] = False",
      "for i in range(2, n + 1):",
      "    if is_p[i]:",
      "        for j in range(i * i, n + 1, i):",
      "            is_p[j] = False",
      "for i in range(n + 1):",
      "    if is_p[i]:",
      "        print(i)",
    ],
    expected: "2\n3\n5\n7\n11\n13\n17\n19\n23\n29\n",
  },
  {
    title: "文字列の for で数を数える",
    python: [
      "s = \"banana\"",
      "c = 0",
      "for ch in s:",
      "    if ch == \"a\":",
      "        c += 1",
      "print(c)",
    ],
    expected: "3\n",
  },
  {
    title: "線形探索（for の中の return）",
    python: [
      "def find(a, x):",
      "    for i in range(len(a)):",
      "        if a[i] == x:",
      "            return i",
      "    return -1",
      "",
      "nums = [7, 3, 9, 3]",
      "print(find(nums, 9))",
      "print(find(nums, 4))",
    ],
    expected: "2\n-1\n",
  },
  {
    title: "選択ソート（a[i], a[j] = a[j], a[i]）",
    python: [
      "a = [29, 10, 14, 37, 13]",
      "n = len(a)",
      "for i in range(n - 1):",
      "    min_i = i",
      "    for j in range(i + 1, n):",
      "        if a[j] < a[min_i]:",
      "            min_i = j",
      "    a[i], a[min_i] = a[min_i], a[i]",
      "for i in range(n):",
      "    print(a[i])",
    ],
    expected: "10\n13\n14\n29\n37\n",
  },
  {
    title: "文字列の連結と str()",
    python: [
      "def greet(name):",
      "    return \"Hello \" + name + \"!\"",
      "",
      "def repeat(word, n):",
      "    out = \"\"",
      "    for i in range(n):",
      "        out = out + word",
      "    return out",
      "",
      "print(greet(\"Taro\"))",
      "print(repeat(\"ab\", 3))",
      "print(\"len=\" + str(len(repeat(\"xyz\", 2))))",
    ],
    expected: "Hello Taro!\nababab\nlen=6\n",
  },
  {
    title: "if・elif・else で文字列を返す関数",
    python: [
      "def grade(score):",
      "    if score >= 80:",
      "        return \"A\"",
      "    elif score >= 60:",
      "        return \"B\"",
      "    elif score >= 40:",
      "        return \"C\"",
      "    else:",
      "        return \"D\"",
      "",
      "scores = [95, 72, 40, 10]",
      "for s in scores:",
      "    print(grade(s))",
    ],
    expected: "A\nB\nC\nD\n",
  },
  {
    title: "回文の判定（論理型を返す関数、print の複数の値）",
    python: [
      "def is_palindrome(s):",
      "    i = 0",
      "    j = len(s) - 1",
      "    while i < j:",
      "        if s[i] != s[j]:",
      "            return False",
      "        i += 1",
      "        j -= 1",
      "    return True",
      "",
      "words = [\"level\", \"hello\", \"abba\"]",
      "for w in words:",
      "    if is_palindrome(w):",
      "        print(w, \"yes\")",
      "    else:",
      "        print(w, \"no\")",
    ],
    expected: "level yes\nhello no\nabba yes\n",
  },
  {
    title: "累乗 ** を掛け算に直す",
    python: [
      "x = 3",
      "print(x ** 2)",
      "print(2 ** 10)",
      "print(-x ** 2)",
      "y = (x + 1) ** 3",
      "print(y)",
    ],
    expected: "9\n1024\n-9\n64\n",
  },
  {
    title: "負の増分の range で数を出力する",
    python: [
      "for i in range(10, 0, -3):",
      "    print(i)",
      "for k in range(5, -1, -2):",
      "    print(k * 10)",
    ],
    expected: "10\n7\n4\n1\n50\n30\n10\n",
  },
  {
    title: "各けたの和（//= と %）",
    python: [
      "n = 98765",
      "total = 0",
      "while n > 0:",
      "    total += n % 10",
      "    n //= 10",
      "print(total)",
    ],
    expected: "35\n",
  },
  {
    title: "負の添字 a[-1]、s[-1]",
    python: [
      "a = [1, 2, 3, 4]",
      "print(a[-1], a[0], a[-2])",
      "s = \"python\"",
      "print(s[-1] + s[0])",
    ],
    expected: "4 1 3\nnp\n",
  },
  {
    title: "二次元のリストを for で1行ずつ取り出す",
    python: [
      "m = [[1, 2, 3], [4, 5, 6]]",
      "for row in m:",
      "    t = 0",
      "    for v in row:",
      "        t += v",
      "    print(t)",
    ],
    expected: "6\n15\n",
  },
  {
    title: "続けた比較 0 <= x < 10 と not",
    python: [
      "def classify(x):",
      "    if 0 <= x < 10:",
      "        return 1",
      "    elif not x >= 0:",
      "        return -1",
      "    return 2",
      "",
      "print(classify(5), classify(-3), classify(42))",
    ],
    expected: "1 -1 2\n",
  },
  {
    title: "挿入ソート（while と and）",
    python: [
      "def insertion_sort(a):",
      "    for i in range(1, len(a)):",
      "        key = a[i]",
      "        j = i - 1",
      "        while j >= 0 and a[j] > key:",
      "            a[j + 1] = a[j]",
      "            j -= 1",
      "        a[j + 1] = key",
      "",
      "data = [8, 4, 6, 1, 3]",
      "insertion_sort(data)",
      "for x in data:",
      "    print(x)",
    ],
    expected: "1\n3\n4\n6\n8\n",
  },
  {
    title: "関数から使う大域のリスト（スタック）",
    python: [
      "stack = []",
      "",
      "def push(x):",
      "    stack.append(x)",
      "",
      "def pop():",
      "    return stack.pop()",
      "",
      "push(1)",
      "push(2)",
      "push(3)",
      "print(pop())",
      "print(pop())",
      "push(9)",
      "print(pop(), len(stack))",
    ],
    expected: "3\n2\n9 1\n",
  },
  {
    title: "while not done と if n:",
    python: [
      "done = False",
      "n = 0",
      "while not done:",
      "    n += 3",
      "    if n > 10:",
      "        done = True",
      "print(n)",
      "if n:",
      "    print(\"nonzero\")",
    ],
    expected: "12\nnonzero\n",
  },
  {
    title: "リストを渡す再帰",
    python: [
      "def total(a, i):",
      "    if i == len(a):",
      "        return 0",
      "    return a[i] + total(a, i + 1)",
      "",
      "print(total([5, 6, 7], 0))",
    ],
    expected: "18\n",
  },
  {
    title: "文字列の添字（範囲を変える for と、変えない for）",
    python: [
      "s = \"abcde\"",
      "out = \"\"",
      "for i in range(len(s)):",
      "    if i % 2 == 0:",
      "        out += s[i]",
      "print(out)",
      "t = \"\"",
      "for i in range(0, len(s), 2):",
      "    t = t + s[i]",
      "print(t)",
    ],
    expected: "ace\nace\n",
  },
  {
    title: "行列の積（二次元のリストを返す関数）",
    python: [
      "def matmul(a, b):",
      "    n = len(a)",
      "    m = len(b[0])",
      "    k = len(b)",
      "    c = [[0] * m for _ in range(n)]",
      "    for i in range(n):",
      "        for j in range(m):",
      "            s = 0",
      "            for t in range(k):",
      "                s += a[i][t] * b[t][j]",
      "            c[i][j] = s",
      "    return c",
      "",
      "p = [[1, 2], [3, 4]]",
      "q = [[5, 6], [7, 8]]",
      "r = matmul(p, q)",
      "for i in range(2):",
      "    print(r[i][0], r[i][1])",
    ],
    expected: "19 22\n43 50\n",
  },
  {
    title: "空のリストに、リストを append する",
    python: [
      "g = []",
      "for i in range(3):",
      "    g.append([])",
      "    for j in range(i + 1):",
      "        g[i].append(j)",
      "for row in g:",
      "    print(len(row))",
    ],
    expected: "1\n2\n3\n",
  },
  {
    title: "ハノイの塔（再帰と global）",
    python: [
      "moves = 0",
      "",
      "def hanoi(n, a, b, c):",
      "    global moves",
      "    if n == 0:",
      "        return",
      "    hanoi(n - 1, a, c, b)",
      "    moves += 1",
      "    print(a + \"->\" + c)",
      "    hanoi(n - 1, b, a, c)",
      "",
      "hanoi(3, \"A\", \"B\", \"C\")",
      "print(moves)",
    ],
    expected: "A->C\nA->B\nC->B\nA->C\nB->A\nB->C\nA->C\n7\n",
  },
  {
    title: "while で数える添字",
    python: [
      "a = [1, 3, 5, 7]",
      "i = 0",
      "while i < len(a):",
      "    a[i] = a[i] * 2",
      "    i += 1",
      "print(a[0], a[3])",
      "i = 0",
    ],
    expected: "2 14\n",
  },
];

describe("往復のテスト：訳した擬似言語を runPseudo で動かすと、Python と同じ出力になる", () => {
  for (const base of [1, 0] as const) {
    describe(`arrayBase ${base}`, () => {
      for (const program of ROUND_TRIPS) {
        it(program.title, () => {
          const result = translateOk(program.python, base);
          const run = runPseudo(result.pseudo, { arrayBase: base });
          if (!run.ok) throw new Error(`実行でエラー：${run.error.message}\n${result.pseudo}`);
          if (program.lines) {
            // 行ごとに比べる：Python の出力の最後の改行のあとの空文字は、行ではないので取り除く
            expect(run.output.join("\n").split("\n")).toEqual(program.expected.replace(/\n$/, "").split("\n"));
          } else {
            expect(words(run.output.join("\n"))).toEqual(words(program.expected));
          }
        });
      }
    });
  }
});

describe("訳せない書き方は、行番号つきのエラーにする", () => {
  /** [Python のプログラム, エラーの行, メッセージに含まれる語] */
  const cases: [string[], number, string][] = [
    [["class A:", "    pass"], 1, "class（クラス）は訳せません"],
    [["import math"], 1, "import"],
    [["for i in range(3):", "    if i == 1:", "        continue", "    print(i)"], 3, "continue は訳せません"],
    [["a = [x * 2 for x in range(3)]"], 1, "内包表記は訳せません"],
    [["f = lambda x: x + 1"], 1, "lambda"],
    [["try:", "    x = 1", "except:", "    x = 2"], 1, "例外の処理"],
    [["d = {}"], 1, "辞書・集合"],
    [["a = [1, 2, 3]", "b = a[1:2]"], 2, "スライス"],
    [["x = 2.5", 'print(f"{x:.2f}")'], 2, "f 文字列の書式の指定（:.2f など）は訳せません"],
    [["x = 1", 'print(f"{x!r}")'], 2, "変換の指定（!r・!s など）"],
    [["ok = True", "n = 1", 'print(f"ok={ok}")'], 3, "論理型（True・False）"],
    [["n = 1", 'print(f"{n > 0}")'], 2, "論理型（True・False）"],
    [["a = [1, 2]", 'print(f"{a}")'], 2, "リスト"],
    [["n = 1", 'print(f"{n=}")'], 2, '{n=} の形は訳せません'],
    [["n = 1", 'print(f"{}")'], 2, "式がありません"],
    [["n = 1", 'print(f"a}b")'], 2, "「}」が1つだけ"],
    [["n = 1", "print(f\"{d['k']}\")"], 2, "引用符"],
    [["n = 1", 'print(f"{n, n}")'], 2, "式を1つだけ"],
    // # から後ろがコメントとして消え、Python では動かないプログラムが訳せてしまわないこと
    [["n = 1", 'print(f"{n # c}")'], 2, "「#」は書けません"],
    [["n = 1", "", 'print(f"{m}")'], 3, "変数 m が見つかりません"],
    [["x = 1", "y = 2", "x = input()"], 3, "input()"],
    [["x = 1", 'x = "a"'], 2, "種類のちがう値"],
    [["a = [1]", "if 1 in a:", "    print(1)"], 2, "in（含まれているかを調べる演算子）"],
    [["a = [[0] * 3] * 2"], 1, "すべての行が同じリスト"],
    [["for i in range(3):", "    for i in range(2):", "        print(i)"], 2, "外側の for と同じ変数 i"],
    [["print(undefined_name)"], 1, "変数 undefined_name が見つかりません"],
    [['s = \'say "hi"\''], 1, "「\"」を含む文字列"],
    [["x = 1", 'mark = "-"', "print(x, x, sep=mark)"], 3, "sep= には、文字列"],
  ];
  for (const [lines, line, text] of cases) {
    it(`${lines.join(" / ")} → ${line}行目「${text}」`, () => {
      const error = translateError(lines);
      expect(error.line).toBe(line);
      expect(error.message.startsWith(`${line}行目：`)).toBe(true);
      expect(error.message).toContain(text);
    });
  }
});

describe("どんな文字列を渡しても、例外を投げない", () => {
  /** 例外を投げずに、ok: true か ok: false の結果を返すことを確かめる */
  function expectNoThrow(source: string): TranslateResult {
    let result: TranslateResult | undefined;
    expect(() => {
      result = translatePython(source);
    }).not.toThrow();
    expect(result).toBeDefined();
    return result as TranslateResult;
  }

  it("空の文字列は、ok: false で「プログラムがありません」", () => {
    const result = expectNoThrow("");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0].message).toContain("プログラムがありません");
  });

  it("でたらめな文字列", () => {
    for (const source of ["@@@ !!!", "))))((((", "def", "if", "x = = 1", "print(", '"', "\t\t\n  x", "あいうえお", "1 +", "for in:"]) {
      expect(expectNoThrow(source).ok).toBe(false);
    }
  });

  it("書きかけ・でたらめな f 文字列", () => {
    const sources = [
      'x = 1\nprint(f"{x")',
      'print(f"{")',
      'print(f"}")',
      'f"',
      'f"{',
      'f"{{"',
      'x = 1\ns = f"{x:{x}}"',
      'x = 1\ns = f"{(x}"',
      'x = 1\ns = f"{x)}"',
      'x = 1\ns = f"{x[}"',
      'x = 1\ns = f"{\\}"',
      'x = 1\ns = f"{ # }"',
      'x = 1\ns = f"{x\n}"',
      'x = 1\ns = f"""{x\n}"""',
      'x = 1\ns = f"{if}"',
      'x = 1\ns = f"{x if x else x}"',
      `x = 1\ns = f"{${"(".repeat(3000)}x${")".repeat(3000)}}"`,
    ];
    for (const source of sources) expect(expectNoThrow(source).ok).toBe(false);
  });

  it("とても深い入れ子（かっこ・字下げ・not・長い足し算）", () => {
    const parens = `x = ${"(".repeat(5000)}1${")".repeat(5000)}`;
    let indent = "";
    for (let i = 0; i < 300; i += 1) indent += `${" ".repeat(i)}if True:\n`;
    indent += `${" ".repeat(300)}x = 1\n`;
    const nots = `x = ${"not ".repeat(5000)}True`;
    const sum = `x = ${Array.from({ length: 20000 }, () => "1").join(" + ")}`;
    for (const source of [parens, indent, nots, sum]) expect(expectNoThrow(source).ok).toBe(false);
  });

  it("文字列でない値を渡しても、ok: false を返す", () => {
    const result = translatePython(null as unknown as string);
    expect(result.ok).toBe(false);
  });

  it("Python らしい語をでたらめに並べた文字列 500 個で、例外を投げず、訳せたものは擬似言語として実行できる", () => {
    const parts = ["x", "a", "i", "=", "+", "-", "*", "//", "%", "(", ")", "[", "]", ":", ",", "1", "0", '"s"', 'f"{x}"', 'f"i={i + 1}"', "if", "for", "in", "range", "while", "print", "def", "return", "\n", "\n    ", "len", "True", "not", "and", ".append", ".pop"];
    // 毎回同じ並びになるように、決まった式で乱数を作る（線形合同法という、簡単な乱数の作り方）
    let seed = 12345;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let n = 0; n < 500; n += 1) {
      let source = "";
      const length = 1 + Math.floor(random() * 25);
      for (let k = 0; k < length; k += 1) source += `${parts[Math.floor(random() * parts.length)]} `;
      const result = expectNoThrow(source);
      if (result.ok) {
        const run = runPseudo(result.pseudo, { maxSteps: 1000 });
        if (!run.ok) expect(run.error.kind).not.toBe("syntax");
      }
    }
  });
});
