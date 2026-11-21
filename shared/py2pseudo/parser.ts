/*
  ================================================================
  Python → 擬似言語の翻訳：構文解析（parser）
  ================================================================
  字句解析（lexer.ts）で分けたトークンの並びを読んで、Python のプログラムの構造（AST。ast.ts）を組み立てます。
  訳せない書き方（class・import・try・内包表記・スライスなど）は、ここで見つけて、行番号つきのエラーにします。

  ■ 方法：再帰下降構文解析
    文法の規則1つにつき関数を1つ作り、関数が関数を呼ぶ形で読み進める方法です
    （擬似言語の実行エンジン shared/pseudo/parser.ts と同じ方法です）。
    たとえば if 文を読む関数は、条件を読む関数（式）と、中身を読む関数（文の並び）を呼びます。

  ■ Python の演算子の優先順位（上ほど後に計算する。下ほど強く結び付く）
      1. or
      2. and
      3. not
      4. 比較（==  !=  <  <=  >  >=）
      5. +  -
      6. *  /  //  %
      7. 単項の -  +
      8. **（右から結び付く。-x ** 2 は -(x ** 2)）
      9. 呼出し f(x)、添字 a[i]、メソッド a.append(x)
    擬似言語とは、not の位置がちがいます（Python の not は比較より弱く、擬似言語の not は比較より強い）。
    その差は、書き出し（emitter.ts）でかっこを付けて埋めます。

  ■ 入れ子の深さの上限
    とても深い入れ子（かっこが何百重にもなっているなど）を読むと、関数の呼出しが深くなりすぎて、
    JavaScript 自体が止まってしまいます（スタックあふれ）。そうなる前に、MAX_DEPTH で止めて、エラーにします。
*/

import type { PyBinOp, PyCmpOp, PyExpr, PyIfBranch, PyStmt } from "./ast";
import { fail, TranslateFailure } from "./errors";
import { type PyToken, tokenizePython } from "./lexer";
import { mentions } from "./util";

/** 入れ子（かっこ・ブロック）の深さの上限 */
const MAX_DEPTH = 100;

/** Python の予約語（変数の名前には使えない語） */
const KEYWORDS = new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
  "with",
  "yield",
]);

/**
 * 訳せない文の始まりの語 → エラーの文。
 * 何が訳せないのかと、できればどう書き直せばよいかを、利用者に伝えるための表です。
 */
const UNSUPPORTED_STATEMENTS: Record<string, string> = {
  class: "class（クラス）は訳せません",
  import: "import（ほかのモジュールを読み込む書き方）は訳せません",
  from: "from 〜 import（ほかのモジュールを読み込む書き方）は訳せません",
  try: "例外の処理（try・except）は訳せません",
  except: "例外の処理（try・except）は訳せません",
  finally: "例外の処理（try・finally）は訳せません",
  raise: "例外を起こす raise は訳せません",
  with: "with 文は訳せません",
  lambda: "lambda（名前のない関数）は訳せません",
  del: "del は訳せません（リストの末尾を取り除くときは pop() を使ってください）",
  assert: "assert は訳せません",
  yield: "yield は訳せません",
  nonlocal: "nonlocal は訳せません",
  async: "async は訳せません",
  await: "await は訳せません",
  continue:
    "continue は訳せません（擬似言語には、繰返しの残りを飛ばす書き方がありません。残りの処理を if で囲む形に書き直してください）",
};

/** 複合代入の記号 → 演算子 */
const AUG_OPS: Record<string, PyBinOp> = {
  "+=": "+",
  "-=": "-",
  "*=": "*",
  "/=": "/",
  "//=": "//",
  "%=": "%",
  "**=": "**",
};

/** 比較の記号 */
const CMP_OPS: PyCmpOp[] = ["==", "!=", "<", "<=", ">", ">="];

/**
 * トークンの並びを読んで、プログラム全体（文の並び）を作る。
 *
 * @param tokens tokenizePython() の結果
 * @returns いちばん外側の文の並び（def もここに入る）
 * 訳せない書き方や文法の誤りがあれば TranslateFailure を投げます。
 */
export function parsePython(tokens: PyToken[]): PyStmt[] {
  return new Parser(tokens).parseProgram();
}

/**
 * 構文解析の本体。
 * 「いま何番目のトークンを見ているか（pos）」などの状態を持つので、クラス（データと関数をまとめたもの）にしています。
 */
class Parser {
  private readonly tokens: PyToken[];
  private pos = 0;
  /** いまの入れ子の深さ（MAX_DEPTH の確認用） */
  private depth = 0;
  /** いま何重の繰返し（while・for）の中か。break が使えるかの確認用 */
  private loopDepth = 0;
  /** いま if・while・for などのブロックの中か（def はいちばん外側にだけ書ける、の確認用） */
  private blockDepth = 0;
  /** いま関数（def）の中か */
  private inFunction = false;

  constructor(tokens: PyToken[]) {
    this.tokens = tokens;
  }

  // ---------------------------------------------------------------
  // トークンを見る・進めるための小さな関数
  // ---------------------------------------------------------------

  /** いま（または offset 先）のトークン。終わりを越えたら eof を返す */
  private peek(offset = 0): PyToken {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  /** いまのトークンを返して、1つ先へ進む */
  private next(): PyToken {
    const token = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos += 1;
    return token;
  }

  /** いま（または offset 先）のトークンが、指定の記号か */
  private isOp(text: string, offset = 0): boolean {
    const t = this.peek(offset);
    return t.kind === "op" && t.text === text;
  }

  /** いま（または offset 先）のトークンが、指定の名前（予約語を含む）か */
  private isName(text: string, offset = 0): boolean {
    const t = this.peek(offset);
    return t.kind === "name" && t.text === text;
  }

  /** トークンを、エラーの文に出す言い方にする */
  private describe(token: PyToken): string {
    if (token.kind === "newline") return "行の終わり";
    if (token.kind === "eof") return "プログラムの終わり";
    if (token.kind === "indent") return "字下げ";
    if (token.kind === "dedent") return "字下げの終わり";
    if (token.kind === "str") return "文字列";
    if (token.kind === "fstring") return "f 文字列";
    return `「${token.text}」`;
  }

  /** 指定の記号があることを確かめて進む。なければエラー */
  private expectOp(text: string, where: string): PyToken {
    if (!this.isOp(text)) {
      const t = this.peek();
      fail(t.line, `${where}「${text}」が必要ですが、${this.describe(t)}があります`);
    }
    return this.next();
  }

  /** 名前（変数・関数の名前）を読む。予約語や名前以外ならエラー */
  private expectName(what: string): PyToken {
    const t = this.peek();
    if (t.kind !== "name" || KEYWORDS.has(t.text)) {
      fail(t.line, `${what}が必要ですが、${this.describe(t)}があります`);
    }
    return this.next();
  }

  /**
   * 入れ子に1段入る。深さが上限を超えたらエラーにする（ファイルの先頭の「入れ子の深さの上限」を参照）。
   * 入ったら、必ず leave() で1段戻ります。
   */
  private enter(line: number): void {
    this.depth += 1;
    if (this.depth > MAX_DEPTH) fail(line, `入れ子（かっこ・if・for など）が深すぎるので、訳せません（${MAX_DEPTH} 段まで）`);
  }

  /** 入れ子から1段戻る */
  private leave(): void {
    this.depth -= 1;
  }

  /** 文の終わり（改行かプログラムの終わり）であることを確かめて進む */
  private endStatement(): void {
    const t = this.peek();
    if (t.kind === "newline") {
      this.next();
      return;
    }
    if (t.kind === "eof" || t.kind === "dedent") return;
    if (this.isOp(";")) fail(t.line, "「;」で区切って1行に複数の文を書く形は訳せません（1行に1つの文を書いてください）");
    fail(t.line, `ここに${this.describe(t)}は書けません`);
  }

  // ---------------------------------------------------------------
  // プログラム全体・文
  // ---------------------------------------------------------------

  /** プログラム全体を読む */
  parseProgram(): PyStmt[] {
    const body: PyStmt[] = [];
    while (this.peek().kind !== "eof") {
      if (this.peek().kind === "newline") {
        this.next();
        continue;
      }
      body.push(this.parseStatement());
    }
    return body;
  }

  /** 文を1つ読む。最初の語で、どの種類の文かを決める */
  private parseStatement(): PyStmt {
    const t = this.peek();
    if (t.kind === "indent") fail(t.line, "この行には、字下げ（行の先頭の空白）はいりません");
    if (this.isOp("@")) fail(t.line, "デコレータ（@ で始まる行）は訳せません");
    if (t.kind === "name") {
      const message = UNSUPPORTED_STATEMENTS[t.text];
      if (message) fail(t.line, message);
      switch (t.text) {
        case "if":
          return this.parseIf();
        case "while":
          return this.parseWhile();
        case "for":
          return this.parseFor();
        case "def":
          return this.parseDef();
        case "return":
          return this.parseReturn();
        case "break":
          this.next();
          if (this.loopDepth === 0) fail(t.line, "break は、while・for の繰返しの中でだけ使えます");
          this.endStatement();
          return { kind: "break", line: t.line };
        case "pass":
          this.next();
          this.endStatement();
          return { kind: "pass", line: t.line };
        case "global":
          return this.parseGlobal();
        case "elif":
        case "else":
          fail(t.line, `対応する if のない ${t.text} があります（字下げの深さを確かめてください）`);
          break;
        default:
          break;
      }
    }
    return this.parseSimple();
  }

  /**
   * 「:」のあとの中身（ブロック）を読む。
   *   if x > 0:          ← 「:」で行が終わり、次の行から字下げした中身が続く形
   *       y = 1
   *   if x > 0: y = 1    ← 「:」のあとに、同じ行で文を1つ書く形
   */
  private parseSuite(owner: PyToken): PyStmt[] {
    this.expectOp(":", `${owner.text} の行の終わりに`);
    this.enter(owner.line);
    this.blockDepth += 1;
    const body: PyStmt[] = [];
    if (this.peek().kind === "newline") {
      this.next();
      if (this.peek().kind !== "indent") {
        fail(this.peek().line, `${owner.line}行目の ${owner.text} の中身の行は、字下げ（行の先頭に空白）して書きます`);
      }
      this.next();
      while (this.peek().kind !== "dedent" && this.peek().kind !== "eof") {
        if (this.peek().kind === "newline") {
          this.next();
          continue;
        }
        body.push(this.parseStatement());
      }
      if (this.peek().kind === "dedent") this.next();
    } else {
      body.push(this.parseSimpleOrKeyword());
    }
    this.blockDepth -= 1;
    this.leave();
    return body;
  }

  /** 「:」と同じ行に書かれた文を読む（if x: break など。if・for などの複合文は書けない） */
  private parseSimpleOrKeyword(): PyStmt {
    const t = this.peek();
    if (t.kind === "name" && ["if", "while", "for", "def"].includes(t.text)) {
      fail(t.line, `「:」と同じ行に ${t.text} は書けません（次の行に字下げして書いてください）`);
    }
    return this.parseStatement();
  }

  /** if 文：if 条件: 中身  elif 条件: 中身 …  else: 中身 */
  private parseIf(): PyStmt {
    const ifToken = this.next();
    const branches: PyIfBranch[] = [];
    const cond = this.parseExpr();
    branches.push({ cond, body: this.parseSuite(ifToken), line: ifToken.line });
    let elseBody: PyStmt[] | null = null;
    while (this.isName("elif")) {
      const elifToken = this.next();
      const elifCond = this.parseExpr();
      branches.push({ cond: elifCond, body: this.parseSuite(elifToken), line: elifToken.line });
    }
    if (this.isName("else")) {
      const elseToken = this.next();
      elseBody = this.parseSuite(elseToken);
    }
    return { kind: "if", branches, elseBody, line: ifToken.line };
  }

  /** 繰返しの後ろの else（while 〜 else、for 〜 else）は、擬似言語に対応する書き方がないのでエラーにする */
  private rejectLoopElse(keyword: string): void {
    if (this.isName("else")) {
      fail(this.peek().line, `${keyword} のあとの else は訳せません（擬似言語に、対応する書き方がありません）`);
    }
  }

  /** while 文：while 条件: 中身 */
  private parseWhile(): PyStmt {
    const whileToken = this.next();
    const cond = this.parseExpr();
    this.loopDepth += 1;
    const body = this.parseSuite(whileToken);
    this.loopDepth -= 1;
    this.rejectLoopElse("while");
    return { kind: "while", cond, body, line: whileToken.line };
  }

  /** for 文：for 変数 in 繰り返すもの: 中身 */
  private parseFor(): PyStmt {
    const forToken = this.next();
    const target = this.expectName("for のあとに、繰返しに使う変数の名前");
    if (this.isOp(",")) fail(forToken.line, "for a, b in … のように、変数を2つ以上並べる形は訳せません");
    if (!this.isName("in")) fail(this.peek().line, `for の変数 ${target.text} のあとに「in」が必要です`);
    this.next();
    const iter = this.parseExpr();
    this.loopDepth += 1;
    const body = this.parseSuite(forToken);
    this.loopDepth -= 1;
    this.rejectLoopElse("for");
    return { kind: "for", target: target.text, iter, body, line: forToken.line };
  }

  /**
   * 関数の定義：def 名前(引数, …): 中身
   * 引数や戻り値の型の注釈（def f(n: int) -> int:）は、読み飛ばします（型は使われ方から推測するため）。
   */
  private parseDef(): PyStmt {
    const defToken = this.next();
    if (this.inFunction) fail(defToken.line, "関数の中に書いた関数（入れ子の def）は訳せません");
    if (this.blockDepth > 0) fail(defToken.line, "関数の定義（def）は、字下げせずに、いちばん外側に書いてください");
    const name = this.expectName("def のあとに、関数の名前");
    this.expectOp("(", `関数 ${name.text} の名前のあとに`);
    const params: string[] = [];
    while (!this.isOp(")")) {
      if (this.isOp("*") || this.isOp("**")) fail(this.peek().line, "*args・**kwargs のような引数は訳せません");
      const param = this.expectName("引数の名前");
      if (params.includes(param.text)) fail(param.line, `引数 ${param.text} が2回書かれています`);
      params.push(param.text);
      if (this.isOp(":")) {
        this.next();
        this.parseExpr(); // 型の注釈は読み飛ばす
      }
      if (this.isOp("=")) fail(param.line, `引数の初期値（${param.text}=…）は訳せません`);
      if (!this.isOp(",")) break;
      this.next();
    }
    this.expectOp(")", "引数の並びの終わりに");
    if (this.isOp("->")) {
      this.next();
      this.parseExpr(); // 戻り値の型の注釈も読み飛ばす
    }
    this.inFunction = true;
    const outerLoop = this.loopDepth;
    this.loopDepth = 0;
    const body = this.parseSuite(defToken);
    this.loopDepth = outerLoop;
    this.inFunction = false;
    return { kind: "def", name: name.text, params, body, line: defToken.line };
  }

  /** return 文：return 式、または値を返さない return */
  private parseReturn(): PyStmt {
    const t = this.next();
    if (!this.inFunction) fail(t.line, "return は、関数（def）の中でだけ使えます");
    let value: PyExpr | null = null;
    const after = this.peek();
    if (after.kind !== "newline" && after.kind !== "eof" && after.kind !== "dedent") value = this.parseExpr();
    if (this.isOp(",")) fail(t.line, "複数の値を返す return（return a, b）は訳せません");
    this.endStatement();
    return { kind: "return", value, line: t.line };
  }

  /** global 文：global 名前, 名前 … */
  private parseGlobal(): PyStmt {
    const t = this.next();
    if (!this.inFunction) fail(t.line, "global は、関数（def）の中でだけ使います");
    const names: string[] = [this.expectName("global のあとに、変数の名前").text];
    while (this.isOp(",")) {
      this.next();
      names.push(this.expectName("「,」のあとに、変数の名前").text);
    }
    this.endStatement();
    return { kind: "global", names, line: t.line };
  }

  /**
   * 式で始まる文を読む。式を読んでから、続く記号で種類を決める。
   *   a = 式 ／ a, b = 式, 式     代入
   *   a += 式 など                複合代入
   *   x: int = 式                 型の注釈つきの代入（注釈は読み飛ばす）
   *   print(x)、a.append(x) など  式だけの文
   */
  private parseSimple(): PyStmt {
    const first = this.peek();
    const exprs = this.parseExprList();

    if (this.isOp("=")) {
      this.next();
      const values = this.parseExprList();
      if (this.isOp("=")) {
        fail(first.line, "a = b = 0 のように「=」を続ける代入は訳せません（1つずつ代入してください）");
      }
      exprs.forEach((target) => this.requireTarget(target));
      this.endStatement();
      return { kind: "assign", targets: exprs, values, line: first.line };
    }

    const t = this.peek();
    if (t.kind === "op" && t.text.endsWith("=") && t.text.length >= 2 && !CMP_OPS.includes(t.text as PyCmpOp)) {
      const op = AUG_OPS[t.text];
      if (!op) fail(t.line, `複合代入「${t.text}」は訳せません（ビットの演算は訳せません）`);
      if (exprs.length !== 1) fail(t.line, `「${t.text}」の左には、変数を1つだけ書きます`);
      this.requireTarget(exprs[0]);
      this.next();
      const value = this.parseExpr();
      this.endStatement();
      return { kind: "augassign", target: exprs[0], op, value, line: first.line };
    }

    if (this.isOp(":") && exprs.length === 1 && exprs[0].kind === "name") {
      this.next();
      this.parseExpr(); // 型の注釈は読み飛ばす
      if (!this.isOp("=")) {
        fail(first.line, "型だけを書いた宣言（x: int）は訳せません（x: int = 0 のように、値も書いてください）");
      }
      this.next();
      const value = this.parseExpr();
      this.endStatement();
      return { kind: "assign", targets: exprs, values: [value], line: first.line };
    }

    if (exprs.length > 1) fail(first.line, "「,」で区切った値の並び（タプル）は、a, b = b, a の形の代入でだけ訳せます");
    this.endStatement();
    return { kind: "expr", expr: exprs[0], line: first.line };
  }

  /** 代入の左に書けるもの（変数か、リストの要素）かを確かめる */
  private requireTarget(target: PyExpr): void {
    if (target.kind === "name" || target.kind === "index") return;
    fail(target.line, "「=」の左には、変数かリストの要素（例：x、a[i]）を書きます");
  }

  // ---------------------------------------------------------------
  // 式
  // ---------------------------------------------------------------

  /** 「,」で区切った式の並び（a, b）を読む。1つだけなら長さ1の配列 */
  private parseExprList(): PyExpr[] {
    const exprs = [this.parseExpr()];
    while (this.isOp(",")) {
      this.next();
      exprs.push(this.parseExpr());
    }
    return exprs;
  }

  /** 式を1つ読む */
  private parseExpr(): PyExpr {
    const start = this.peek();
    this.enter(start.line);
    const expr = this.parseOr();
    if (this.isName("if")) fail(start.line, "「x if 条件 else y」の形（条件式）は訳せません（if 文で書いてください）");
    if (this.isOp(":=")) fail(start.line, "「:=」（セイウチ演算子）は訳せません");
    this.leave();
    return expr;
  }

  /** or（左から順にまとめる） */
  private parseOr(): PyExpr {
    let left = this.parseAnd();
    while (this.isName("or")) {
      const op = this.next();
      left = { kind: "boolop", op: "or", left, right: this.parseAnd(), line: op.line };
    }
    return left;
  }

  /** and */
  private parseAnd(): PyExpr {
    let left = this.parseNot();
    while (this.isName("and")) {
      const op = this.next();
      left = { kind: "boolop", op: "and", left, right: this.parseNot(), line: op.line };
    }
    return left;
  }

  /** not（Python の not は、比較より弱く結び付く：not a == b は not (a == b)） */
  private parseNot(): PyExpr {
    if (this.isName("not")) {
      const op = this.next();
      this.enter(op.line);
      const operand = this.parseNot();
      this.leave();
      return { kind: "unary", op: "not", operand, line: op.line };
    }
    return this.parseComparison();
  }

  /** 比較。a < b < c のように続けて書いた比較も、1つにまとめて読む */
  private parseComparison(): PyExpr {
    const left = this.parseArith();
    const ops: PyCmpOp[] = [];
    const rights: PyExpr[] = [];
    for (;;) {
      const t = this.peek();
      if (t.kind === "op" && ["|", "&", "^", "<<", ">>", "~"].includes(t.text)) {
        fail(t.line, `ビットの演算「${t.text}」は訳せません`);
      }
      if (this.isName("in") || (this.isName("not") && this.isName("in", 1))) {
        fail(t.line, "in（含まれているかを調べる演算子）は訳せません（for で1つずつ調べる形に書き直してください）");
      }
      if (this.isName("is")) fail(t.line, "is（同じものかを調べる演算子）は訳せません（== で比べてください）");
      if (t.kind === "op" && CMP_OPS.includes(t.text as PyCmpOp)) {
        this.next();
        ops.push(t.text as PyCmpOp);
        rights.push(this.parseArith());
        continue;
      }
      break;
    }
    if (ops.length === 0) return left;
    return { kind: "compare", left, ops, rights, line: left.line };
  }

  /** 足し算・引き算 */
  private parseArith(): PyExpr {
    let left = this.parseTerm();
    while (this.isOp("+") || this.isOp("-")) {
      const op = this.next();
      left = { kind: "binop", op: op.text as PyBinOp, left, right: this.parseTerm(), line: op.line };
    }
    return left;
  }

  /** 掛け算・割り算・余り */
  private parseTerm(): PyExpr {
    let left = this.parseFactor();
    for (;;) {
      if (this.isOp("@")) fail(this.peek().line, "行列の掛け算「@」は訳せません");
      if (!(this.isOp("*") || this.isOp("/") || this.isOp("//") || this.isOp("%"))) return left;
      const op = this.next();
      left = { kind: "binop", op: op.text as PyBinOp, left, right: this.parseFactor(), line: op.line };
    }
  }

  /** 単項の -x、+x */
  private parseFactor(): PyExpr {
    const t = this.peek();
    if (this.isOp("~")) fail(t.line, "ビットの演算「~」は訳せません");
    if (this.isOp("-") || this.isOp("+")) {
      this.next();
      this.enter(t.line);
      const operand = this.parseFactor();
      this.leave();
      return { kind: "unary", op: t.text as "-" | "+", operand, line: t.line };
    }
    return this.parsePower();
  }

  /** 累乗 a ** b（右から結び付く：2 ** 3 ** 2 は 2 ** (3 ** 2)） */
  private parsePower(): PyExpr {
    const base = this.parsePostfix();
    if (this.isOp("**")) {
      const op = this.next();
      this.enter(op.line);
      const exponent = this.parseFactor();
      this.leave();
      return { kind: "binop", op: "**", left: base, right: exponent, line: op.line };
    }
    return base;
  }

  /** 後ろに付くもの：呼出し f(x)、添字 a[i]、メソッド a.append(x) */
  private parsePostfix(): PyExpr {
    let expr = this.parseAtom();
    for (;;) {
      const t = this.peek();
      if (this.isOp("(")) {
        if (expr.kind !== "name") fail(t.line, "この形の呼出しは訳せません（関数は名前で呼び出してください）");
        this.next();
        const { args, keywords } = this.parseArguments();
        expr = { kind: "call", func: expr.id, args, keywords, line: expr.line };
        continue;
      }
      if (this.isOp("[")) {
        this.next();
        if (this.isOp(":")) fail(t.line, "スライス（a[1:3] のような書き方）は訳せません");
        const index = this.parseExpr();
        if (this.isOp(":")) fail(t.line, "スライス（a[1:3] のような書き方）は訳せません");
        if (this.isOp(",")) fail(t.line, "[ ] の中に「,」で区切って書く形は訳せません（二次元のリストは a[i][j] と書きます）");
        this.expectOp("]", "添字の終わりに");
        expr = { kind: "index", target: expr, index, line: t.line };
        continue;
      }
      if (this.isOp(".")) {
        this.next();
        const name = this.expectName("「.」のあとに、メソッドの名前");
        if (!this.isOp("(")) fail(t.line, `「.${name.text}」のような属性は訳せません`);
        this.next();
        const { args, keywords } = this.parseArguments();
        if (keywords.length > 0) fail(t.line, `メソッド ${name.text} に「名前=値」の引数は渡せません`);
        expr = { kind: "method", target: expr, name: name.text, args, line: t.line };
        continue;
      }
      return expr;
    }
  }

  /** 呼出しの引数「式, 名前=式, …)」を読む（開きかっこは読んだあと） */
  private parseArguments(): { args: PyExpr[]; keywords: { name: string; value: PyExpr }[] } {
    const args: PyExpr[] = [];
    const keywords: { name: string; value: PyExpr }[] = [];
    while (!this.isOp(")")) {
      const t = this.peek();
      if (this.isOp("*") || this.isOp("**")) fail(t.line, "引数の前の * ・ ** は訳せません");
      if (t.kind === "name" && this.isOp("=", 1)) {
        this.next();
        this.next();
        keywords.push({ name: t.text, value: this.parseExpr() });
      } else {
        if (keywords.length > 0) fail(t.line, "「名前=値」の引数のあとに、ふつうの引数は書けません");
        args.push(this.parseExpr());
        if (this.isName("for")) fail(t.line, "内包表記（… for … in …）は訳せません（for 文で書いてください）");
      }
      if (!this.isOp(",")) break;
      this.next();
    }
    this.expectOp(")", "引数の並びの終わりに");
    return { args, keywords };
  }

  /** いちばん小さい単位：数・文字列・True/False/None・名前・( 式 )・[ リスト ] */
  private parseAtom(): PyExpr {
    const t = this.next();
    switch (t.kind) {
      case "num":
        return { kind: "num", value: Number(t.text), isFloat: t.text.includes("."), line: t.line };
      case "str":
      case "fstring":
        return this.parseStrings(t);
      case "name":
        if (t.text === "True" || t.text === "False") return { kind: "bool", value: t.text === "True", line: t.line };
        if (t.text === "None") return { kind: "none", line: t.line };
        if (UNSUPPORTED_STATEMENTS[t.text]) fail(t.line, UNSUPPORTED_STATEMENTS[t.text]);
        if (KEYWORDS.has(t.text)) fail(t.line, `ここに「${t.text}」は書けません`);
        return { kind: "name", id: t.text, line: t.line };
      case "op":
        if (t.text === "(") {
          if (this.isOp(")")) fail(t.line, "空のタプル「()」は訳せません");
          const inner = this.parseExpr();
          if (this.isOp(",")) fail(t.line, "タプル（(1, 2) のような値の組）は訳せません（リスト [1, 2] を使ってください）");
          if (this.isName("for")) fail(t.line, "内包表記（… for … in …）は訳せません（for 文で書いてください）");
          this.expectOp(")", "かっこの終わりに");
          return inner;
        }
        if (t.text === "[") return this.parseList(t);
        if (t.text === "{") fail(t.line, "辞書・集合（{ } で書く値）は訳せません");
        break;
      default:
        break;
    }
    return fail(t.line, `ここには値（数・変数・式など）が必要ですが、${this.describe(t)}があります`);
  }

  /**
   * 文字列と f 文字列を読む（最初のトークンは読んだあと）。
   * 並べて書いた文字列（"ab" "cd"、"x=" f"{x}"）は、Python では1つの文字列になるので、続くものもまとめて読みます。
   * f 文字列が1つもなければ、ふつうの文字列（kind "str"）を返します。
   *
   * @param first 最初の文字列のトークン
   */
  private parseStrings(first: PyToken): PyExpr {
    const tokens = [first];
    while (this.peek().kind === "str" || this.peek().kind === "fstring") tokens.push(this.next());
    if (tokens.every((t) => t.kind === "str")) {
      return { kind: "str", value: tokens.map((t) => t.text).join(""), line: first.line };
    }
    const parts: (string | PyExpr)[] = [];
    // 文字の部分を足す。直前も文字の部分なら、1つにつなぐ（"a" と "b" を別々に持たず "ab" にする）
    const addText = (text: string) => {
      if (text === "") return;
      const last = parts[parts.length - 1];
      if (typeof last === "string") parts[parts.length - 1] = last + text;
      else parts.push(text);
    };
    for (const token of tokens) {
      if (token.kind === "str") {
        addText(token.text);
        continue;
      }
      for (const part of token.parts ?? []) {
        if (part.kind === "text") addText(part.text);
        else parts.push(this.parseEmbedded(part.source, token.line));
      }
    }
    return { kind: "fstring", parts, line: first.line };
  }

  /**
   * f 文字列の { } の中の式（文字列のまま）を、ふつうの式と同じ読み方で読む。
   * 字句解析からやり直す小さな Parser を作って、式を1つだけ読みます。
   * 同じ読み方を使い回すので、{ } の中でも、ふつうの式と同じ書き方が訳せて、同じ書き方が訳せません。
   *
   * @param source { } の中の式の文字列（例："x + y"）
   * @param line f 文字列がある行。{ } の中の文字列は1行目から数え直しになるので、エラーと AST の行番号をこの行にそろえる
   */
  private parseEmbedded(source: string, line: number): PyExpr {
    try {
      // map で、すべてのトークンの行番号を f 文字列の行に置きかえる（{ ...t } は「t の中身を写した新しいオブジェクト」）
      const tokens = tokenizePython(source).map((t) => ({ ...t, line }));
      const inner = new Parser(tokens);
      inner.depth = this.depth; // 入れ子の深さの上限（MAX_DEPTH）を、外側の式から続けて数える
      const expr = inner.parseExpr();
      // 式のあとは、文の終わり（newline）とプログラムの終わり（eof）だけのはず
      if (inner.peek().kind !== "newline" || inner.peek(1).kind !== "eof") {
        fail(line, "f 文字列の { } の中には、式を1つだけ書きます");
      }
      return expr;
    } catch (e) {
      // 字句解析で見つかった誤りは、{ } の中の1行目として行番号が付いているので、f 文字列の行に付け直す
      if (e instanceof TranslateFailure) fail(line, e.detail);
      throw e;
    }
  }

  /**
   * リスト [1, 2, 3] を読む（開きの [ は読んだあと）。
   * 内包表記は、二次元のリストを作る [[0] * m for _ in range(n)] の形だけを、例外として受け付けます。
   * 擬似言語の {n行m列の 0} にそのまま対応し、Python で二次元のリストを作るいちばんふつうの書き方だからです。
   */
  private parseList(open: PyToken): PyExpr {
    if (this.isOp("]")) {
      this.next();
      return { kind: "list", elements: [], line: open.line };
    }
    const first = this.parseExpr();
    if (this.isName("for")) return this.parseGrid(open, first);
    const elements = [first];
    while (this.isOp(",")) {
      this.next();
      if (this.isOp("]")) break; // 最後の「,」（[1, 2, ]）は、Python では書いてよい
      elements.push(this.parseExpr());
    }
    this.expectOp("]", "リストの終わりに");
    return { kind: "list", elements, line: open.line };
  }

  /** [[値] * m for 変数 in range(n)] を読む（for の手前まで読んだあと） */
  private parseGrid(open: PyToken, element: PyExpr): PyExpr {
    const unsupported = "内包表記は訳せません（例外として、二次元のリストを作る [[0] * m for _ in range(n)] の形だけ訳せます）";
    this.next(); // for
    const variable = this.expectName("for のあとに、変数の名前");
    if (!this.isName("in")) fail(open.line, unsupported);
    this.next();
    const iter = this.parseExpr();
    if (!this.isOp("]")) fail(open.line, unsupported);
    this.next();
    const isFill =
      element.kind === "binop" &&
      element.op === "*" &&
      element.left.kind === "list" &&
      element.left.elements.length === 1;
    const isRange = iter.kind === "call" && iter.func === "range" && iter.args.length === 1 && iter.keywords.length === 0;
    if (!isFill || !isRange || element.kind !== "binop" || element.left.kind !== "list" || iter.kind !== "call") {
      return fail(open.line, unsupported);
    }
    if (mentions(element, variable.text)) {
      fail(open.line, `内包表記の中で、変数 ${variable.text} を使う形は訳せません（[[0] * m for _ in range(n)] の形だけ訳せます）`);
    }
    return { kind: "grid", value: element.left.elements[0], cols: element.right, rows: iter.args[0], line: open.line };
  }
}

