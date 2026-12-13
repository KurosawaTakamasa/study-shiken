/*
  shared/py2pseudo/（Python → 擬似言語の翻訳）の単体テスト。
  入口の translatePython() に Python のプログラムを渡して、次のことを確かめます。

    1. 1つ1つの書き方の訳し方（期待する擬似言語の文字列と、そのまま比べる）
    2. 往復のテスト（いちばん大事）：Python のプログラムを訳し、訳した擬似言語を実行エンジン（runPseudo）で
       動かした出力が、そのプログラムを本物の Python（python3）で動かした出力と同じになること。
       arrayBase が 1 のときと 0 のときの両方で確かめます（訳すときと実行するときで、同じ arrayBase を使う）。
       期待する出力は、テストを書くときに python3 で実際に実行して求め、その結果の文字列をここに書いています。
    3. 訳せない書き方は、行番号つきのエラーになること
       （2026-12-13 に class・内包表記・in などを訳せるようにしたので、その3つを「訳せない」としていた行は、
         今も訳せない形のエラーに置き換えた。置き換えた行に理由を書いてある）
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

/*
  2026-12-13 に足した書き方（専門学校の Python の授業でよく書くもの）。
  内包表記・sum・max・min・in・条件式は、構文解析のあとの書き直し（desugar.ts）で for 文・if 文に開きます。
  class は「クラス: 名前」（このアプリの決まり。shared/pseudo/parser.ts の先頭）に訳します。
  期待する擬似言語は、訳した結果を目で読んで確かめ、往復のテスト（下の ROUND_TRIPS）で python3 と同じ出力になることも確かめたものです。
*/
describe("足した書き方の訳し方（内包表記・sum・in・条件式・enumerate・class など）", () => {
  it("リスト内包表記は、空の配列に for で1つずつ追加する形にする", () => {
    const result = translateOk([
      "a = [1, 2, 3]",
      "b = [x * 2 for x in a if x > 1]",
      "print(b)",
    ]);
    expect(result.pseudo).toBe(
      [
        "整数型の配列: a, b",
        "整数型: x, i",
        "",
        "a ← {1, 2, 3}",
        "b ← {}",
        "for (i を 1 から aの要素数 まで 1 ずつ増やす)",
        "  x ← a[i]",
        "  if (x > 1)",
        "    bの末尾に x × 2 を追加する",
        "  endif",
        "endfor",
        "b を出力する",
      ].join("\n"),
    );
    expect(result.notes.some((n) => n.includes("内包表記は，空の配列に for で1つずつ追加する形にしました"))).toBe(true);
  });

  it("sum(a) は、代入先の変数に for で足していく形にする（新しい変数を増やさない）", () => {
    const result = translateOk([
      "a = [1, 2, 3]",
      "total = sum(a)",
      "print(total)",
    ]);
    expect(result.pseudo).toBe(
      [
        "整数型の配列: a",
        "整数型: total, item, i",
        "",
        "a ← {1, 2, 3}",
        "total ← 0",
        "for (i を 1 から aの要素数 まで 1 ずつ増やす)",
        "  item ← a[i]",
        "  total ← total + item",
        "endfor",
        "total を出力する",
      ].join("\n"),
    );
    expect(result.notes).toContain("sum(a) は，for で1つずつ足していく形にしました");
  });

  it("max(a) は、最初の要素を仮の最大値にして for で比べる形にする", () => {
    const result = translateOk([
      "a = [4, 9, 2]",
      "print(max(a))",
    ]);
    expect(result.pseudo).toBe(
      [
        "整数型の配列: a",
        "整数型: largest, item, i",
        "",
        "a ← {4, 9, 2}",
        "largest ← a[1]",
        "for (i を 1 から aの要素数 まで 1 ずつ増やす)",
        "  item ← a[i]",
        "  if (item > largest)",
        "    largest ← item",
        "  endif",
        "endfor",
        "largest を出力する",
      ].join("\n"),
    );
    expect(result.notes.some((n) => n.includes("max(a) は，最初の要素を仮の最大値にして"))).toBe(true);
  });

  it("x in a は、for で1つずつ比べて論理型の変数に入れ、if の直前に置く", () => {
    const result = translateOk([
      "a = [3, 5]",
      "x = 5",
      "if x not in a:",
      "    print(\"ない\")",
    ]);
    expect(result.pseudo).toBe(
      [
        "整数型の配列: a",
        "整数型: x, item, i",
        "論理型: found",
        "",
        "a ← {3, 5}",
        "x ← 5",
        "found ← false",
        "for (i を 1 から aの要素数 まで 1 ずつ増やす)",
        "  item ← a[i]",
        "  if (item = x)",
        "    found ← true",
        "  endif",
        "endfor",
        "if (not found)",
        "  \"ない\" を出力する",
        "endif",
      ].join("\n"),
    );
    expect(result.notes).toContain("x in a（含まれているか）は，for で1つずつ比べて，結果を論理型の変数に入れる形にしました");
  });

  it("条件式（a if 条件 else b）は、if 〜 else 〜 endif にする", () => {
    const result = translateOk([
      "x = 5",
      "s = \"大\" if x > 3 else \"小\"",
      "print(s)",
    ]);
    expect(result.pseudo).toBe(
      [
        "整数型: x",
        "文字列型: s",
        "",
        "x ← 5",
        "if (x > 3)",
        "  s ← \"大\"",
        "else",
        "  s ← \"小\"",
        "endif",
        "s を出力する",
      ].join("\n"),
    );
    expect(result.notes).toContain("「a if 条件 else b」（条件式）は，if 〜 else 〜 endif の形にしました");
    // 開いてできた if・代入の行は、もとの条件式の行（2行目）に対応させる（else・endif は対応なし）
    expect(result.lineMap).toEqual([0, 0, 0, 1, 2, 2, 0, 2, 0, 3]);
  });

  it("for i, x in enumerate(a) は、要素番号で数える for と代入にする", () => {
    const result = translateOk([
      "a = [\"x\", \"y\"]",
      "for i, v in enumerate(a):",
      "    print(i, v)",
    ]);
    expect(result.pseudo).toBe(
      [
        "文字列型の配列: a",
        "整数型: i",
        "文字列型: v",
        "",
        "a ← {\"x\", \"y\"}",
        "for (i を 0 から aの要素数 − 1 まで 1 ずつ増やす)",
        "  v ← a[i + 1]",
        "  i と \" \" と v をこの順に続けて出力する",
        "endfor",
      ].join("\n"),
    );
    expect(result.notes.some((n) => n.includes("for i, x in enumerate(a) は，要素番号 i で数える for と"))).toBe(true);
  });

  it("a = b = 0 は1つずつの代入に、is None は「= 未定義」に、insert(0, x) は「先頭に追加する」にする", () => {
    const result = translateOk([
      "a = b = 0",
      "q = [1]",
      "q.insert(0, a)",
      "r = None",
      "if r is None:",
      "    print(b)",
      "if r is not None:",
      "    print(a)",
    ]);
    expect(result.pseudo).toBe(
      [
        "整数型: a, b, r",
        "整数型の配列: q",
        "",
        "a ← 0",
        "b ← 0",
        "q ← {1}",
        "qの先頭に a を追加する",
        "r ← 未定義",
        "if (r = 未定義)",
        "  b を出力する",
        "endif",
        "if (r ≠ 未定義)",
        "  a を出力する",
        "endif",
      ].join("\n"),
    );
    // どれも擬似言語にそのままの書き方があるので、補ったことの知らせ（notes）は足さない（型の知らせだけ）
    expect(result.notes.every((n) => n.includes("型"))).toBe(true);
  });

  it("class は「クラス: 名前」にして、メンバ変数を先頭に宣言し、self.x は x と書く", () => {
    const result = translateOk([
      "class Counter:",
      "    def __init__(self, start):",
      "        self.value = start",
      "    def add(self, n):",
      "        self.value += n",
      "    def get(self):",
      "        return self.value",
      "c = Counter(10)",
      "c.add(5)",
      "print(c.get(), c.value)",
    ]);
    expect(result.pseudo).toBe(
      [
        "クラス: Counter",
        "  整数型: value",
        "",
        "  ○Counter(整数型: start)",
        "    value ← start",
        "",
        "  ○add(整数型: n)",
        "    value ← value + n",
        "",
        "  ○整数型: get()",
        "    return value",
        "",
        "Counter: c",
        "",
        "c ← Counter(10)",
        "c.add(5)",
        "c.get() と \" \" と c.value をこの順に続けて出力する",
      ].join("\n"),
    );
    expect(result.notes.some((n) => n.startsWith("class は，「クラス: 名前」の形にしました"))).toBe(true);
    expect(result.notes).toContain("クラス Counter のメンバ変数の型は，値と使われ方から推測しました（value：整数型）");
  });

  it("メンバ変数と同じ名前の引数は、後ろに 0 を付けた名前に変える", () => {
    const result = translateOk([
      "class Person:",
      "    def __init__(self, name):",
      "        self.name = name",
      "        self.next = None",
      "p = Person(\"a\")",
      "q = Person(\"b\")",
      "p.next = q",
      "print(p.next.name)",
    ]);
    expect(result.pseudo).toBe(
      [
        "クラス: Person",
        "  文字列型: name",
        "  Person: next",
        "",
        "  ○Person(文字列型: name0)",
        "    name ← name0",
        "    next ← 未定義",
        "",
        "Person: p, q",
        "",
        "p ← Person(\"a\")",
        "q ← Person(\"b\")",
        "p.next ← q",
        "p.next.name を出力する",
      ].join("\n"),
    );
    expect(result.notes.some((n) => n.startsWith("メソッドの引数・変数 name は，メンバ変数 name と同じ名前なので，name0 に変えました"))).toBe(true);
  });

  it("継承は「クラス: 子（親 を継承）」に、super().__init__(…) は super(…) に、super().名前(…) は super.名前(…) にする", () => {
    const result = translateOk([
      "class Animal:",
      "    def __init__(self, name):",
      "        self.name = name",
      "    def show(self):",
      "        print(self.name)",
      "class Dog(Animal):",
      "    def __init__(self, name, age):",
      "        super().__init__(name)",
      "        self.age = age",
      "    def show(self):",
      "        super().show()",
      "        print(self.age)",
      "class Puppy(Dog):",
      "    pass",
      'd = Puppy("ポチ", 1)',
      "d.show()",
    ]);
    expect(result.pseudo).toBe(
      [
        "クラス: Animal",
        "  文字列型: name",
        "",
        "  ○Animal(文字列型: name0)",
        "    name ← name0",
        "",
        "  ○show()",
        "    name を出力する",
        "",
        // 親から引き継いだ name は、子クラスでは宣言しない（もう一度宣言すると、実行エンジンでエラーになる）
        "クラス: Dog（Animal を継承）",
        "  整数型: age",
        "",
        "  ○Dog(文字列型: name0, 整数型: age0)",
        "    super(name0)",
        "    age ← age0",
        "",
        "  ○show()",
        "    super.show()",
        "    age を出力する",
        "",
        // 中身が pass だけの子クラスは、「クラス:」の1行だけ（コンストラクタは、いちばん近い親の Dog のものが使われる）
        "クラス: Puppy（Dog を継承）",
        "",
        "Puppy: d",
        "",
        'd ← Puppy("ポチ", 1)',
        "d.show()",
      ].join("\n"),
    );
    expect(result.notes.some((n) => n.startsWith("継承（class 子(親):）は，「クラス: 子（親 を継承）」の形にしました"))).toBe(true);
  });

  it("種類のちがう子クラスのインスタンスを入れる変数・リストは、共通の親クラスの型にする", () => {
    const result = translateOk([
      "class A:",
      "    def f(self):",
      "        return 1",
      "class B(A):",
      "    def f(self):",
      "        return 2",
      "class C(A):",
      "    pass",
      "items = [B(), C()]",
      "x = B()",
      "x = C()",
      "print(items[0].f(), x.f())",
    ]);
    expect(result.pseudo).toContain("Aの配列: items");
    expect(result.pseudo).toContain("A: x");
  });

  it("arrayBase 0 でも、クラスの中のリストの添字はそのまま（1 を足さない）", () => {
    const lines = ["class Box:", "    def __init__(self):", "        self.items = [5, 6]", "    def first(self):", "        return self.items[0]", "b = Box()", "print(b.first())"];
    expect(translateOk(lines, 0).pseudo).toContain("return items[0]");
    expect(translateOk(lines, 1).pseudo).toContain("return items[1]");
  });

  it("書き直しで作る変数の名前は、もとのプログラムの名前（f 文字列の中も含む）と重ならない", () => {
    // total・item・found は、もとのプログラムで使われているので、total2・item2・found2 になる
    const result = translateOk(["a = [1, 2]", "item = 5", "found = 0", 'print(f"{sum(a)}")', "total = 1", "if item in a:", "    print(total, found)"]);
    expect(result.pseudo).toContain("total2 ← 0");
    expect(result.pseudo).toContain("item2 ← a[i]");
    expect(result.pseudo).toContain("found2 ← false");
  });

  it("if __name__ == \"__main__\": は、中身をそのまま外に出す", () => {
    const result = translateOk(["def main():", '    print("hi")', 'if __name__ == "__main__":', "    main()"]);
    expect(result.pseudo).toBe(["○main()", '  "hi" を出力する', "", "main()"].join("\n"));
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
  // ---- ここから下は、2026-12-13 に足した書き方（内包表記・sum・max・min・in・条件式・enumerate・class など）。
  // どれも、空白と行の区切りまで Python と同じになることを確かめる（lines: true）。
  // expected は、python の行をファイルに保存して python3（3.13）で実行した出力そのもの。
  {
    title: "内包表記：[i * 2 for i in range(5)] を、空の配列に for で追加する形にする",
    lines: true,
    python: [
      "a = [i * 2 for i in range(5)]",
      "print(a[0], a[4], len(a))",
    ],
    expected: "0 8 5\n",
  },
  {
    title: "内包表記：if の付いた [x for x in a if x > 2]",
    lines: true,
    python: [
      "a = [3, 8, 1, 9]",
      "b = [x for x in a if x > 2]",
      "print(len(b), b[0], b[2])",
    ],
    expected: "3 3 9\n",
  },
  {
    title: "内包表記：代入先が中にも出てくる a = [x * x for x in a] は、別の配列に作ってから代入する",
    lines: true,
    python: [
      "a = [1, 2, 3]",
      "a = [x * x for x in a]",
      "print(a[0], a[1], a[2])",
    ],
    expected: "1 4 9\n",
  },
  {
    title: "内包表記：[0 for _ in range(n)]",
    lines: true,
    python: [
      "n = 4",
      "z = [0 for _ in range(n)]",
      "z[2] = 7",
      "print(z[0], z[2], len(z))",
    ],
    expected: "0 7 4\n",
  },
  {
    title: "内包表記：return [x * 2 for x in a]",
    lines: true,
    python: [
      "def doubled(a):",
      "    return [x * 2 for x in a]",
      "b = doubled([1, 2, 3])",
      "print(b[2])",
    ],
    expected: "6\n",
  },
  {
    title: "内包表記：for の中で作る row = [i * j for j in range(3)]",
    lines: true,
    python: [
      "m = [[0] * 3 for _ in range(2)]",
      "for i in range(2):",
      "    row = [i * j for j in range(3)]",
      "    for j in range(3):",
      "        m[i][j] = row[j]",
      "print(m[1][2])",
    ],
    expected: "2\n",
  },
  {
    title: "sum(a)：for で1つずつ足す（代入の右・式の途中）",
    lines: true,
    python: [
      "a = [1, 2, 3, 4]",
      "total = sum(a)",
      "print(total)",
      "print(sum(a) / len(a))",
    ],
    expected: "10\n2.5\n",
  },
  {
    title: "sum(a)：実数のリスト",
    lines: true,
    python: [
      "a = [1.5, 2.5]",
      "s = sum(a)",
      "if s > 3.9:",
      "    print(\"4 くらい\")",
    ],
    expected: "4 くらい\n",
  },
  {
    title: "max(a)・min(a)：最初の要素を仮の値にして、for で比べる",
    lines: true,
    python: [
      "a = [5, 2, 9, 4]",
      "m = max(a)",
      "print(m, min(a))",
      "print(max(a) - min(a))",
    ],
    expected: "9 2\n7\n",
  },
  {
    title: "sum・max・min・in を、if の条件や式の途中で使う",
    lines: true,
    python: [
      "a = [1, 2, 3]",
      "b = [4, 5]",
      "if sum(a) > 5:",
      "    print(\"big\")",
      "print(sum(a) + sum(b), max(a) + min(b))",
      "x = 2",
      "if x in a and x not in b:",
      "    print(\"ok\")",
    ],
    expected: "big\n15 7\nok\n",
  },
  {
    title: "in・not in：for で1つずつ比べて、論理型の変数に入れる",
    lines: true,
    python: [
      "a = [3, 5, 7]",
      "x = 5",
      "if x in a:",
      "    print(\"ある\")",
      "if 4 not in a:",
      "    print(\"ない\")",
      "found = 7 in a",
      "if found:",
      "    print(\"7 がある\")",
    ],
    expected: "ある\nない\n7 がある\n",
  },
  {
    title: "in の右や for の in に、リスト・文字列を直接書く（先に変数に入れる）",
    lines: true,
    python: [
      "c = \"b\"",
      "if c in [\"a\", \"b\"]:",
      "    print(\"yes\")",
      "for v in [10, 20]:",
      "    print(v)",
      "for ch in \"ab\":",
      "    print(ch)",
    ],
    expected: "yes\n10\n20\na\nb\n",
  },
  {
    title: "in：関数の中（return x in a、for の中の if v in b）",
    lines: true,
    python: [
      "def has(a, x):",
      "    return x in a",
      "def count_in(a, b):",
      "    n = 0",
      "    for v in a:",
      "        if v in b:",
      "            n += 1",
      "    return n",
      "print(count_in([1, 2, 3], [2, 3, 4]))",
      "if has([1, 2], 2):",
      "    print(\"y\")",
    ],
    expected: "2\ny\n",
  },
  {
    title: "条件式：s = a if 条件 else b、return a if 条件 else b",
    lines: true,
    python: [
      "x = 5",
      "s = \"大\" if x > 3 else \"小\"",
      "print(s)",
      "def sign(n):",
      "    return 1 if n >= 0 else -1",
      "print(sign(-4), sign(4))",
    ],
    expected: "大\n-1 1\n",
  },
  {
    title: "条件式：2つ続けた形、+= の右、print の引数",
    lines: true,
    python: [
      "x = 7",
      "kind = \"a\" if x < 5 else \"b\" if x < 10 else \"c\"",
      "print(kind)",
      "y = 0",
      "y += 1 if x > 5 else 2",
      "print(y)",
      "n = 7",
      "print(\"偶数\" if n % 2 == 0 else \"奇数\")",
      "print(\"n は\", \"大きい\" if n > 5 else \"小さい\")",
    ],
    expected: "b\n1\n奇数\nn は 大きい\n",
  },
  {
    title: "enumerate：for i, x in enumerate(a)、数え始めを 1 にした形",
    lines: true,
    python: [
      "names = [\"a\", \"b\", \"c\"]",
      "for i, name in enumerate(names):",
      "    print(i, name)",
      "for i, name in enumerate(names, 1):",
      "    print(i, name)",
      "for k, name in enumerate(names, start=1):",
      "    print(f\"{k}番: {name}\")",
    ],
    expected: "0 a\n1 b\n2 c\n1 a\n2 b\n3 c\n1番: a\n2番: b\n3番: c\n",
  },
  {
    title: "enumerate：番号を添字に使う（b[i] = v * 2）",
    lines: true,
    python: [
      "a = [4, 5, 6]",
      "b = [0, 0, 0]",
      "for i, v in enumerate(a):",
      "    b[i] = v * 2",
      "print(b[0], b[2])",
    ],
    expected: "8 12\n",
  },
  {
    title: "続けた代入：a = b = 0",
    lines: true,
    python: [
      "a = b = 0",
      "a += 1",
      "print(a, b)",
    ],
    expected: "1 0\n",
  },
  {
    title: "続けた代入：負の数・文字列・None",
    lines: true,
    python: [
      "a = b = c = -1",
      "s = t = \"x\"",
      "f = g = None",
      "f = 3",
      "print(a + b + c, s + t, f)",
    ],
    expected: "-3 xx 3\n",
  },
  {
    title: "is None・is not None",
    lines: true,
    python: [
      "x = None",
      "if x is None:",
      "    x = 3",
      "if x is not None:",
      "    print(x)",
    ],
    expected: "3\n",
  },
  {
    title: "insert(0, x)：先頭に追加する",
    lines: true,
    python: [
      "q = [1, 2]",
      "q.insert(0, 9)",
      "print(q[0], q[1], q[2])",
    ],
    expected: "9 1 2\n",
  },
  {
    title: "if __name__ == \"__main__\": の中身を、そのまま実行する",
    lines: true,
    python: [
      "def main():",
      "    print(\"hi\")",
      "if __name__ == \"__main__\":",
      "    main()",
    ],
    expected: "hi\n",
  },
  {
    title: "while True と break",
    lines: true,
    python: [
      "n = 0",
      "while True:",
      "    n += 1",
      "    if n >= 3:",
      "        break",
      "print(n)",
    ],
    expected: "3\n",
  },
  {
    title: "クラス：メンバ変数・コンストラクタ・メソッド（Counter）",
    lines: true,
    python: [
      "class Counter:",
      "    def __init__(self, start):",
      "        self.value = start",
      "    def add(self, n):",
      "        self.value += n",
      "    def get(self):",
      "        return self.value",
      "c = Counter(10)",
      "c.add(5)",
      "print(c.get())",
      "print(c.value)",
    ],
    expected: "15\n15\n",
  },
  {
    title: "クラス：引数とメンバ変数が同じ名前（self.name = name）、インスタンスのリスト",
    lines: true,
    python: [
      "class Person:",
      "    def __init__(self, name, age):",
      "        self.name = name",
      "        self.age = age",
      "    def greet(self):",
      "        print(f\"{self.name}です。{self.age}歳です。\")",
      "    def birthday(self):",
      "        self.age += 1",
      "p = Person(\"太郎\", 20)",
      "p.greet()",
      "p.birthday()",
      "print(p.name, p.age)",
      "people = [Person(\"A\", 1), Person(\"B\", 2)]",
      "for q in people:",
      "    q.greet()",
      "people.append(p)",
      "print(len(people), people[2].name)",
    ],
    expected: "太郎です。20歳です。\n太郎 21\nAです。1歳です。\nBです。2歳です。\n3 太郎\n",
  },
  {
    title: "クラス：リストをメンバ変数に持つスタック（push・pop という名前のメソッド）",
    lines: true,
    python: [
      "class Stack:",
      "    def __init__(self):",
      "        self.items = []",
      "    def push(self, x):",
      "        self.items.append(x)",
      "    def pop(self):",
      "        return self.items.pop()",
      "    def is_empty(self):",
      "        return len(self.items) == 0",
      "    def size(self):",
      "        return len(self.items)",
      "s = Stack()",
      "s.push(1)",
      "s.push(2)",
      "s.push(3)",
      "print(s.pop())",
      "print(s.size())",
      "while not s.is_empty():",
      "    print(s.pop())",
    ],
    expected: "3\n2\n2\n1\n",
  },
  {
    title: "クラス：連結リスト（self.next = None、while cur is not None、while cur:）",
    lines: true,
    python: [
      "class Node:",
      "    def __init__(self, value):",
      "        self.value = value",
      "        self.next = None",
      "class LinkedList:",
      "    def __init__(self):",
      "        self.head = None",
      "    def add(self, value):",
      "        node = Node(value)",
      "        node.next = self.head",
      "        self.head = node",
      "    def show(self):",
      "        cur = self.head",
      "        while cur is not None:",
      "            print(cur.value)",
      "            cur = cur.next",
      "    def count(self):",
      "        n = 0",
      "        cur = self.head",
      "        while cur:",
      "            n += 1",
      "            cur = cur.next",
      "        return n",
      "lst = LinkedList()",
      "lst.add(1)",
      "lst.add(2)",
      "lst.add(3)",
      "lst.show()",
      "print(lst.count())",
    ],
    expected: "3\n2\n1\n3\n",
  },
  {
    title: "クラス：インスタンスを関数に渡す・メソッドがインスタンスを返す・外からメンバ変数を書き換える",
    lines: true,
    python: [
      "class Point:",
      "    def __init__(self, x, y):",
      "        self.x = x",
      "        self.y = y",
      "    def moved(self, dx):",
      "        return Point(self.x + dx, self.y)",
      "    def dist2(self):",
      "        return self.x ** 2 + self.y ** 2",
      "def show(p):",
      "    print(p.x, p.y)",
      "a = Point(1, 2)",
      "b = a.moved(3)",
      "show(a)",
      "show(b)",
      "print(b.dist2())",
      "b.x = 10",
      "show(b)",
    ],
    expected: "1 2\n4 2\n20\n10 2\n",
  },
  {
    title: "クラス：メソッドの中から自分のメソッドを呼ぶ（self.total()）、メンバ変数のリストを for で回す",
    lines: true,
    python: [
      "class Score:",
      "    def __init__(self):",
      "        self.points = []",
      "        self.count = 0",
      "    def add(self, p):",
      "        self.points.append(p)",
      "        self.count += 1",
      "    def total(self):",
      "        t = 0",
      "        for p in self.points:",
      "            t += p",
      "        return t",
      "    def average(self):",
      "        return self.total() / self.count",
      "    def best(self):",
      "        return max(self.points)",
      "    def first(self):",
      "        return self.points[0]",
      "s = Score()",
      "s.add(70)",
      "s.add(90)",
      "print(s.total(), s.best(), s.first())",
      "if s.average() > 75:",
      "    print(\"平均は 75 より高い\")",
    ],
    expected: "160 90 70\n平均は 75 より高い\n",
  },
  {
    title: "クラス：メンバ変数どうしの入れ替え（self.a, self.b = self.b, self.a）",
    lines: true,
    python: [
      "class Pair:",
      "    def __init__(self, a, b):",
      "        self.a = a",
      "        self.b = b",
      "    def swap(self):",
      "        self.a, self.b = self.b, self.a",
      "p = Pair(1, 2)",
      "p.swap()",
      "print(p.a, p.b)",
      "q = Pair(5, 6)",
      "p.a, q.a = q.a, p.a",
      "print(p.a, q.a)",
    ],
    expected: "2 1\n5 2\n",
  },
  {
    title: "クラス：内包表記でインスタンスのリストを作る・メンバ変数を集める",
    lines: true,
    python: [
      "class Point:",
      "    def __init__(self, x, y):",
      "        self.x = x",
      "        self.y = y",
      "ps = [Point(i, i * 2) for i in range(3)]",
      "print(ps[2].x, ps[2].y)",
      "xs = [p.x for p in ps]",
      "print(xs[1], len(xs))",
      "total = 0",
      "for p in ps:",
      "    total += p.y",
      "print(total)",
    ],
    expected: "2 4\n1 3\n6\n",
  },
  {
    title: "クラス：メソッドの中の変数が、メンバ変数と同じ名前（total）",
    lines: true,
    python: [
      "class Acc:",
      "    def __init__(self):",
      "        self.total = 0",
      "    def add_all(self, a):",
      "        total = 0",
      "        for v in a:",
      "            total += v",
      "        self.total = self.total + total",
      "acc = Acc()",
      "acc.add_all([1, 2, 3])",
      "acc.add_all([10])",
      "print(acc.total)",
    ],
    expected: "16\n",
  },
  {
    title: "クラス：メンバ変数のリストの要素を読み書きする（self.cells[i] += 1、self.cells[-1]）",
    lines: true,
    python: [
      "class Grid:",
      "    def __init__(self, n):",
      "        self.cells = [0] * n",
      "        self.n = n",
      "    def set(self, i, v):",
      "        self.cells[i] = v",
      "    def bump(self, i):",
      "        self.cells[i] += 1",
      "    def show(self):",
      "        for i in range(self.n):",
      "            print(self.cells[i])",
      "    def last(self):",
      "        return self.cells[-1]",
      "g = Grid(3)",
      "g.set(1, 5)",
      "g.bump(1)",
      "g.bump(2)",
      "g.show()",
      "print(g.last())",
    ],
    expected: "0\n6\n1\n1\n",
  },
  {
    title: "クラス：キュー（append・pop(0)・insert(0, x)）",
    lines: true,
    python: [
      "class Queue:",
      "    def __init__(self):",
      "        self.data = []",
      "    def enqueue(self, x):",
      "        self.data.append(x)",
      "    def dequeue(self):",
      "        return self.data.pop(0)",
      "    def push_front(self, x):",
      "        self.data.insert(0, x)",
      "    def empty(self):",
      "        return len(self.data) == 0",
      "q = Queue()",
      "q.enqueue(\"a\")",
      "q.enqueue(\"b\")",
      "q.push_front(\"z\")",
      "while not q.empty():",
      "    print(q.dequeue())",
    ],
    expected: "z\na\nb\n",
  },
  {
    title: "クラス：インスタンスか None を返す関数（見つからなければ None）",
    lines: true,
    python: [
      "class Item:",
      "    def __init__(self, name, price):",
      "        self.name = name",
      "        self.price = price",
      "def find(items, name):",
      "    for it in items:",
      "        if it.name == name:",
      "            return it",
      "    return None",
      "items = [Item(\"pen\", 100), Item(\"ink\", 300)]",
      "r = find(items, \"ink\")",
      "if r is not None:",
      "    print(r.price)",
      "r2 = find(items, \"no\")",
      "if r2 is None:",
      "    print(\"none\")",
      "if not r2:",
      "    print(\"none2\")",
    ],
    expected: "300\nnone\nnone2\n",
  },
  {
    title: "クラス：__init__ のないクラス",
    lines: true,
    python: [
      "class Greeter:",
      "    def hello(self):",
      "        print(\"hello\")",
      "    def twice(self):",
      "        self.hello()",
      "        self.hello()",
      "g = Greeter()",
      "g.twice()",
    ],
    expected: "hello\nhello\n",
  },
  {
    title: "クラス：説明の文字列と、中身が pass だけの __init__",
    lines: true,
    python: [
      "class A:",
      "    \"\"\"説明\"\"\"",
      "    def __init__(self):",
      "        pass",
      "    def f(self):",
      "        return 3",
      "a = A()",
      "print(a.f())",
    ],
    expected: "3\n",
  },
  // ---- 継承（class 子(親):）。書き方は、実行エンジンの「クラス: 子（親 を継承）」・super(…)・super.名前(…)
  {
    title: "継承：super().__init__・メソッドの上書き・super().メソッド・多態（親の show から子の voice が呼ばれる）",
    lines: true,
    python: [
      "class Animal:",
      "    def __init__(self, name):",
      "        self.name = name",
      "    def voice(self):",
      "        return \"…\"",
      "    def show(self):",
      "        print(self.name + \"：\" + self.voice())",
      "class Dog(Animal):",
      "    def __init__(self, name, tricks):",
      "        super().__init__(name)",
      "        self.tricks = tricks",
      "    def voice(self):",
      "        return \"ワン\"",
      "    def show(self):",
      "        super().show()",
      "        print(self.tricks)",
      "class Cat(Animal):",
      "    def voice(self):",
      "        return \"ニャー\"",
      "a = Animal(\"どうぶつ\")",
      "d = Dog(\"ポチ\", 3)",
      "c = Cat(\"タマ\")",
      "a.show()",
      "d.show()",
      "c.show()",
      "print(d.name, d.tricks)",
    ],
    expected: "どうぶつ：…\nポチ：ワン\n3\nタマ：ニャー\nポチ 3\n",
  },
  {
    title: "継承：親クラスの型のリストに子クラスのインスタンスを入れて、for で回す（多態）",
    lines: true,
    python: [
      "class Shape:",
      "    def __init__(self, name):",
      "        self.name = name",
      "    def area(self):",
      "        return 0",
      "    def describe(self):",
      "        print(f\"{self.name} の面積は {self.area()}\")",
      "class Rect(Shape):",
      "    def __init__(self, w, h):",
      "        super().__init__(\"長方形\")",
      "        self.w = w",
      "        self.h = h",
      "    def area(self):",
      "        return self.w * self.h",
      "class Square(Rect):",
      "    def __init__(self, side):",
      "        super().__init__(side, side)",
      "        self.name = \"正方形\"",
      "shapes = [Rect(2, 3), Square(4), Shape(\"点\")]",
      "total = 0",
      "for s in shapes:",
      "    s.describe()",
      "    total += s.area()",
      "print(total)",
      "def biggest(items):",
      "    best = items[0]",
      "    for it in items:",
      "        if it.area() > best.area():",
      "            best = it",
      "    return best",
      "print(biggest(shapes).name)",
    ],
    expected: "長方形 の面積は 6\n正方形 の面積は 16\n点 の面積は 0\n22\n正方形\n",
  },
  {
    title: "継承：中身が pass だけの子クラス・pass だけのメソッドを子クラスで上書きする・引数つきのメソッドの上書き",
    lines: true,
    python: [
      "class Base:",
      "    def __init__(self):",
      "        self.log = []",
      "    def run(self, n):",
      "        pass",
      "    def record(self, v):",
      "        self.log.append(v)",
      "class Twice(Base):",
      "    def run(self, n):",
      "        self.record(n * 2)",
      "class Same(Twice):",
      "    pass",
      "class Plus(Base):",
      "    def __init__(self, add):",
      "        super().__init__()",
      "        self.add = add",
      "    def run(self, n):",
      "        self.record(n + self.add)",
      "        super().run(n)",
      "workers = [Twice(), Plus(10), Same(), Base()]",
      "for i, w in enumerate(workers):",
      "    w.run(i + 1)",
      "    print(i, len(w.log))",
      "print(workers[0].log[0], workers[1].log[0], workers[2].log[0])",
    ],
    expected: "0 1\n1 1\n2 1\n3 0\n2 12 6\n",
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
    // 2026-12-13：class を訳せるようにしたので、「class は訳せません」から、訳せない形ごとのエラーに変えた。
    // メソッドのないクラスは、擬似言語の「クラス:」に書く中身がないので訳せない
    [["class A:", "    pass"], 1, "メソッド（def）のないクラスは訳せません"],
    [["import math"], 1, "import"],
    [["for i in range(3):", "    if i == 1:", "        continue", "    print(i)"], 3, "continue は訳せません"],
    // 2026-12-13：a = [x * 2 for x in range(3)] は訳せるようになった（空の配列に for で追加する形）。
    // 代入の右・return 以外の場所に書いた内包表記は、今も訳せない
    [["a = [1]", "print([x * 2 for x in a])"], 2, "内包表記は、x = [式 for 変数 in …]"],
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
    // 2026-12-13：if 1 in a: は訳せるようになった（for で1つずつ比べる形）。
    // while の条件は繰り返すたびに計算し直すので、直前に for を置く形にできず、今も訳せない
    [["a = [1]", "while 1 in a:", "    a.pop()"], 2, "in（含まれているかを調べる演算子）は、while・elif の条件"],
    [["a = [[0] * 3] * 2"], 1, "すべての行が同じリスト"],
    [["for i in range(3):", "    for i in range(2):", "        print(i)"], 2, "外側の for と同じ変数 i"],
    [["print(undefined_name)"], 1, "変数 undefined_name が見つかりません"],
    [['s = \'say "hi"\''], 1, "「\"」を含む文字列"],
    [["x = 1", 'mark = "-"', "print(x, x, sep=mark)"], 3, "sep= には、文字列"],
    // ---- 2026-12-13 に足した書き方の、訳せない形
    // クラス
    // 継承（class B(A):）は訳せる。訳せないのは、親クラスを2つ以上並べる形・親が上にない形・super の使い方のちがい
    [["class A:", "    def f(self):", "        return 1", "class B:", "    def g(self):", "        return 1", "class C(A, B):", "    pass"], 7, "多重継承"],
    [["class B(A):", "    def g(self):", "        return 1"], 1, "親クラス A が見つかりません"],
    [["class A:", "    def f(self):", "        super().f()"], 3, "super() は、親クラスのあるクラス"],
    [["class A:", "    def __init__(self, x):", "        self.x = x", "class B(A):", "    def reset(self):", "        super().__init__(0)"], 6, "super().__init__(…) は、__init__ の中でだけ訳せます"],
    [["class A:", "    def __init__(self, x):", "        self.x = x", "class B(A):", "    def __init__(self):", "        A.__init__(self, 1)"], 6, "クラスの名前からメソッドを呼ぶ形は訳せません"],
    [["class A:", "    def f(self):", "        return 1", "class B(A):", "    def f(self):", "        return super(B, self).f()"], 6, "かっこの中に何か書く形は訳せません"],
    [["class A:", "    def f(self):", "        return 1", "class B:", "    def f(self):", "        return 2", "x = A()", "x = B()"], 8, "種類のちがう値（クラス A のインスタンスとクラス B のインスタンス）"],
    [["class A:", "    def __init__(self, x):", "        self.x = x", "class B(A):", "    def __init__(self):", "        super().__init__()"], 6, "引数（self を除く）は 1 個ですが、0 個"],
    [["class A:", "    count = 0", "    def f(self):", "        return 1"], 2, "クラス変数は訳せません"],
    [["class A:", "    def f():", "        return 1"], 2, "最初の引数は self"],
    [["class A:", "    def __str__(self):", '        return "a"'], 2, "特別なメソッド __str__ は訳せません"],
    [["class A:", "    @staticmethod", "    def f():", "        return 1"], 2, "デコレータ"],
    [["class A:", "    def f(self):", "        return 1", "a = A()", "print(a)"], 5, "インスタンスを、そのまま print する形は訳せません"],
    [["class A:", "    def f(self):", "        return self.x", "a = A()", "print(a.f())"], 3, "クラス A に、メンバ変数 x がありません"],
    [["class A:", "    def __init__(self, x):", "        self.x = x", "a = A()"], 4, "__init__ の引数（self を除く）は 1 個ですが、0 個"],
    [["class A:", "    def f(self, x):", "        return x", "a = A()", "print(a.f())"], 5, "メソッド f の引数（self を除く）は 1 個ですが、0 個"],
    [["class A:", "    def f(self):", "        return self", "a = A()", "b = a.f()"], 3, "self を、そのまま値として使う形は訳せません"],
    [["class A:", "    def __init__(self):", "        self.v = 1", "    def f(self):", '        self.v = "a"'], 5, "クラス A のメンバ変数 v に、種類のちがう値"],
    [["class A:", "    def __init__(self):", "        return 1"], 2, "__init__ は、値を返せません"],
    [["limit = 3", "class A:", "    def __init__(self):", "        self.limit = 1", "    def f(self):", "        return limit", "a = A()", "print(a.f())"], 6, "メンバ変数と同じ名前の外側の変数 limit"],
    [["class A:", "    def f(self):", "        return 1", "a = [1]", "print(a.f())"], 5, "メソッド f() は、そのメソッドを定義したクラスのインスタンスにだけ使えます"],
    [["x = 1", "print(x.real)"], 2, "「.real」は、クラスのインスタンスのメンバ変数にだけ使えます"],
    [["print(self.x)"], 1, "self は、クラスのメソッドの中でだけ使えます"],
    [["a = [1]", "a.sort()"], 2, "メソッド sort() は訳せません"],
    // 内包表記・sum・in・条件式
    [["a = [1]", "print(sum(x for x in a))"], 2, "ジェネレータ式"],
    [["a = [[1]]", "b = [x for row in a for x in row]"], 2, "for や if を2つ以上重ねた内包表記"],
    [["a = [1]", "x = 2", "if x == 1:", "    print(1)", "elif x in a:", "    print(2)"], 5, "in（含まれているかを調べる演算子）は、while・elif の条件"],
    [['s = "hello"', 'if "ll" in s:', "    print(1)"], 2, "文字列の中に文字列があるかを調べる in は訳せません"],
    [["a = [1]", "print(sum(a, 10))"], 2, "sum() は、sum(リスト) の形だけ訳せます"],
    [["a = [1]", "n = 0", "while n < sum(a):", "    n += 1"], 3, "sum(リスト) は、while・elif の条件"],
    [["x = 1", 'y = 1 + (2 if x else 3)'], 2, "条件式）は、代入の右・return の値・print の引数にそのまま書いた形でだけ訳せます"],
    [["x = 1", 'y = 2 if x'], 2, "else が必要です"],
    // enumerate・is・続けた代入・insert・__name__
    [["a = [1]", "b = [2]", "for x, y in zip(a, b):", "    print(x)"], 3, "for i, x in enumerate(リスト) だけ訳せます"],
    [["for i, x in enumerate([1, 2]):", "    print(i)"], 1, "enumerate( ) の中には、リストか文字列の変数"],
    [["a = [1]", "n = 1", "for i, x in enumerate(a, n):", "    print(i)"], 3, "enumerate の数え始め"],
    [["a = [1]", "e = enumerate(a)"], 2, "enumerate() は、for i, x in enumerate(リスト): の形でだけ訳せます"],
    [["a = 1", "b = 1", "if a is b:", "    print(1)"], 3, "is は、x is None・x is not None の形だけ訳せます"],
    [["a = b = []"], 1, "「=」を続ける代入は、右が数・文字列・True・False・None のときだけ訳せます"],
    [["a = [1]", "a.insert(1, 5)"], 2, "insert は、insert(0, x)（先頭に追加する）の形だけ訳せます"],
    [["print(__name__)"], 1, "__name__ は、if __name__"],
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

  it("書きかけ・でたらめな class・内包表記・条件式・in", () => {
    const sources = [
      "class",
      "class A",
      "class A:",
      "class A:\n    def",
      "class A:\n    def f(self",
      "class A:\n    def __init__(self):\n        self.",
      "class A:\n    def f(self):\n        self.x.y.z = 1",
      "class A:\n    def f(self):\n        return 1\nclass A:\n    def f(self):\n        return 1",
      "class A:\n    def f(self):\n        return A\na = A()\nb = a.f()",
      "class A:\n    def f(self):\n        self = 1",
      "class A(",
      "class A(B",
      "class A(A):\n    pass",
      "class B(A):\n    pass\nclass A(B):\n    pass",
      "class A:\n    def f(self):\n        return 1\nclass B(A):\n    def f(self):\n        return super",
      "class A:\n    def f(self):\n        return 1\nclass B(A):\n    def f(self):\n        return super()",
      "class A:\n    def f(self):\n        return 1\nclass B(A):\n    def f(self):\n        return super().",
      "class A:\n    def f(self):\n        return 1\nclass B(A):\n    def f(self):\n        return super().f",
      "class A:\n    def f(self):\n        return 1\nclass B(A):\n    def f(self):\n        return super().f().f()",
      "x = super().f()",
      "self.x = 1",
      "a = [x for]",
      "a = [x for x]",
      "a = [x for x in]",
      "a = [x for x in a",
      "a = [1]\nb = [x for x in a if]",
      "x = 1 if",
      "x = 1 if 2 else",
      "x = in",
      "a = [1]\nif 1 not a:\n    x = 1",
      "x = 1\nif x is:\n    x = 2",
      "a = b = ",
      "for i, in a:\n    x = 1",
      "a = [1]\nfor i, x in enumerate(a:\n    x = 1",
      // 内包表記を何重にも入れ子にしても、深さの上限のエラーで止まる
      `a = ${"[x for x in ".repeat(3000)}b${"]".repeat(3000)}`,
      `x = ${"1 if 1 else ".repeat(5000)}1`,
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
