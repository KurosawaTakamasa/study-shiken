/*
  ================================================================
  擬似言語 → Python の翻訳：書き出し（emitter）
  ================================================================
  実行エンジンの構文解析（shared/pseudo/parser.ts）が作った木（AST。shared/pseudo/ast.ts）をたどって、
  Python のプログラム（文字列）を組み立てます。AI やサーバーは使いません。木の種類ごとに
  「Python ではこう書く」を自分で決めて、文字列をつなげていくだけです。

  ■ いちばん大事な決まり：実行結果を同じにする
    訳した Python を python3 で動かした出力が、もとの擬似言語をこのアプリ（runPseudo）で動かした出力と
    同じになるように訳します。そのうえで、できるだけ「Python としてふつうの書き方」にします。
    両方は立たないところでは、結果が同じになるほうを選び、なぜそう書いたかを notes（画面に出す説明）に残します。

  ■ 訳し方の主な決まり（くわしくは、それぞれの関数のコメント）
    ・宣言　　　… Python には型の宣言がないので、初期値のある宣言だけを代入にする。
                  初期値のない変数は、値を入れる前に読まれるかもしれないときだけ「x = None」を書く（未定義 ＝ None）
    ・配列　　　… Python のリスト。要素番号が 1 から始まる設定（arrayBase: 1）では、要素番号から 1 を引く
                  （data[i] → data[i - 1]）。繰返しの変数の値は、擬似言語と同じ 1, 2, 3 … のままにする。
                  リストの先頭に使わない要素を置いて番号を合わせる方法もあるが、「の要素数」や配列の出力まで
                  ずれてしまうので、採らなかった
    ・for　　　 … 安全なときは for i in range(a, b + 1)。繰返しのあとで i を読むなど、range では
                  同じ動きにならないときは while に書き直す（canUseRange を参照）
    ・do〜while … while True: の最後に「if not 条件: break」
    ・÷ と mod　… 「a ÷ b の商」は int(a / b)（0 に近いほうへ切り捨て。Python の // は負の数で切り下げるので使わない）。
                  mod と「÷ … の余り」は、先頭に置く補助の関数 remainder(a, b)（prelude.ts）
    ・出力　　　… 整数と文字列は print(x)。それ以外（実数・論理型・配列・インスタンス・未定義）は、
                  擬似言語と同じ形の文字列にする補助の関数 to_text(x) を通す
    ・クラス　　… class。メンバ変数は __init__ の中で self.名前 に入れる。メソッドの中の、名前だけで書いた
                  メンバ変数は self.名前 にする
    ・大域変数　… 手続・関数の中で代入している大域変数には、Python の決まりに合わせて global の行を足す

  ■ 型を調べる理由
    擬似言語は、すべての変数に型の宣言があります。それを使って、式の型（整数か、文字列か、配列か…）を
    計算せずに求めます（typeOf）。「print(x) でよいか、to_text(x) が要るか」「+ は足し算か、文字列の連結か」を
    決めるためです。

  ■ セキュリティ
    利用者のプログラムを JavaScript として実行すること（eval・new Function）はしません。木を読んで、文字列を作るだけです。
    できあがった Python も、このアプリの中では実行しません（画面に文字として見せるだけです）。
*/

import type { ClassDecl, Expr, Procedure, Program, Stmt, TypeRef } from "../pseudo/ast";
import type { PseudoValue } from "../pseudo/types";
import { fail } from "./errors";
import { REMAINDER, REMAINDER_LINES, TO_TEXT, TO_TEXT_LINES } from "./prelude";
import {
  mentionsVar,
  modifiedNames,
  readsBeforeAssigned,
  readsOutsideOwnFor,
  rootName,
  someExpr,
  someExprInStmts,
  someStmt,
} from "./walk";

/** 書き出しの設定（index.ts の TranslatePseudoOptions から、既定の値を入れたもの） */
export type EmitOptions = {
  arrayBase: 0 | 1;
  entry: { name: string; args: PseudoValue[] } | null;
};

/** 書き出した結果。lineMap は、Python の各行（0番目が1行目）が擬似言語の何行目から来たか（対応がなければ 0） */
export type EmitResult = { python: string; lineMap: number[]; notes: string[] };

/**
 * 式の型（計算せずに、宣言から分かる範囲で求めたもの）。
 *   int / real / str / bool … 整数型 / 実数型 / 文字型・文字列型 / 論理型
 *   none    … 未定義
 *   unknown … 分からない
 *   array   … 配列（element は要素の型。二次元配列なら、要素がまた array）
 *   instance … クラスのインスタンス
 */
type PyType =
  | { kind: "int" | "real" | "str" | "bool" | "none" | "unknown" }
  | { kind: "array"; element: PyType }
  | { kind: "instance"; className: string };

const INT: PyType = { kind: "int" };
const REAL: PyType = { kind: "real" };
const STR: PyType = { kind: "str" };
const BOOL: PyType = { kind: "bool" };
const UNKNOWN: PyType = { kind: "unknown" };

/** 基本の型の名前 → 式の型。ここにない名前は、クラスの名前 */
const BASE_TYPES: Record<string, PyType> = {
  整数型: INT,
  実数型: REAL,
  文字型: STR,
  文字列型: STR,
  論理型: BOOL,
};

/** 宣言に書かれた型（TypeRef）を、式の型に直す */
function toPyType(type: TypeRef): PyType {
  const scalar: PyType = Object.prototype.hasOwnProperty.call(BASE_TYPES, type.base)
    ? BASE_TYPES[type.base]
    : { kind: "instance", className: type.base };
  if (type.shape === "array") return { kind: "array", element: scalar };
  if (type.shape === "array2") return { kind: "array", element: { kind: "array", element: scalar } };
  return scalar;
}

/**
 * Python の式の文字列と、その「結びつきの強さ」（優先順位）の組。
 * prec が小さいほど、結びつきが弱い（あとで計算される）。たとえば a + b（ADD）を × の横に置くときは、
 * かっこで囲む必要がある。それを wrap が prec を見て決める。
 */
type Piece = { code: string; prec: number };

/** Python の演算子の優先順位（数が大きいほど先に計算する。Python の言語仕様の表の順） */
const PREC = {
  OR: 1,
  AND: 2,
  NOT: 3,
  COMPARE: 4, // == != < <= > >= is
  BIT_OR: 5,
  BIT_AND: 7,
  SHIFT: 8,
  ADD: 9,
  MUL: 10,
  UNARY: 11,
  POWER: 12, // **
  ATOM: 13, // 名前・数・かっこ・呼出し・[ ]・.
};

/** 式を囲まなくてよい「1つのかたまり」にする */
function atom(code: string): Piece {
  return { code, prec: PREC.ATOM };
}

/**
 * 変数の名前を探す範囲（手続・関数1つ分、または手続・関数の外）。
 *   locals     … その中で宣言した変数と引数（名前 → 型）
 *   self       … メソッド・コンストラクタの中なら、そのクラス。それ以外は null
 *   top        … 手続・関数の外（主プログラム）なら true
 *   body       … その範囲の文の全体（for を range にしてよいかの判定で、変数の使われ方を調べるのに使う）
 *   returnType … 関数の戻り値の型（手続・主プログラムは null）
 */
type Scope = {
  locals: Map<string, TypeRef>;
  self: ClassDecl | null;
  top: boolean;
  body: Stmt[];
  returnType: TypeRef | null;
};

/** 擬似言語の比較の記号 → Python の記号 */
const COMPARE_OPS: Record<string, string> = { "=": "==", "≠": "!=", "<": "<", "≦": "<=", ">": ">", "≧": ">=" };

/**
 * エンジンが、宣言がなくても使えるようにしている関数（interpreter.ts の callBuiltin）。
 * max・min・abs・int・str は、Python に同じ名前の関数がある。toInt・isDigit・substr は、Python の書き方に直す（call を参照）
 */
const BUILTINS = new Set(["max", "min", "abs", "int", "str", "toInt", "isDigit", "substr"]);

/**
 * 利用者の名前として、そのままでは使えない名前。
 * Python の予約語（if・class など。変数名にすると文法エラーになる）と、訳した Python が使っている関数の名前
 * （print・len など。利用者の変数で上書きされると、訳したプログラムが動かなくなる）です。
 * これらの名前の変数・手続・クラス・メンバは、後ろに _ を付けた名前に変えます（例：list → list_）。
 */
const RESERVED = new Set([
  ..."False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(
    " ",
  ),
  ..."print len range int str float bool list abs max min isinstance type vars repr any sum map super self element _".split(" "),
  TO_TEXT,
  REMAINDER,
]);

/** ClassDecl・Procedure・Program の、この翻訳が知っている項目。これ以外の項目に値が入っていたら「まだ訳せません」にする */
const KNOWN_CLASS_KEYS = new Set(["name", "parent", "fields", "ctor", "autoCtor", "methods", "external", "line"]);
const KNOWN_PROCEDURE_KEYS = new Set(["name", "params", "returnType", "body", "line"]);
// lineOutput（「改行を出力する」があるプログラム）は 2026-12-13 に足して、print の end="" で訳せる項目
const KNOWN_PROGRAM_KEYS = new Set(["topLevel", "procedures", "classes", "lineOutput"]);

/**
 * 木の節に、この翻訳が知らない項目（値の入っているもの）がないかを確かめる。
 * 実行エンジンは別の担当が機能を足していくので、知らない機能を
 * 黙って無視して、まちがった Python を出してしまわないようにするためです（クラスの継承の parent は、あとから足されて、いまは訳せる項目です）。
 *
 * @param node 調べる節
 * @param known 知っている項目の名前
 * @param line エラーにするときの行番号
 * @param what エラーの文に出す、節の呼び名（例：「クラス Dog」）
 */
function checkKnownKeys(node: object, known: Set<string>, line: number, what: string): void {
  for (const [key, value] of Object.entries(node)) {
    if (known.has(key)) continue;
    const empty = value === undefined || value === null || value === false || (Array.isArray(value) && value.length === 0);
    if (empty) continue;
    fail(line, `${what}に、まだ Python に訳せない書き方があります`);
  }
}

/** 文字列を、Python の文字列の書き方（"〜"）にする。擬似言語の文字列には " と改行が入らないので、\ だけを気にすればよい */
function pyString(text: string): string {
  return `"${text.replace(/\\/g, "\\\\").replace(/\r/g, "\\r")}"`;
}

/** 数を、Python の数の書き方にする。負の数は、前に − の付いた式なので、結びつきの強さを UNARY にする */
function pyNumber(value: number): Piece {
  if (!Number.isFinite(value)) return atom(`float("${value > 0 ? "inf" : value < 0 ? "-inf" : "nan"}")`);
  return value < 0 ? { code: String(value), prec: PREC.UNARY } : atom(String(value));
}

/**
 * 画面から渡された値（entry の引数）を、Python の書き方にする。
 *
 * @param value 値（数・文字列・true/false・未定義・配列）
 * @param line エラーにするときの行番号
 */
function pyLiteral(value: PseudoValue, line: number): string {
  if (value === null) return "None";
  if (typeof value === "number") return pyNumber(value).code;
  if (typeof value === "string") return pyString(value.replace(/\n/g, " "));
  if (typeof value === "boolean") return value ? "True" : "False";
  if (Array.isArray(value)) return `[${value.map((element) => pyLiteral(element, line)).join(", ")}]`;
  return fail(line, "最初に呼ぶ手続・関数の引数にクラスのインスタンスがあるので、Python に訳せません");
}

/**
 * 書き出しの本体。
 * 1つのプログラムを訳すあいだ、書き出した行・説明・「補助の関数を使ったか」を覚えておきます。
 */
class Emitter {
  /** 書き出した Python の行。src は、もとの擬似言語の行番号（対応がなければ 0） */
  private readonly out: { text: string; src: number }[] = [];
  /** 書き出した行のうち、注釈（#）と空行を除いた数（中身が空のブロックに pass を補うかの判定に使う） */
  private codeLines = 0;
  /** 画面に出す説明（同じ文は1回だけ。出てきた順） */
  private readonly notes: string[] = [];
  /** 補助の関数（prelude.ts）を使ったか */
  private needToText = false;
  private needRemainder = false;

  /** 手続・関数の名前 → 宣言 */
  private readonly procedures = new Map<string, Procedure>();
  /** クラスの名前 → 宣言 */
  private readonly classes = new Map<string, ClassDecl>();
  /** 大域変数（「大域:」の宣言）の名前 → 型 */
  private readonly globals = new Map<string, TypeRef>();
  /** 手続・関数の外で、「大域:」を付けずに宣言した変数の名前 → 型 */
  private readonly topLocals: Map<string, TypeRef>;
  /** 手続・メソッドのどこかに、配列の要素数を変える文（追加・削除）があるか（canUseRange で使う） */
  private readonly proceduresResize: boolean;
  /** もとのプログラムの行（注釈を Python の # の行として写すために使う） */
  private readonly sourceLines: string[];
  /** もう写した注釈の行番号（同じ注釈を2回書かないように） */
  private readonly usedComments = new Set<number>();
  /**
   * 値が「未定義」のまま出力されるかもしれない変数・メンバ変数の名前（collectMaybeNone と、decl の訳で集める）。
   * 整数型・文字列型の値は、ふつうは print(x) でそのまま出力できますが、未定義のときは、Python の print は
   * 「None」と出してしまいます（擬似言語は「未定義」）。ここにある名前を出力するときだけ、to_text を通します。
   */
  private readonly maybeNone = new Set<string>();

  constructor(
    private readonly program: Program,
    source: string,
    private readonly options: EmitOptions,
  ) {
    this.sourceLines = source.split("\n");
    checkKnownKeys(program, KNOWN_PROGRAM_KEYS, 1, "このプログラム");

    for (const procedure of program.procedures) {
      checkKnownKeys(procedure, KNOWN_PROCEDURE_KEYS, procedure.line, `手続・関数 ${procedure.name} `);
      this.procedures.set(procedure.name, procedure);
    }
    for (const declared of program.classes) {
      checkKnownKeys(declared, KNOWN_CLASS_KEYS, declared.line, `クラス ${declared.name} `);
      for (const method of [...declared.methods, ...(declared.ctor ? [declared.ctor] : [])]) {
        checkKnownKeys(method, KNOWN_PROCEDURE_KEYS, method.line, `クラス ${declared.name} の ${method.name} `);
      }
      if (this.procedures.has(declared.name)) {
        fail(declared.line, `${declared.name} という名前が、クラスと手続・関数の両方に使われています`);
      }
      this.classes.set(declared.name, declared);
    }

    // 大域変数は、どこに書かれた宣言でも（手続の中でも）1つの表に集める
    const bodies = [program.topLevel, ...this.allProcedures().map((p) => p.body)];
    for (const body of bodies) {
      someStmt(body, (stmt) => {
        if (stmt.kind === "decl" && stmt.global) for (const item of stmt.items) this.globals.set(item.name, stmt.type);
        return false;
      });
    }
    this.topLocals = this.collectLocals(program.topLevel, []);
    for (const name of this.topLocals.keys()) {
      if (this.globals.has(name)) {
        // Python では、どちらも「関数の外の変数」になって見分けられないため
        fail(1, `変数 ${name} が、「大域:」を付けた宣言と、付けない宣言の両方にあるので、Python に訳せません`);
      }
    }
    this.proceduresResize = this.allProcedures().some((p) =>
      someStmt(
        p.body,
        (s) => s.kind === "append" || s.kind === "prepend" || s.kind === "removeLast" || s.kind === "removeFirst",
      ),
    );
    // 継承の親が見つかるか・輪になっていないかを、先に確かめておく（chainOf がエラーにする）
    for (const declared of program.classes) this.chainOf(declared);
    this.collectMaybeNone(bodies);
  }

  /**
   * 「未定義」のままかもしれない変数・メンバ変数の名前を、プログラム全体から集める（maybeNone）。
   *   ・初期値のない大域変数（どの手続から、いつ読まれるか分からない）
   *   ・初期値がなく、コンストラクタのいちばん外側の文でも値を入れていないメンバ変数
   *   ・「x ← 未定義」のように、未定義を入れている変数・メンバ変数
   * 手続の中の、初期値のない変数は、宣言を訳すとき（stmt の decl）に足します。
   */
  private collectMaybeNone(bodies: Stmt[][]): void {
    for (const body of bodies) {
      someStmt(body, (stmt) => {
        if (stmt.kind === "decl") {
          for (const item of stmt.items) {
            if ((stmt.global && !item.init) || item.init?.kind === "undef") this.maybeNone.add(item.name);
          }
        } else if (stmt.kind === "assign" && stmt.value.kind === "undef") {
          const name = stmt.target.kind === "member" ? stmt.target.name : rootName(stmt.target);
          if (name !== null) this.maybeNone.add(name);
        }
        return false;
      });
    }
    for (const declared of this.program.classes) {
      for (const field of declared.fields) {
        const ctor = declared.ctor;
        const setInCtor =
          ctor !== null &&
          !ctor.params.some((param) => param.name === field.name) &&
          ctor.body.some((s) => s.kind === "assign" && s.target.kind === "var" && s.target.name === field.name);
        if ((!field.init && !setInCtor) || field.init?.kind === "undef") this.maybeNone.add(field.name);
      }
    }
  }

  // ---------------------------------------------------------------
  // クラスの継承（親をたどる）
  // ---------------------------------------------------------------

  /**
   * クラスの「親の並び」を返す：自分 → 親 → そのまた親 …（継承しないクラスは、自分だけ）。
   * 親が見つからない・たどると自分に戻る（輪になっている）ときは、訳せないエラーにします
   * （エンジンも、実行する前にエラーにする形です：interpreter.ts の checkInheritance）。
   */
  private chainOf(declared: ClassDecl): ClassDecl[] {
    const chain = [declared];
    for (let current = declared; current.parent !== undefined; ) {
      const parent = this.classes.get(current.parent);
      if (!parent) {
        return fail(
          current.line,
          `クラス ${current.name} の親クラス ${current.parent} が見つかりません。「クラス: ${current.parent}」の宣言があるか、確かめてください`,
        );
      }
      if (chain.includes(parent)) return fail(declared.line, `クラス ${declared.name} の継承が、輪になっています`);
      chain.push(parent);
      current = parent;
    }
    return chain;
  }

  /** メンバ変数を、親から引き継いだ分も含めて探す */
  private findField(declared: ClassDecl | null | undefined, name: string): ClassDecl["fields"][number] | undefined {
    if (!declared) return undefined;
    for (const owner of this.chainOf(declared)) {
      const field = owner.fields.find((f) => f.name === name);
      if (field) return field;
    }
    return undefined;
  }

  /** メソッドを、自分 → 親 → そのまた親 … の順に探す（最初に見つかったもの。子クラスの上書きが先に見つかる） */
  private findMethod(declared: ClassDecl | null | undefined, name: string): Procedure | undefined {
    if (!declared) return undefined;
    for (const owner of this.chainOf(declared)) {
      const method = owner.methods.find((m) => m.name === name);
      if (method) return method;
    }
    return undefined;
  }

  /** クラスの親（なければ undefined） */
  private parentOf(declared: ClassDecl | null | undefined): ClassDecl | undefined {
    return declared?.parent !== undefined ? this.classes.get(declared.parent) : undefined;
  }

  /** いちばん近い「コンストラクタのあるクラス」のコンストラクタ（自分 → 親 … の順。なければ undefined） */
  private findCtor(declared: ClassDecl | null | undefined): Procedure | undefined {
    if (!declared) return undefined;
    return this.chainOf(declared).find((owner) => owner.ctor !== null)?.ctor ?? undefined;
  }

  /** 手続・関数と、すべてのクラスのメソッド・コンストラクタを、1つの並びにして返す */
  private allProcedures(): Procedure[] {
    const inClasses = this.program.classes.flatMap((c) => [...(c.ctor ? [c.ctor] : []), ...c.methods]);
    return [...this.program.procedures, ...inClasses];
  }

  /**
   * 文の並びの中で宣言されている変数（「大域:」でないもの）と引数を集める。
   * 擬似言語では、if の中で宣言した変数も、その手続・関数の終わりまで使えるので、入れ子の中まで集めます。
   */
  private collectLocals(body: Stmt[], params: { name: string; type: TypeRef }[]): Map<string, TypeRef> {
    const locals = new Map<string, TypeRef>();
    for (const param of params) locals.set(param.name, param.type);
    someStmt(body, (stmt) => {
      if (stmt.kind === "decl" && !stmt.global) for (const item of stmt.items) locals.set(item.name, stmt.type);
      return false;
    });
    return locals;
  }

  // ---------------------------------------------------------------
  // 行を書く・説明を残す
  // ---------------------------------------------------------------

  /** Python の行を1つ書く（indent は字下げの段数。1段は半角スペース4つ＝Python の標準の書き方） */
  private line(indent: number, text: string, src: number): void {
    this.out.push({ text: "    ".repeat(indent) + text, src });
    this.codeLines += 1;
  }

  /** 空行を、末尾にちょうど count 行にする（プログラムの先頭には入れない） */
  private blank(count: number): void {
    if (this.out.length === 0) return;
    let have = 0;
    while (have < this.out.length && this.out[this.out.length - 1 - have].text === "") have += 1;
    for (let i = have; i < count; i += 1) this.out.push({ text: "", src: 0 });
  }

  /** 画面に出す説明を1つ残す（同じ文は1回だけ） */
  private note(text: string): void {
    if (!this.notes.includes(text)) this.notes.push(text);
  }

  /**
   * 擬似言語の line 行目のすぐ上に続いている注釈（// の行）を、Python の # の行として写す。
   * 木（AST）には注釈が残っていないので、もとの文字列の行を見て写します。
   * プログラムの説明が Python の側にも残っているほうが、見比べやすいためです。
   */
  private comments(indent: number, line: number): void {
    const found: number[] = [];
    for (let n = line - 1; n >= 1; n -= 1) {
      const text = (this.sourceLines[n - 1] ?? "").trim();
      if (!text.startsWith("//") || this.usedComments.has(n)) break;
      found.unshift(n);
    }
    for (const n of found) {
      this.usedComments.add(n);
      const body = this.sourceLines[n - 1].trim().replace(/^\/\/+\s*/, "");
      this.out.push({ text: `${"    ".repeat(indent)}# ${body}`.trimEnd(), src: n });
    }
  }

  /** 利用者が付けた名前を、Python で使える名前にする（RESERVED を参照） */
  private name(name: string): string {
    if (!RESERVED.has(name)) return name;
    this.note(`「${name}」は、Python では特別な意味をもつ名前なので、「${name}_」に変えました。`);
    return `${name}_`;
  }

  // ---------------------------------------------------------------
  // 変数と型
  // ---------------------------------------------------------------

  /**
   * 変数の名前が何を指すかを調べる。探す順は、実行エンジン（interpreter.ts の findVariable）と同じで、
   * 「その中で宣言した変数・引数 → （メソッドの中なら）自分のメンバ変数 → 大域変数」です。
   *
   * @returns where は見つかった場所、type は宣言された型
   */
  private resolve(name: string, scope: Scope, line: number): { where: "local" | "field" | "global"; type: TypeRef } {
    const local = scope.locals.get(name);
    if (local) return { where: "local", type: local };
    const field = this.findField(scope.self, name);
    if (field) return { where: "field", type: field.type };
    const global = this.globals.get(name);
    if (global) return { where: "global", type: global };
    if (this.topLocals.has(name)) {
      return fail(
        line,
        `変数 ${name} は、手続・関数の外で宣言されているので、手続・関数の中からは使えません。どの手続・関数からも使うには「大域:」を付けて宣言します`,
      );
    }
    return fail(line, `変数 ${name} が宣言されていません。使う前に「整数型: ${name}」のように宣言してください`);
  }

  /** 変数を、Python の式にする（メンバ変数なら self. を付ける） */
  private varCode(name: string, scope: Scope, line: number): string {
    const found = this.resolve(name, scope, line);
    if (found.where !== "field") return this.name(name);
    this.note("メソッドの中で名前だけで書いたメンバ変数は、Python では「self.名前」と書きます。");
    return `self.${this.name(name)}`;
  }

  /** 型（宣言）から、クラスの宣言を返す（クラスの型でなければ undefined） */
  private classOfType(type: PyType): ClassDecl | undefined {
    return type.kind === "instance" ? this.classes.get(type.className) : undefined;
  }

  /**
   * 式の型を、計算せずに求める（ファイルの先頭の「型を調べる理由」）。
   * 分からないときは unknown を返します（訳すのをやめる理由にはしません）。
   */
  private typeOf(expr: Expr, scope: Scope): PyType {
    switch (expr.kind) {
      case "num":
        return Number.isInteger(expr.value) ? INT : REAL;
      case "str":
        return STR;
      case "bool":
        return BOOL;
      case "undef":
        return { kind: "none" };
      case "var":
        return toPyType(this.resolve(expr.name, scope, expr.line).type);
      case "index": {
        let type = this.typeOf(expr.target, scope);
        for (let i = 0; i < expr.indices.length; i += 1) type = type.kind === "array" ? type.element : UNKNOWN;
        return type;
      }
      case "member": {
        const field = this.findField(this.classOfType(this.typeOf(expr.target, scope)), expr.name);
        return field ? toPyType(field.type) : UNKNOWN;
      }
      case "methodCall": {
        // 変数の型が親クラスでも、入っているのは子クラスのインスタンスかもしれない（上書きされたメソッドが動く）。
        // 上書きしても戻り値の型は同じ、という前提で、宣言された型のクラスから探す
        const method = this.findMethod(this.classOfType(this.typeOf(expr.target, scope)), expr.name);
        return method?.returnType ? toPyType(method.returnType) : UNKNOWN;
      }
      case "superCall": {
        const method = expr.method === null ? undefined : this.findMethod(this.parentOf(scope.self), expr.method);
        return method?.returnType ? toPyType(method.returnType) : UNKNOWN;
      }
      case "call": {
        const procedure = this.findMethod(scope.self, expr.name) ?? this.procedures.get(expr.name);
        if (procedure) return procedure.returnType ? toPyType(procedure.returnType) : UNKNOWN;
        if (this.classes.has(expr.name)) return { kind: "instance", className: expr.name };
        if (expr.name === "int" || expr.name === "toInt") return INT;
        if (expr.name === "str" || expr.name === "substr") return STR;
        if (expr.name === "isDigit") return BOOL;
        if (BUILTINS.has(expr.name)) {
          // max・min・abs：引数がすべて整数なら整数
          return expr.args.every((arg) => this.typeOf(arg, scope).kind === "int") ? INT : REAL;
        }
        return UNKNOWN;
      }
      case "unary":
        return expr.op === "not" ? BOOL : this.typeOf(expr.operand, scope);
      case "binary": {
        const op = expr.op;
        if (op === "and" || op === "or" || Object.prototype.hasOwnProperty.call(COMPARE_OPS, op)) return BOOL;
        if (op === "quot" || op === "∧" || op === "∨" || op === "<<" || op === ">>") return INT;
        if (op === "÷") return REAL;
        const left = this.typeOf(expr.left, scope).kind;
        const right = this.typeOf(expr.right, scope).kind;
        if (op === "pow") {
          // 整数の「0 以上の整数の定数」乗は整数。それ以外（2 の −1 乗 ＝ 0.5 など）は、実数になることがある
          const wholePower = expr.right.kind === "num" && Number.isInteger(expr.right.value) && expr.right.value >= 0;
          return left === "int" && wholePower ? INT : REAL;
        }
        if (op === "+" && (left === "str" || right === "str")) return STR;
        if (left === "int" && right === "int") return INT;
        if (left === "unknown" || right === "unknown") return UNKNOWN;
        return REAL;
      }
      case "isUndef":
        return BOOL;
      case "length":
        return INT;
      case "charAt":
        return STR;
      case "arrayLit":
        return { kind: "array", element: expr.elements.length > 0 ? this.typeOf(expr.elements[0], scope) : UNKNOWN };
      case "arrayFill":
        return { kind: "array", element: this.typeOf(expr.value, scope) };
      case "arrayFill2":
        return { kind: "array", element: { kind: "array", element: this.typeOf(expr.value, scope) } };
      default:
        return UNKNOWN;
    }
  }

  // ---------------------------------------------------------------
  // 式
  // ---------------------------------------------------------------

  /** 式を Python にして、結びつきが min より弱ければ、かっこで囲む */
  private wrap(expr: Expr, scope: Scope, min: number): string {
    const piece = this.expr(expr, scope);
    return piece.prec < min ? `(${piece.code})` : piece.code;
  }

  /**
   * 式を Python にする。値を入れる先（target）が整数型で、式が「÷」などの実数の式なら、int( ) で囲む。
   *
   * 擬似言語（このアプリのエンジン）は、8 ÷ 2 の結果 4 を、そのまま整数型の変数に入れられます。
   * Python の 8 / 2 は 4.0（float）になり、そのままだとリストの要素番号に使えず、出力も「4.0」になるためです。
   */
  private coerce(expr: Expr, target: PyType | null, scope: Scope): string {
    const code = this.expr(expr, scope).code;
    if (target?.kind !== "int" || this.typeOf(expr, scope).kind !== "real") return code;
    this.note("「÷」の結果を整数型の変数に入れるところは、int( ) で整数にしました（Python の / の結果は、割り切れても 4.0 のような実数になるため）。");
    return `int(${code})`;
  }

  /**
   * 「式 + delta」を Python にする（要素番号から 1 を引く・range の終わりに 1 を足す、に使う）。
   * i + 1 から 1 を引くなら i、数の 3 から 1 を引くなら 2 のように、その場で計算できる分はまとめます。
   * data[i + 1 - 1] と書くより data[i] のほうが読みやすいためです。
   */
  private offset(expr: Expr, scope: Scope, delta: number): Piece {
    if (expr.kind === "num" && Number.isInteger(expr.value)) return pyNumber(expr.value + delta);
    if (
      expr.kind === "binary" &&
      (expr.op === "+" || expr.op === "-") &&
      expr.right.kind === "num" &&
      Number.isInteger(expr.right.value) &&
      this.typeOf(expr.left, scope).kind === "int"
    ) {
      return this.offset(expr.left, scope, expr.op === "+" ? delta + expr.right.value : delta - expr.right.value);
    }
    // 実数の式（n ÷ 2 など）を要素番号に使っているときは、整数に直してから使う（coerce と同じ理由）
    const base: Piece = this.typeOf(expr, scope).kind === "real" ? atom(this.coerce(expr, INT, scope)) : this.expr(expr, scope);
    if (delta === 0) return base;
    const left = base.prec < PREC.ADD ? `(${base.code})` : base.code;
    return { code: `${left} ${delta > 0 ? "+" : "-"} ${Math.abs(delta)}`, prec: PREC.ADD };
  }

  /** 引数の並びを Python にする（params が分かるときは、整数型の引数に実数の式を渡すところを int( ) で囲む） */
  private args(args: Expr[], params: { type: TypeRef }[] | null, scope: Scope): string {
    return args.map((arg, i) => this.coerce(arg, params?.[i] ? toPyType(params[i].type) : null, scope)).join(", ");
  }

  /** 値を、文字列としてつなげる・出力するための Python の式にする（整数と文字列はそのまま、それ以外は to_text を通す） */
  private useToText(code: string): string {
    this.needToText = true;
    this.note(
      `整数と文字列のほかの値（実数・true/false・配列・未定義など）は、先頭の補助の関数 ${TO_TEXT}( ) を通して、擬似言語と同じ形で出力します（Python の print は True や [1, 2, 3] と出力するため）。`,
    );
    return `${TO_TEXT}(${code})`;
  }

  /**
   * 式の値を、print にそのまま渡してよいか（to_text を通さなくても、擬似言語と同じ形で出力されるか）。
   * 整数か文字列で、しかも「未定義かもしれない変数」（maybeNone）でないときだけ、そのまま渡せます。
   */
  private isPlain(expr: Expr, scope: Scope): boolean {
    const kind = this.typeOf(expr, scope).kind;
    if (kind !== "int" && kind !== "str") return false;
    if (expr.kind === "var" || expr.kind === "member") return !this.maybeNone.has(expr.name);
    return true;
  }

  /** 配列の要素を、print にそのまま渡してよいか（要素の型が整数か文字列か） */
  private isPlainElement(array: Expr, scope: Scope): boolean {
    const type = this.typeOf(array, scope);
    return type.kind === "array" && (type.element.kind === "int" || type.element.kind === "str");
  }

  /**
   * 式を Python にする。式の種類（kind）ごとに書き方を決めます。
   *
   * @returns Python の式と、その結びつきの強さ
   */
  private expr(expr: Expr, scope: Scope): Piece {
    switch (expr.kind) {
      case "num":
        return pyNumber(expr.value);
      case "str":
        return atom(pyString(expr.value));
      case "bool":
        return atom(expr.value ? "True" : "False");
      case "undef":
        this.note("擬似言語の「未定義」は、Python では None と書きます。");
        return atom("None");
      case "var":
        return atom(this.varCode(expr.name, scope, expr.line));

      case "index": {
        // data[i]、m[i, j]：Python のリストは 0 から数えるので、要素番号が 1 から始まる設定では 1 を引く
        let code = this.wrap(expr.target, scope, PREC.ATOM);
        for (const index of expr.indices) code += `[${this.offset(index, scope, -this.options.arrayBase).code}]`;
        if (this.options.arrayBase === 1) {
          this.note(
            "擬似言語の配列の要素番号は 1 から、Python のリストは 0 から始まるので、要素番号から 1 を引いています（data[i] → data[i - 1]）。繰返しの変数の値は、擬似言語と同じ 1, 2, 3 … のままです。",
          );
        }
        return atom(code);
      }

      case "member":
        return atom(`${this.wrap(expr.target, scope, PREC.ATOM)}.${this.name(expr.name)}`);

      case "methodCall": {
        const method = this.findMethod(this.classOfType(this.typeOf(expr.target, scope)), expr.name);
        const args = this.args(expr.args, method?.params ?? null, scope);
        return atom(`${this.wrap(expr.target, scope, PREC.ATOM)}.${this.name(expr.name)}(${args})`);
      }

      case "superCall": {
        // super.名前(引数) → super().名前(引数)。Python の super() も、「このメソッドが書かれているクラス」の親を指す
        if (expr.method === null) {
          // super(引数)（親のコンストラクタ）は、コンストラクタの最初の行にあるときだけ、classDecl が訳す
          return fail(expr.line, "super(…)（親クラスのコンストラクタの呼出し）は、コンストラクタの最初の行に書いた形だけ、Python に訳せます");
        }
        const method = this.findMethod(this.parentOf(scope.self), expr.method);
        this.note("親クラスのメソッドを呼ぶ「super.名前(…)」は、Python では「super().名前(…)」と書きます。");
        return atom(`super().${this.name(expr.method)}(${this.args(expr.args, method?.params ?? null, scope)})`);
      }

      case "spread":
        return fail(expr.line, "「の全ての要素」は、「〜 の全ての要素を出力する」の形でだけ使えます");

      case "call":
        return this.call(expr, scope);

      case "unary": {
        if (expr.op === "+") return this.expr(expr.operand, scope);
        if (expr.op === "not") return { code: `not ${this.wrap(expr.operand, scope, PREC.NOT)}`, prec: PREC.NOT };
        return { code: `-${this.wrap(expr.operand, scope, PREC.UNARY + 1)}`, prec: PREC.UNARY };
      }

      case "binary":
        return this.binary(expr, scope);

      case "isUndef": {
        this.note("擬似言語の「未定義」は、Python では None と書きます。");
        const operand = this.wrap(expr.operand, scope, PREC.COMPARE + 1);
        return { code: `${operand} is ${expr.negate ? "not " : ""}None`, prec: PREC.COMPARE };
      }

      case "length": {
        // 要素数・行数・文字数は、どれも len( )。列数は「1行目の要素数」
        if (expr.what !== "列数") return atom(`len(${this.expr(expr.target, scope).code})`);
        return atom(`len(${this.wrap(expr.target, scope, PREC.ATOM)}[0])`);
      }

      case "charAt": {
        // 「s の i 文字目の文字」：文字は、配列の設定に関係なく 1 文字目から数える。Python は 0 から数えるので 1 を引く
        this.note("「s の i 文字目の文字」は、s[i - 1] にしました（Python は、文字を 0 番目から数えるため）。");
        return atom(`${this.wrap(expr.target, scope, PREC.ATOM)}[${this.offset(expr.position, scope, -1).code}]`);
      }

      case "arrayLit":
        return atom(`[${expr.elements.map((element) => this.expr(element, scope).code).join(", ")}]`);

      case "arrayFill": {
        // {n個の 0} → [0] * n。並べる値が配列のときは、要素ごとに別の配列にする（同じ配列を使い回すと、
        // 1つを書き換えたときに全部が変わってしまう。エンジンも要素ごとに複製している：interpreter.ts の fill）
        const value = this.expr(expr.value, scope).code;
        const valueType = this.typeOf(expr.value, scope);
        const isLiteral = expr.value.kind === "arrayLit" || expr.value.kind === "arrayFill" || expr.value.kind === "arrayFill2";
        if (isLiteral) return atom(`[${value} for _ in range(${this.coerce(expr.count, INT, scope)})]`);
        if (valueType.kind === "array") {
          if (valueType.element.kind === "array") {
            fail(expr.line, "二次元配列を並べて配列を作る書き方は、まだ Python に訳せません");
          }
          return atom(`[list(${value}) for _ in range(${this.coerce(expr.count, INT, scope)})]`);
        }
        return { code: `[${value}] * ${this.intOperand(expr.count, scope)}`, prec: PREC.MUL };
      }

      case "arrayFill2": {
        // {n行m列の 0} → [[0] * m for _ in range(n)]（行ごとに別のリストを作る）
        if (this.typeOf(expr.value, scope).kind === "array") {
          fail(expr.line, "配列を並べて二次元配列を作る書き方は、まだ Python に訳せません");
        }
        const row = `[${this.expr(expr.value, scope).code}] * ${this.intOperand(expr.cols, scope)}`;
        return atom(`[${row} for _ in range(${this.coerce(expr.rows, INT, scope)})]`);
      }

      default: {
        // この翻訳がまだ知らない種類の式（実行エンジンに、あとから足された書き方）
        const unknown = expr as { kind: string; line: number };
        return fail(unknown.line, "この書き方は、まだ Python に訳せません");
      }
    }
  }

  /** 「[0] * n」の n のような、掛け算の右に置く整数の式を作る */
  private intOperand(expr: Expr, scope: Scope): string {
    if (this.typeOf(expr, scope).kind === "real") return this.coerce(expr, INT, scope);
    return this.wrap(expr, scope, PREC.MUL + 1);
  }

  /**
   * 手続・関数の呼出しを Python にする。名前を探す順は、エンジン（interpreter.ts の callProcedure）と同じ。
   *   1. メソッドの中なら、同じクラスのメソッド → self.名前(…)
   *   2. ○ で書かれた手続・関数
   *   3. クラスの名前（インスタンスを作る）
   *   4. はじめから用意してある関数（max・min・abs・int・str）
   */
  private call(expr: Extract<Expr, { kind: "call" }>, scope: Scope): Piece {
    const method = this.findMethod(scope.self, expr.name);
    if (method) return atom(`self.${this.name(expr.name)}(${this.args(expr.args, method.params, scope)})`);
    const procedure = this.procedures.get(expr.name);
    if (procedure) return atom(`${this.name(expr.name)}(${this.args(expr.args, procedure.params, scope)})`);
    const declared = this.classes.get(expr.name);
    if (declared) return atom(`${this.name(expr.name)}(${this.args(expr.args, this.findCtor(declared)?.params ?? null, scope)})`);
    if (expr.name === "str" && expr.args.length === 1 && this.typeOf(expr.args[0], scope).kind !== "int") {
      // 整数でない数の str は、擬似言語と同じ形（0.5、4 など）にするために to_text を通す
      return atom(this.useToText(this.expr(expr.args[0], scope).code));
    }
    if (expr.name === "toInt" && expr.args.length === 1) return atom(`int(${this.expr(expr.args[0], scope).code})`);
    if (expr.name === "isDigit" && expr.args.length === 1) {
      // Python の isdigit() は、全角の数字なども true にするので、isascii()（半角の文字だけか）と組にして、エンジンと同じ判定にする
      const text = this.wrap(expr.args[0], scope, PREC.ATOM);
      return { code: `${text}.isascii() and ${text}.isdigit()`, prec: PREC.AND };
    }
    if (expr.name === "substr" && expr.args.length === 3) {
      // substr(s, i, k)：i 文字目から k 文字 → s[i - 1:i - 1 + k]（文字は、配列の設定に関係なく 1 文字目から数える）
      const [text, start, count] = expr.args;
      this.note("substr(s, i, k)（i 文字目から k 文字）は、s[i - 1:i - 1 + k] にしました（Python は、文字を 0 番目から数え、終わりの位置は含まないため）。");
      const from = this.offset(start, scope, -1);
      const bothNumbers = start.kind === "num" && count.kind === "num" && Number.isInteger(start.value) && Number.isInteger(count.value);
      const to = bothNumbers
        ? String((start as { value: number }).value - 1 + (count as { value: number }).value)
        : from.code === "0"
          ? this.expr(count, scope).code
          : `${from.code} + ${this.wrap(count, scope, PREC.ADD + 1)}`;
      return atom(`${this.wrap(text, scope, PREC.ATOM)}[${from.code}:${to}]`);
    }
    if (BUILTINS.has(expr.name)) return atom(`${expr.name}(${this.args(expr.args, null, scope)})`);
    return fail(
      expr.line,
      `手続・関数 ${expr.name} が見つかりません。「○${expr.name}(…)」の宣言があるか、名前の打ちまちがいがないか、確かめてください`,
    );
  }

  /** 二項演算（a + b、a ≦ b、a and b など）を Python にする */
  private binary(expr: Extract<Expr, { kind: "binary" }>, scope: Scope): Piece {
    const op = expr.op;
    /** 左から順に計算する演算子の、ふつうの組み立て（右は、同じ強さなら、かっこで囲む） */
    const infix = (symbol: string, prec: number): Piece => ({
      code: `${this.wrap(expr.left, scope, prec)} ${symbol} ${this.wrap(expr.right, scope, prec + 1)}`,
      prec,
    });

    if (op === "and") return infix("and", PREC.AND);
    if (op === "or") return infix("or", PREC.OR);

    if (op === "=" || op === "≠" || op === "<" || op === "≦" || op === ">" || op === "≧") {
      // Python は a < b < c を「a < b かつ b < c」と読むので、比較の中の比較は、必ずかっこで囲む（両側とも prec + 1）
      const left = this.wrap(expr.left, scope, PREC.COMPARE + 1);
      const right = this.wrap(expr.right, scope, PREC.COMPARE + 1);
      let symbol = COMPARE_OPS[op];
      if (op === "=" || op === "≠") {
        const leftType = this.typeOf(expr.left, scope).kind;
        const rightType = this.typeOf(expr.right, scope).kind;
        // 未定義との比較は「is None」。配列どうしは、中身ではなく「同じ配列か」を比べる決まり（エンジン）なので「is」
        if (leftType === "none" || rightType === "none" || leftType === "array" || rightType === "array") {
          symbol = op === "=" ? "is" : "is not";
        }
      }
      return { code: `${left} ${symbol} ${right}`, prec: PREC.COMPARE };
    }

    if (op === "+") {
      const leftType = this.typeOf(expr.left, scope).kind;
      const rightType = this.typeOf(expr.right, scope).kind;
      if (leftType === "str" || rightType === "str") {
        // 文字列の連結：擬似言語は「文字列 + 数」をそのままつなげるが、Python はエラーになるので、数を文字列にする
        const part = (side: Expr, type: string, min: number): string => {
          if (type === "str") return this.wrap(side, scope, min);
          if (type === "int") {
            this.note("文字列に数をつなげるところは、str( ) で数を文字列にしました（Python は、文字列と数を + でつなげられないため）。");
            return `str(${this.expr(side, scope).code})`;
          }
          return this.useToText(this.expr(side, scope).code);
        };
        return {
          code: `${part(expr.left, leftType, PREC.ADD)} + ${part(expr.right, rightType, PREC.ADD + 1)}`,
          prec: PREC.ADD,
        };
      }
      return infix("+", PREC.ADD);
    }
    if (op === "-") return infix("-", PREC.ADD);
    if (op === "×") return infix("*", PREC.MUL);
    if (op === "÷") return infix("/", PREC.MUL);

    if (op === "quot") {
      this.note(
        "「a ÷ b の商」は、int(a / b) にしました（小数点以下を切り捨てる）。Python の a // b は、負の数のときに小さいほうへ切り下げるので（-7 // 2 は -4）、擬似言語の結果（-3）と変わってしまうためです。",
      );
      return atom(`int(${this.wrap(expr.left, scope, PREC.MUL)} / ${this.wrap(expr.right, scope, PREC.MUL + 1)})`);
    }
    if (op === "mod") {
      this.needRemainder = true;
      this.note(
        `mod（余り）は、先頭の補助の関数 ${REMAINDER}(a, b) にしました。Python の a % b は、負の数のときに擬似言語と結果が違うためです（どちらも 0 以上なら、a % b と同じ値です）。`,
      );
      return atom(`${REMAINDER}(${this.expr(expr.left, scope).code}, ${this.expr(expr.right, scope).code})`);
    }
    if (op === "pow") {
      // 累乗「a の b 乗」→ a ** b。** は単項の − より先に計算されるので、左が −2 のような式なら、かっこで囲む
      return {
        code: `${this.wrap(expr.left, scope, PREC.ATOM)} ** ${this.wrap(expr.right, scope, PREC.UNARY)}`,
        prec: PREC.POWER,
      };
    }
    if (op === "∧") return infix("&", PREC.BIT_AND);
    if (op === "∨") return infix("|", PREC.BIT_OR);
    if (op === "<<") return infix("<<", PREC.SHIFT);
    if (op === ">>") return infix(">>", PREC.SHIFT);
    return fail(expr.line, "この演算子は、まだ Python に訳せません");
  }

  // ---------------------------------------------------------------
  // 文
  // ---------------------------------------------------------------

  /**
   * 文の並びを Python にする。1行も書かなかったときは、Python の決まりに合わせて pass（何もしない文）を補う。
   *
   * @param direct 手続・関数の中身（または主プログラム）のいちばん外側の並びなら true（decl の canSkipNone で使う）
   */
  private block(stmts: Stmt[], scope: Scope, indent: number, direct: boolean): void {
    const before = this.codeLines;
    stmts.forEach((stmt, i) => this.stmt(stmt, scope, indent, direct ? stmts.slice(i + 1) : null));
    if (this.codeLines === before) this.line(indent, "pass", 0);
  }

  /**
   * 初期値のない宣言（整数型: i）で、「i = None」を書かなくてよいか。
   *
   * 擬似言語では、宣言しただけの変数は「未定義」です。Python では、代入していない変数を読むとエラーになるので、
   * 忠実に訳すなら「i = None」が要ります。ただ、ほとんどの変数は、読む前に値が入るので、
   * 毎回 None を入れる行を書くと、Python が読みにくくなります。
   * そこで、「値を入れる前に読まれることは、どの道筋でもない」と言えるときだけ、None の行を省きます
   * （調べ方は walk.ts の readsBeforeAssigned）。
   *
   * @param name 変数の名前
   * @param laterInits 同じ宣言の行で、あとに書かれた変数の初期値（整数型: a, b ← a + 1 の a + 1）
   * @param following 宣言のあとに続く文（いちばん外側の並びにある宣言のときだけ。それ以外は null）
   */
  private canSkipNone(name: string, laterInits: Expr[], following: Stmt[] | null): boolean {
    if (following === null) return false; // if や繰返しの中の宣言は、あとの流れを追いきれないので、省かない
    if (laterInits.some((init) => mentionsVar(init, name))) return false;
    return !readsBeforeAssigned(following, name);
  }

  /**
   * 文を1つ、Python にする。
   *
   * @param stmt 訳す文
   * @param scope 変数の名前を探す範囲
   * @param indent 字下げの段数
   * @param following この文のあとに続く文（いちばん外側の並びのときだけ。canSkipNone で使う）
   */
  private stmt(stmt: Stmt, scope: Scope, indent: number, following: Stmt[] | null): void {
    this.comments(indent, stmt.line);
    switch (stmt.kind) {
      case "decl": {
        const type = toPyType(stmt.type);
        stmt.items.forEach((item, i) => {
          const target = stmt.global ? this.name(item.name) : this.varCode(item.name, scope, stmt.line);
          if (item.init) {
            this.line(indent, `${target} = ${this.coerce(item.init, type, scope)}`, stmt.line);
            return;
          }
          const laterInits = stmt.items.slice(i + 1).flatMap((later) => (later.init ? [later.init] : []));
          // 大域変数は、どの手続から読まれるか分からないので、いつも None を入れておく
          if (!stmt.global && this.canSkipNone(item.name, laterInits, following)) {
            this.note("Python には型の宣言がないので、初期値のない宣言（整数型: i など）は、行そのものを書いていません。");
          } else {
            this.note("値を入れる前に読まれるかもしれない変数には、None（未定義）を入れています。");
            this.maybeNone.add(item.name); // 未定義のまま出力されるかもしれないので、出力のときは to_text を通す
            this.line(indent, `${target} = None`, stmt.line);
          }
        });
        return;
      }

      case "assign": {
        const target = this.expr(stmt.target, scope).code;
        this.line(indent, `${target} = ${this.coerce(stmt.value, this.typeOf(stmt.target, scope), scope)}`, stmt.line);
        return;
      }

      case "call":
        this.line(indent, this.expr(stmt.expr, scope).code, stmt.line);
        return;

      case "if": {
        stmt.branches.forEach((branch, i) => {
          if (i > 0) this.comments(indent, branch.line);
          this.line(indent, `${i === 0 ? "if" : "elif"} ${this.expr(branch.cond, scope).code}:`, branch.line);
          this.block(branch.body, scope, indent + 1, false);
        });
        if (stmt.elseBody) {
          this.line(indent, "else:", 0);
          this.block(stmt.elseBody, scope, indent + 1, false);
        }
        return;
      }

      case "while":
        this.line(indent, `while ${this.expr(stmt.cond, scope).code}:`, stmt.line);
        this.block(stmt.body, scope, indent + 1, false);
        return;

      case "doWhile": {
        // 後判定の繰返し：Python には do 〜 while がないので、「ずっと繰り返す」の最後で、条件が偽なら抜ける
        this.note("do 〜 while（後判定の繰返し）は Python にないので、「while True:」の最後に「if not 条件: break」を置く形にしました。");
        this.line(indent, "while True:", stmt.line);
        this.block(stmt.body, scope, indent + 1, false);
        this.line(indent + 1, `if not ${this.wrap(stmt.cond, scope, PREC.NOT)}:`, stmt.condLine);
        this.line(indent + 2, "break", stmt.condLine);
        return;
      }

      case "for":
        this.forStmt(stmt, scope, indent);
        return;

      case "return": {
        if (scope.top) {
          fail(stmt.line, "手続・関数の外に書いた return は、Python に訳せません（Python では、関数の外に return を書けないため）");
        }
        const type = scope.returnType ? toPyType(scope.returnType) : null;
        this.line(indent, stmt.value ? `return ${this.coerce(stmt.value, type, scope)}` : "return", stmt.line);
        return;
      }

      case "break":
        this.line(indent, "break", stmt.line);
        return;

      case "output": {
        // 「tmp の全ての要素を出力する」だけの文は、要素を1つずつ出力する for にする
        // （print(*tmp, sep="\n") だと、配列が空のときに空行が1つ出てしまい、何も出力しないエンジンと変わるため）
        const spreads = stmt.items.filter((item) => item.kind === "spread");
        if (stmt.mode === "each" && spreads.length === stmt.items.length) {
          for (const item of spreads) {
            const plain = this.isPlainElement(item.target, scope);
            this.line(indent, `for element in ${this.expr(item.target, scope).code}:`, stmt.line);
            this.line(indent + 1, `print(${plain ? "element" : this.useToText("element")})`, stmt.line);
          }
          return;
        }
        // 整数と文字列は、print がそのまま同じ形で出力する。それ以外は to_text を通す（prelude.ts）
        const items = stmt.items.map((item) => {
          if (item.kind === "spread") {
            // ほかの値と並べるときは、*配列 で、要素を1つずつの値にばらして print に渡す
            const array = this.expr(item.target, scope).code;
            if (this.isPlainElement(item.target, scope)) return `*${this.wrap(item.target, scope, PREC.BIT_OR)}`;
            this.useToText("");
            return `*map(${TO_TEXT}, ${array})`;
          }
          const code = this.expr(item, scope).code;
          return this.isPlain(item, scope) ? code : this.useToText(code);
        });
        // 値が複数のとき："each" は1つずつ別の行に、"comma" はコンマで、"concat" はすき間なくつなげて出力する。
        // print の sep（値のあいだに入れる文字）で書き分ける。1つの print にまとめるのは、エンジンと同じく、
        // 全部の値を計算し終えてから出力するため
        const single = items.length === 1 && spreads.length === 0;
        if (this.program.lineOutput) {
          // 「改行を出力する」があるプログラムは、改行するまで同じ行につなげる（エンジンの pendingLine と同じ）。
          // end="" は「print のあとに改行しない」、sep="" は「値のあいだに何も入れない」という指定
          const lineSep = stmt.mode === "comma" ? '","' : '""';
          this.line(indent, single ? `print(${items[0]}, end="")` : `print(${items.join(", ")}, sep=${lineSep}, end="")`, stmt.line);
          return;
        }
        const sep = stmt.mode === "each" ? '"\\n"' : stmt.mode === "comma" ? '","' : '""';
        this.line(indent, single ? `print(${items[0]})` : `print(${items.join(", ")}, sep=${sep})`, stmt.line);
        return;
      }

      case "outputSpecial":
        // 「改行を出力する」は print()（改行だけ）。「空白を出力する」は、行ごとに出力するプログラムなら改行しない空白、
        // そうでなければ、ほかの出力と同じく1回で1行（2026-12-13 に追加。alg-0252）
        if (stmt.what === "newline") this.line(indent, "print()", stmt.line);
        else this.line(indent, this.program.lineOutput ? 'print(" ", end="")' : 'print(" ")', stmt.line);
        return;

      case "append":
      case "prepend": {
        const targetType = this.typeOf(stmt.target, scope);
        const value = this.coerce(stmt.value, targetType.kind === "array" ? targetType.element : null, scope);
        const target = this.wrap(stmt.target, scope, PREC.ATOM);
        this.line(indent, stmt.kind === "append" ? `${target}.append(${value})` : `${target}.insert(0, ${value})`, stmt.line);
        return;
      }

      case "removeLast":
      case "removeFirst": {
        // pop() は末尾の要素を、pop(0) は先頭の要素を取り除く（後ろの要素は前に詰まる）
        const target = this.wrap(stmt.target, scope, PREC.ATOM);
        this.line(indent, `${target}.pop(${stmt.kind === "removeFirst" ? "0" : ""})`, stmt.line);
        return;
      }

      case "swap": {
        // 「a と b の値を入れ替える」→ a, b = b, a
        // Python は、右側（b, a）を先に全部読んでから、左側へ順に入れるので、作業用の変数が要らない。
        // ただし「i と a[i]」のように、片方がもう片方の要素番号に使われていると、先に i が書き換わって
        // 別の要素に入ってしまう（エンジンは、場所を先に決めてから入れ替える）。この形は訳さない
        for (const [one, other] of [
          [stmt.left, stmt.right],
          [stmt.right, stmt.left],
        ]) {
          if (one.kind === "var" && other.kind !== "var" && mentionsVar(other, one.name)) {
            fail(stmt.line, `入れ替える片方（${one.name}）が、もう片方の要素番号などに使われている形は、Python に訳せません`);
          }
        }
        const left = this.expr(stmt.left, scope).code;
        const right = this.expr(stmt.right, scope).code;
        this.line(indent, `${left}, ${right} = ${right}, ${left}`, stmt.line);
        return;
      }

      default: {
        const unknown = stmt as { line: number };
        fail(unknown.line, "この文は、まだ Python に訳せません");
      }
    }
  }

  /**
   * for 文を Python にする。
   *   range が使えるとき：  for i in range(初め, 終わり + 1, 増分):
   *   使えないとき：        i = 初め
   *                         while i <= 終わり:
   *                             中身
   *                             i += 増分
   * 下の while の形は、エンジンの for の動き（interpreter.ts の executeFor）をそのまま書いたものです。
   */
  private forStmt(stmt: Extract<Stmt, { kind: "for" }>, scope: Scope, indent: number): void {
    const up = stmt.direction === "up";
    if (this.canUseRange(stmt, scope)) {
      // range(a, b) は b を含まないので、終わりの値に 1 を足す（減らすときは 1 を引く）
      const step = (stmt.step as Extract<Expr, { kind: "num" }>).value;
      const parts = [this.expr(stmt.from, scope).code, this.offset(stmt.to, scope, up ? 1 : -1).code];
      if (!up) parts.push(String(-step));
      else if (step !== 1) parts.push(String(step));
      this.note(
        "for (i を a から b まで 1 ずつ増やす) は、for i in range(a, b + 1) にしました。range(a, b) は b の手前までなので、終わりの値に 1 を足しています（減らすときは range(a, b - 1, -1)）。",
      );
      this.line(indent, `for ${this.name(stmt.varName)} in range(${parts.join(", ")}):`, stmt.line);
      this.block(stmt.body, scope, indent + 1, false);
      return;
    }
    this.note(
      "一部の for は、while に書き直しました。繰返しのあとで変数の値を使う・繰返しの途中で終わりの値や変数が変わる・増分が整数の定数でない、などのときは、range では擬似言語と同じ動きにならないためです。",
    );
    const variable = this.varCode(stmt.varName, scope, stmt.line);
    this.line(indent, `${variable} = ${this.expr(stmt.from, scope).code}`, stmt.line);
    const to = this.wrap(stmt.to, scope, PREC.COMPARE + 1);
    this.line(indent, `while ${variable} ${up ? "<=" : ">="} ${to}:`, stmt.line);
    this.block(stmt.body, scope, indent + 1, false);
    this.line(indent + 1, `${variable} ${up ? "+=" : "-="} ${this.expr(stmt.step, scope).code}`, stmt.line);
  }

  /**
   * この for を「for i in range(…)」に訳しても、擬似言語と同じ動きになるか。
   *
   * 擬似言語の for と Python の range には、次の違いがあります。1つでも表に出るなら、while に書き直します。
   *   (1) 繰返しが終わったあとの変数の値：擬似言語は「終わりの値を1回分こえた値」、range は「最後に回した値」
   *       → 変数が、その for の中身でしか読まれていないこと（readsOutsideOwnFor）
   *   (2) 擬似言語は、終わりの値を毎回計算し直す。range は、最初に1回だけ計算する
   *       → 終わりの値の式が、繰返しの中で変わらないこと（stableBound）
   *   (3) 擬似言語は、中身で変数を書き換えると、次の回はその値から進む。range は、書き換えても元の順に進む
   *       → 中身で変数を書き換えていないこと
   *   (4) range は整数だけ。増分は 1 以上の整数の定数であること（0 以下は、エンジンではエラー）
   * また、変数が大域変数やメンバ変数のときは、呼び出した先の手続から読めてしまうので、while にします。
   */
  private canUseRange(stmt: Extract<Stmt, { kind: "for" }>, scope: Scope): boolean {
    const declared = scope.locals.get(stmt.varName);
    if (!declared || declared.shape !== "scalar" || declared.base !== "整数型") return false;
    if (stmt.step.kind !== "num" || !Number.isInteger(stmt.step.value) || stmt.step.value < 1) return false; // (4)
    if (this.typeOf(stmt.from, scope).kind !== "int" || this.typeOf(stmt.to, scope).kind !== "int") return false; // (4)
    if (modifiedNames(stmt.body).has(stmt.varName)) return false; // (3)
    if (readsOutsideOwnFor(scope.body, stmt.varName)) return false; // (1)
    return this.stableBound(stmt.to, stmt, scope); // (2)
  }

  /**
   * for の終わりの値の式が、繰返しの中で変わらないと言えるか（canUseRange の (2)）。
   *
   *   ・式の中に手続・メソッドの呼出しがあれば、言えない（呼ぶたびに結果が変わるかもしれない）
   *   ・式に出てくる変数が、中身で書き換えられていれば、言えない
   *   ・中身に手続・メソッドの呼出しがあるときは、呼んだ先で大域変数や配列が変わるかもしれない。
   *     そのときは、式に出てくる変数が「この手続の中の変数」で、数や文字などの1つの値（呼んだ先からは変えられない）か、
   *     「の要素数」を調べているだけの配列（要素数を変える文が、どの手続にもないとき）であること
   */
  private stableBound(to: Expr, stmt: Extract<Stmt, { kind: "for" }>, scope: Scope): boolean {
    const isUserCall = (e: Expr): boolean =>
      e.kind === "methodCall" ||
      e.kind === "superCall" ||
      (e.kind === "call" && !(BUILTINS.has(e.name) && !this.procedures.has(e.name)));
    if (someExpr(to, (e) => isUserCall(e) || !this.isKnownExpr(e))) return false;
    const modified = modifiedNames(stmt.body);
    const bodyCalls = someExprInStmts(stmt.body, (e) => isUserCall(e) || !this.isKnownExpr(e));

    const check = (e: Expr, underLength: boolean): boolean => {
      if (e.kind === "var") {
        if (modified.has(e.name)) return false;
        if (!bodyCalls) return true;
        const type = scope.locals.get(e.name);
        if (!type) return false;
        if (type.shape === "scalar") return Object.prototype.hasOwnProperty.call(BASE_TYPES, type.base);
        return underLength && !this.proceduresResize;
      }
      if (e.kind === "member") return !bodyCalls && check(e.target, false);
      if (e.kind === "length") return check(e.target, true);
      if (e.kind === "index") return check(e.target, false) && e.indices.every((index) => check(index, false));
      if (e.kind === "unary") return check(e.operand, false);
      if (e.kind === "binary") return check(e.left, false) && check(e.right, false);
      if (e.kind === "call") return e.args.every((arg) => check(arg, false)); // max・min など（ここに来るのは、用意された関数だけ）
      return e.kind === "num" || e.kind === "str" || e.kind === "bool";
    };
    return check(to, false);
  }

  /** この翻訳が知っている種類の式か（知らない式は、何をするか分からないので、「呼出しと同じ」とみなして安全側に倒す） */
  private isKnownExpr(expr: Expr): boolean {
    return [
      "num",
      "str",
      "bool",
      "undef",
      "var",
      "index",
      "member",
      "call",
      "methodCall",
      "superCall",
      "spread",
      "unary",
      "binary",
      "isUndef",
      "length",
      "charAt",
      "arrayLit",
      "arrayFill",
      "arrayFill2",
    ].includes(expr.kind);
  }

  // ---------------------------------------------------------------
  // 手続・関数・クラス
  // ---------------------------------------------------------------

  /**
   * 手続・関数の中で「代入している」大域変数の名前を集める。
   * Python では、関数の中で代入した名前は、その関数の中だけの変数になります。大域変数を書き換えるには、
   * 関数の先頭に「global 名前」と書く必要があります（読むだけ・配列の要素を書き換えるだけなら、不要です）。
   */
  private assignedGlobals(body: Stmt[], scope: Scope): string[] {
    const names: string[] = [];
    const add = (name: string) => {
      const isGlobal = !scope.locals.has(name) && !this.findField(scope.self, name) && this.globals.has(name);
      if (isGlobal && !names.includes(name)) names.push(name);
    };
    someStmt(body, (stmt) => {
      if (stmt.kind === "assign" && stmt.target.kind === "var") add(stmt.target.name);
      else if (stmt.kind === "for") add(stmt.varName);
      else if (stmt.kind === "swap") {
        if (stmt.left.kind === "var") add(stmt.left.name);
        if (stmt.right.kind === "var") add(stmt.right.name);
      } else if (stmt.kind === "decl" && stmt.global) {
        for (const item of stmt.items) if (!names.includes(item.name)) names.push(item.name);
      }
      return false;
    });
    return names;
  }

  /** 手続・関数・メソッドの中身（global の行と、文の並び）を書く */
  private body(stmts: Stmt[], scope: Scope, indent: number): void {
    const globals = this.assignedGlobals(stmts, scope);
    if (globals.length > 0) {
      this.note("手続・関数の中で大域変数に代入するところには、Python の決まりに合わせて「global 名前」の行を足しました。");
      this.line(indent, `global ${globals.map((name) => this.name(name)).join(", ")}`, 0);
    }
    this.block(stmts, scope, indent, true);
  }

  /**
   * 手続・関数（○ の行と中身）を、Python の def にする。
   *
   * @param procedure 手続・関数の宣言
   * @param owner メソッドなら、そのクラス。ふつうの手続・関数なら null
   * @param indent 字下げの段数（メソッドは 1）
   */
  private procedure(procedure: Procedure, owner: ClassDecl | null, indent: number): void {
    this.comments(indent, procedure.line);
    const scope: Scope = {
      locals: this.collectLocals(procedure.body, procedure.params),
      self: owner,
      top: false,
      body: procedure.body,
      returnType: procedure.returnType,
    };
    const params = [...(owner ? ["self"] : []), ...procedure.params.map((param) => this.name(param.name))];
    this.line(indent, `def ${this.name(procedure.name)}(${params.join(", ")}):`, procedure.line);
    this.body(procedure.body, scope, indent + 1);
  }

  /**
   * クラスの宣言を、Python の class にする。
   *
   *   クラス: Counter                    class Counter:
   *     整数型: value ← 0          →         def __init__(self, v):
   *     ○Counter(整数型: v)                      self.value = 0
   *       value ← v                              self.value = v
   *
   * メンバ変数は、__init__（Python のコンストラクタ）の最初で、宣言の順に self.名前 に入れます
   * （初期値がなければ None ＝ 未定義）。そのあとに、擬似言語のコンストラクタの中身を続けます。
   *
   * ■ 継承しているクラス（クラス: Dog（Animal を継承）→ class Dog(Animal):）
   *   エンジンは、インスタンスを作るとき、まず親の分も含めた全部のメンバ変数を用意してから、コンストラクタを
   *   実行します（interpreter.ts の instantiate）。Python では、親のメンバ変数は、親の __init__ の中で作られます。
   *   そこで、子クラスの __init__ は、いつも最初に super().__init__(…) を呼び、そのあとで自分のメンバ変数を用意します。
   *   こうすると、メンバ変数のできる順が「親の分 → 子の分」になり、インスタンスを出力したときの並びもエンジンと同じです。
   *     ・子のコンストラクタの最初の行が super(引数) … そのまま super().__init__(引数) にする
   *     ・子にコンストラクタがない … エンジンは、いちばん近い親のコンストラクタを使う。Python も同じ決まりなので、
   *       子で足したメンバ変数がなければ、__init__ を書かない。あれば、同じ引数を親に渡すだけの __init__ を書く
   *     ・子にコンストラクタがあり、super(引数) を呼ばず、親にもコンストラクタがない … 親のメンバ変数を用意するために、
   *       引数なしの super().__init__() を補う
   *     ・子にコンストラクタがあり、親のコンストラクタを最初の行で呼ばない（呼ばない・途中で呼ぶ）… 訳さない。
   *       エンジンは「親のメンバ変数だけを用意して、親のコンストラクタは実行しない」が、Python では、それを
   *       読みやすい形で書けないため
   */
  private classDecl(declared: ClassDecl): void {
    this.comments(0, declared.line);
    const parent = this.parentOf(declared);
    const header = parent ? `class ${this.name(declared.name)}(${this.name(parent.name)}):` : `class ${this.name(declared.name)}:`;
    this.line(0, header, declared.line);
    const before = this.codeLines;
    const ctor = declared.ctor;

    if (declared.fields.length > 0 || ctor) {
      if (ctor) this.comments(1, ctor.line);
      const parentCtor = this.findCtor(parent);
      // コンストラクタの引数：自分のコンストラクタがあればその引数、なければ、引き継ぐ親のコンストラクタの引数
      const paramNames = (ctor ?? parentCtor)?.params.map((param) => this.name(param.name)) ?? [];
      const scope: Scope = {
        locals: ctor ? this.collectLocals(ctor.body, ctor.params) : new Map(),
        self: declared,
        top: false,
        body: ctor?.body ?? [],
        returnType: null,
      };
      this.line(1, `def __init__(${["self", ...paramNames].join(", ")}):`, ctor ? ctor.line : declared.line);

      // 1. 親クラスがあれば、最初に親の __init__ を呼ぶ（上の「継承しているクラス」）
      let rest = ctor?.body ?? [];
      if (parent) {
        const first = rest[0];
        const note = "継承したクラスの __init__ では、最初に super().__init__(…) を呼んで、親クラスのメンバ変数を用意しています。";
        if (first?.kind === "call" && first.expr.kind === "superCall" && first.expr.method === null) {
          this.comments(2, first.line);
          this.line(2, `super().__init__(${this.args(first.expr.args, parentCtor?.params ?? null, scope)})`, first.line);
          rest = rest.slice(1);
        } else if (!ctor) {
          this.note(note);
          this.line(2, `super().__init__(${paramNames.join(", ")})`, 0);
        } else if (!parentCtor) {
          this.note(note);
          this.line(2, "super().__init__()", 0);
        } else {
          fail(
            ctor.line,
            `クラス ${declared.name} のコンストラクタは、最初の行で super(…) を呼ぶ形にすると、Python に訳せます（親クラスにコンストラクタがあるのに、最初の行で呼んでいないため）`,
          );
        }
      }

      // 2. 自分のメンバ変数。初期値の式からは、大域変数だけが見える（エンジンと同じ）
      const initScope: Scope = { locals: new Map(), self: null, top: false, body: [], returnType: null };
      for (const field of declared.fields) {
        const init = field.init ? this.coerce(field.init, toPyType(field.type), initScope) : "None";
        if (!field.init) this.note("擬似言語の「未定義」は、Python では None と書きます。");
        this.line(2, `self.${this.name(field.name)} = ${init}`, field.line);
      }

      // 3. コンストラクタの中身（super(…) の行は、1 で書いたので除く）
      if (rest.length > 0) this.body(rest, scope, 2);
      if (this.codeLines === before + 1) this.line(2, "pass", 0);
    }
    for (const method of declared.methods) {
      if (this.codeLines > before) this.blank(1);
      this.procedure(method, declared, 1);
    }
    if (this.codeLines === before) this.line(1, "pass", 0);
  }

  /**
   * クラスを、親が先になるように並べ替える（もとの順は、できるだけ保つ）。
   * Python は上から順に実行するので、「class Dog(Animal):」の行より前に、Animal の定義が済んでいる必要があるためです
   * （擬似言語は、子クラスを先に書いてもかまいません）。
   */
  private classesParentFirst(): ClassDecl[] {
    const ordered: ClassDecl[] = [];
    const add = (declared: ClassDecl) => {
      if (ordered.includes(declared)) return;
      const parent = this.parentOf(declared);
      if (parent) add(parent); // 輪になっていないことは、準備のとき（chainOf）に確かめてある
      ordered.push(declared);
    };
    this.program.classes.forEach(add);
    return ordered;
  }

  // ---------------------------------------------------------------
  // 全体
  // ---------------------------------------------------------------

  /**
   * プログラム全体を Python にする。
   * 並べる順は「（補助の関数）→ クラス → 手続・関数 → 手続・関数の外の文」です。
   * Python は上から順に実行するので、呼ぶ前に、クラスと関数の定義が済んでいる必要があるためです
   * （擬似言語は、手続をどこに書いても呼べます）。
   */
  run(): EmitResult {
    for (const declared of this.classesParentFirst()) {
      this.blank(2);
      this.classDecl(declared);
    }
    for (const procedure of this.program.procedures) {
      this.blank(2);
      this.procedure(procedure, null, 0);
    }

    const topScope: Scope = { locals: this.topLocals, self: null, top: true, body: this.program.topLevel, returnType: null };
    const entry = this.options.entry;
    // 最初に呼ぶ手続・関数が決まっているときは、エンジンと同じく「大域:」の宣言だけを実行してから、それを呼ぶ
    const top = entry ? this.program.topLevel.filter((stmt) => stmt.kind === "decl" && stmt.global) : this.program.topLevel;
    if (top.length > 0) {
      this.blank(2);
      top.forEach((stmt, i) => this.stmt(stmt, topScope, 0, top.slice(i + 1)));
    }
    if (entry) this.entryCall(entry);
    else if (!this.program.topLevel.some((stmt) => !(stmt.kind === "decl" && stmt.global))) {
      this.note("手続・関数を呼び出す文がないので、この Python を実行しても、何も出力されません。最後に、呼び出す行（例：print(名前(引数))）を足してください。");
    }

    // 補助の関数を使っていれば、先頭に置く（使ったかどうかは、ここまで書き終えて初めて分かる）
    const header: { text: string; src: number }[] = [];
    const addHelper = (lines: string[]) => {
      for (const text of lines) header.push({ text, src: 0 });
      header.push({ text: "", src: 0 }, { text: "", src: 0 });
    };
    if (this.needRemainder) addHelper(REMAINDER_LINES);
    if (this.needToText) addHelper(TO_TEXT_LINES);
    if (header.length > 0) {
      header.unshift({ text: "# ---- 擬似言語と同じ結果にするための、補助の関数 ----", src: 0 });
      header.push({ text: "# ---- ここから下が、訳したプログラム ----", src: 0 });
    }

    const lines = [...header, ...this.out];
    while (lines.length > 0 && lines[lines.length - 1].text === "") lines.pop();
    return { python: lines.map((l) => l.text).join("\n"), lineMap: lines.map((l) => l.src), notes: this.notes };
  }

  /** 最初に呼ぶ手続・関数（options.entry）を呼び出す行を、最後に足す。関数なら、戻り値を出力する */
  private entryCall(entry: { name: string; args: PseudoValue[] }): void {
    const procedure = this.procedures.get(entry.name);
    if (!procedure) return fail(1, `最初に呼ぶ手続・関数 ${entry.name} が、プログラムにありません`);
    const args = Array.isArray(entry.args) ? entry.args : [];
    const call = `${this.name(procedure.name)}(${args.map((arg) => pyLiteral(arg, procedure.line)).join(", ")})`;
    this.blank(2);
    if (!procedure.returnType) {
      this.note(`最後の行で、手続 ${procedure.name} を、指定された引数で呼び出しています。`);
      this.line(0, call, procedure.line);
      return;
    }
    this.note(`最後の行で、関数 ${procedure.name} を、指定された引数で呼び出して、戻り値を出力しています。`);
    const kind = toPyType(procedure.returnType).kind;
    this.line(0, `print(${kind === "int" || kind === "str" ? call : this.useToText(call)})`, procedure.line);
  }

  /** 注釈と空行のほかに、書き出した行があるか（プログラムが空かどうかの判定に使う） */
  get hasCode(): boolean {
    return this.codeLines > 0;
  }
}

/**
 * プログラムの木（AST）を、Python のプログラムにする。
 *
 * @param program 構文解析の結果（shared/pseudo/parser.ts の parseProgram）
 * @param source もとの擬似言語のプログラム（注釈を写すために使う）
 * @param options 書き出しの設定
 * @returns Python の文字列・行の対応・説明。訳せないときは TranslateFailure を投げます（入口の index.ts が受け止めます）
 */
export function emitPython(program: Program, source: string, options: EmitOptions): EmitResult {
  const emitter = new Emitter(program, source, options);
  const result = emitter.run();
  if (!emitter.hasCode) fail(1, "訳す擬似言語のプログラムがありません");
  return result;
}
