/*
  ================================================================
  Python → 擬似言語の翻訳：変数の世界（スコープ）と、型の推測
  ================================================================
  Python では変数の型を書きませんが、擬似言語では「整数型: i」のように、使う前に型を書いて宣言します。
  そこで、このファイルで、プログラム全体を読んで、変数ごとの型を推測します。

  ■ スコープ（変数の世界）
    スコープとは、変数の名前が通じる範囲のことです。ここでは2種類を扱います。
      ・いちばん外側（関数の外）
      ・関数（def）1つずつ
    Python の決まりでは、関数の中で代入した変数は、その関数だけの変数（ローカル変数）です。
    ただし global と書いた名前は、いちばん外側の変数（大域変数）を指します。
    関数の中で、代入せずに読むだけの名前も、いちばん外側の変数を指します。
    擬似言語では、関数から使う外側の変数は「大域:」を付けて宣言する決まりなので、
    「関数から使われている外側の変数」をここで集めておきます（sharedGlobals）。

  ■ 型の推測のしかた
    変数に入れる値の型を、すべて合わせて（join）決めます。
      ・x = 1 なら整数、x = 2.5 なら実数、両方あれば実数（整数は実数としても扱えるため）
      ・x = "a" と x = 1 のように、文字列と数を両方入れていたら、擬似言語では1つの型にできないので「訳せません」
      ・a = [] のように空のリストなら、あとの a.append(3) や a[i] = 3 から、要素の型を決める
      ・関数の引数は、呼び出している側で渡している値から決める
      ・関数の戻り値は、return で返している値から決める
    ある変数の型が決まると、それを使う別の変数の型が決まることがあります（y = x + 1 なら、x が決まると y が決まる）。
    そこで、型が変わらなくなるまで、プログラム全体を何回か読み直します（このような求め方を「不動点の計算」といいます）。
    最後まで決まらなかった型は整数型にして、notes（訳すときに補ったこと）に書きます。
*/

import type { PyBinOp, PyDef, PyExpr, PyStmt } from "./ast";
import { fail } from "./errors";
import { asFill, childExprs, forEachStmt, stmtExprs, targetRoot } from "./util";

/**
 * 型の種類。
 *   int … 整数、float … 実数、str … 文字列、bool … 論理（True・False）
 *   unknown … まだ分からない（None を入れただけ、空のリストの要素、など）
 */
export type BaseType = "int" | "float" | "str" | "bool" | "unknown";

/** 型。dims は配列の次元（0 ならふつうの値、1 なら配列、2 なら二次元配列） */
export type PyType = { base: BaseType; dims: number };

/** 「まだ分からない」ふつうの値の型 */
export const UNKNOWN: PyType = { base: "unknown", dims: 0 };

/** 対応している、はじめから用意されている関数（Python の組み込み関数） */
export const SUPPORTED_BUILTINS = ["print", "len", "range", "abs", "max", "min", "str", "int"];

/** 訳せない組み込み関数（名前を見て、ていねいなエラーの文を出すための表） */
const UNSUPPORTED_BUILTINS = [
  "sum",
  "sorted",
  "list",
  "dict",
  "set",
  "tuple",
  "enumerate",
  "zip",
  "map",
  "filter",
  "reversed",
  "round",
  "ord",
  "chr",
  "open",
  "type",
  "isinstance",
  "bool",
  "pow",
  "divmod",
  "any",
  "all",
  "iter",
  "next",
  "id",
  "hash",
  "hex",
  "bin",
  "oct",
  "format",
  "repr",
  "exit",
  "quit",
  "eval",
  "exec",
];

/** スコープ1つ分の情報 */
export type Scope = {
  /** 関数の名前。いちばん外側なら null */
  name: string | null;
  def: PyDef | null;
  body: PyStmt[];
  /** 引数の名前（並び順のまま） */
  params: string[];
  /** このスコープの変数（引数を除く。最初に出てきた順） */
  locals: string[];
  /** global と書かれた名前 */
  globalNames: Set<string>;
  /** 変数（引数を含む）の名前 → 型 */
  types: Map<string, PyType>;
  /** 戻り値の型（値を返す return がなければ null） */
  returnType: PyType | null;
  /** 値を返さない return があれば、その行（値を返す return と混ざっていないかの確認用） */
  bareReturnLine: number | null;
};

/** 型を、メッセージに出す日本語にする（例：整数、文字列の配列） */
export function describeType(type: PyType): string {
  const names: Record<BaseType, string> = { int: "整数", float: "実数", str: "文字列", bool: "論理型の値", unknown: "値" };
  if (type.dims === 0) return names[type.base];
  return `${names[type.base]}の${type.dims === 2 ? "二次元" : ""}リスト`;
}

/**
 * 2つの型を合わせる（同じ変数に、2つの型の値を入れたときの型）。
 * 合わせられないとき（文字列と数など）は null。
 */
export function joinTypes(a: PyType, b: PyType): PyType | null {
  // 「分からない、ふつうの値」（None など）は、何とでも合わせられる（擬似言語の「未定義」は、どの型の変数にも入れられるため）
  if (a.base === "unknown" && a.dims === 0) return b;
  if (b.base === "unknown" && b.dims === 0) return a;
  // 中身の分からないリスト（g = [] の g）は、あとで「リストのリスト」と分かることがある（g.append([]) など）
  if (a.base === "unknown" && b.dims > a.dims) return b;
  if (b.base === "unknown" && a.dims > b.dims) return a;
  if (a.dims !== b.dims) return null;
  if (a.base === "unknown") return b;
  if (b.base === "unknown") return a;
  if (a.base === b.base) return a;
  const numeric = (t: PyType) => t.base === "int" || t.base === "float";
  if (numeric(a) && numeric(b)) return { base: "float", dims: a.dims };
  return null;
}

/** 2つの型が同じか */
function sameType(a: PyType | undefined, b: PyType | undefined): boolean {
  return a?.base === b?.base && a?.dims === b?.dims;
}

/**
 * プログラム全体を調べて、スコープと型を求めるクラス。
 * 書き出し（emitter.ts）は、ここで求めた結果（typeOf など）を使って、宣言の型や、
 * 「len(x) は要素数か文字数か」のような、型によって変わる訳し方を決めます。
 */
export class Analyzer {
  /** いちばん外側のスコープ */
  readonly module: Scope;
  /** 関数の名前 → スコープ（def の順に並ぶ） */
  readonly functions = new Map<string, Scope>();
  /** いちばん外側の変数（global で関数から作られるものを含む。最初に出てきた順） */
  readonly moduleVars: string[] = [];
  /** 関数から使われている、いちばん外側の変数（擬似言語では「大域:」を付けて宣言する） */
  readonly sharedGlobals = new Set<string>();
  /** プログラムに出てくる、すべての名前（新しい変数の名前を作るとき、重ならないようにするため） */
  readonly allNames = new Set<string>();
  /** 変数として読まれている「_」があるか（ないなら for _ in range(n) の _ を、別の名前に置き換えてよい） */
  underscoreRead = false;
  /** 型を推測したときに補ったこと */
  readonly notes: string[] = [];

  /** 不動点の計算で、今回の読み直しで型が変わったか */
  private changed = false;

  /**
   * @param program 構文解析の結果（いちばん外側の文の並び）
   */
  constructor(program: PyStmt[]) {
    this.module = this.newScope(null, null, program, []);
    for (const stmt of program) {
      if (stmt.kind !== "def") continue;
      if (this.functions.has(stmt.name)) fail(stmt.line, `関数 ${stmt.name} が2回定義されています`);
      if (["print", "len", "range", "str", "int"].includes(stmt.name)) {
        fail(stmt.line, `${stmt.name} という名前の関数は、Python にはじめからある関数と重なるので訳せません`);
      }
      this.functions.set(stmt.name, this.newScope(stmt.name, stmt, stmt.body, stmt.params));
      this.allNames.add(stmt.name);
      stmt.params.forEach((p) => this.allNames.add(p));
    }
    this.collectVariables();
    this.checkNames();
    this.inferAll();
  }

  /** スコープの入れ物を作る */
  private newScope(name: string | null, def: PyDef | null, body: PyStmt[], params: string[]): Scope {
    return { name, def, body, params, locals: [], globalNames: new Set(), types: new Map(), returnType: null, bareReturnLine: null };
  }

  /** すべてのスコープ（いちばん外側 → 関数の順） */
  get scopes(): Scope[] {
    return [this.module, ...this.functions.values()];
  }

  // ---------------------------------------------------------------
  // 1. どの名前が、どのスコープの変数か
  // ---------------------------------------------------------------

  /** 各スコープで代入されている名前を集めて、そのスコープの変数にする */
  private collectVariables(): void {
    for (const scope of this.scopes) {
      const add = (name: string) => {
        this.allNames.add(name);
        if (scope.params.includes(name) || scope.globalNames.has(name) || scope.locals.includes(name)) return;
        scope.locals.push(name);
      };
      // global は、どこに書いてあっても、その関数全体に効く（Python の決まり）ので、先に集める
      forEachStmt(scope.body, (stmt) => {
        if (stmt.kind !== "global") return;
        for (const name of stmt.names) {
          if (scope.params.includes(name)) fail(stmt.line, `引数 ${name} を global にすることはできません`);
          scope.globalNames.add(name);
          if (!this.moduleVars.includes(name)) this.moduleVars.push(name);
          this.allNames.add(name);
        }
      });
      forEachStmt(scope.body, (stmt) => {
        if (stmt.kind === "assign") {
          for (const target of stmt.targets) if (target.kind === "name") add(target.id);
        } else if (stmt.kind === "augassign" && stmt.target.kind === "name") {
          add(stmt.target.id);
        } else if (stmt.kind === "for") {
          add(stmt.target);
        }
      });
      if (scope === this.module) {
        for (const name of scope.locals) if (!this.moduleVars.includes(name)) this.moduleVars.push(name);
      }
    }
    // 関数から global で作られた変数も、いちばん外側の変数の一覧（module.locals）に入れておく
    for (const name of this.moduleVars) if (!this.module.locals.includes(name)) this.module.locals.push(name);
    for (const name of this.moduleVars) {
      if (this.functions.has(name)) fail(1, `${name} という名前が、変数と関数の両方に使われているので、訳せません`);
    }
  }

  /** 名前が、このスコープの変数（引数を含む）か。global と書いた名前は、外側の変数なので false */
  isLocal(name: string, scope: Scope): boolean {
    if (scope === this.module) return this.module.locals.includes(name);
    return !scope.globalNames.has(name) && (scope.params.includes(name) || scope.locals.includes(name));
  }

  /**
   * 読まれている名前と、呼ばれている関数が、すべて見つかるかを確かめる。
   * あわせて、関数から使われている外側の変数（sharedGlobals）を集める。
   */
  private checkNames(): void {
    for (const scope of this.scopes) {
      const checkExpr = (expr: PyExpr, line: number) => {
        if (expr.kind === "name") {
          if (expr.id === "_") this.underscoreRead = true;
          this.resolveName(expr.id, scope, line);
        }
        if (expr.kind === "call") this.checkCall(expr);
        if (expr.kind === "method" && expr.name !== "append" && expr.name !== "pop") {
          fail(expr.line, `メソッド ${expr.name}() は訳せません（訳せるのは append と pop だけです）`);
        }
        for (const child of childExprs(expr)) checkExpr(child, line);
      };
      forEachStmt(scope.body, (stmt) => {
        for (const expr of stmtExprs(stmt)) checkExpr(expr, stmt.line);
        if (stmt.kind === "for" && scope !== this.module && scope.globalNames.has(stmt.target)) {
          this.sharedGlobals.add(stmt.target);
        }
      });
      // 関数の中で global の変数に代入していれば、それも「関数から使われている外側の変数」
      if (scope !== this.module) for (const name of scope.globalNames) this.sharedGlobals.add(name);
    }
  }

  /** 読まれている名前が、どのスコープの変数かを決める。見つからなければエラー */
  private resolveName(name: string, scope: Scope, line: number): void {
    if (this.isLocal(name, scope)) return;
    if (this.module.locals.includes(name)) {
      if (scope !== this.module) this.sharedGlobals.add(name);
      return;
    }
    if (this.functions.has(name)) fail(line, `関数 ${name} を、値として使う形は訳せません（関数は ${name}(…) と呼び出して使います）`);
    if (SUPPORTED_BUILTINS.includes(name) || UNSUPPORTED_BUILTINS.includes(name)) {
      fail(line, `${name} を、値として使う形は訳せません`);
    }
    fail(line, `変数 ${name} が見つかりません（値を入れる前に使っているか、名前の打ちまちがいかもしれません）`);
  }

  /** 呼び出している関数が、定義された関数か、訳せる組み込み関数かを確かめる */
  private checkCall(call: Extract<PyExpr, { kind: "call" }>): void {
    const target = this.functions.get(call.func);
    if (target) {
      if (call.keywords.length > 0) fail(call.line, `関数 ${call.func} に「名前=値」の形で引数を渡す書き方は訳せません`);
      if (call.args.length !== target.params.length) {
        fail(call.line, `関数 ${call.func} の引数は ${target.params.length} 個ですが、${call.args.length} 個で呼び出しています`);
      }
      return;
    }
    if (SUPPORTED_BUILTINS.includes(call.func)) {
      if (call.func !== "print" && call.keywords.length > 0) {
        fail(call.line, `${call.func}() に「名前=値」の形の引数を渡す書き方は訳せません`);
      }
      return;
    }
    if (call.func === "input") {
      fail(call.line, "input()（入力）は訳せません（擬似言語には入力の書き方がありません。値は変数に代入しておいてください）");
    }
    if (call.func === "float") fail(call.line, "float() は訳せません（実数にしたいときは、x * 1.0 のように書いてください）");
    if (UNSUPPORTED_BUILTINS.includes(call.func)) fail(call.line, `関数 ${call.func}() は訳せません`);
    fail(call.line, `関数 ${call.func} が見つかりません（def で定義してから使ってください）`);
  }

  // ---------------------------------------------------------------
  // 2. 型の推測
  // ---------------------------------------------------------------

  /** 変数の型を読む（まだ分からなければ UNKNOWN） */
  typeOfName(name: string, scope: Scope): PyType {
    const owner = this.isLocal(name, scope) ? scope : this.module;
    return owner.types.get(name) ?? UNKNOWN;
  }

  /**
   * 変数の型に、新しく分かった型を合わせる。
   *
   * @param name 変数の名前
   * @param scope いま読んでいるスコープ
   * @param type 新しく分かった型（代入した値の型など）
   * @param line エラーのときの行番号
   */
  private addType(name: string, scope: Scope, type: PyType, line: number): void {
    const owner = this.isLocal(name, scope) ? scope : this.module;
    const old = owner.types.get(name);
    if (!old) {
      owner.types.set(name, type);
      this.changed = true;
      return;
    }
    const joined = joinTypes(old, type);
    if (!joined) {
      fail(
        line,
        `変数 ${name} に、種類のちがう値（${describeType(old)}と${describeType(type)}）を入れているので、訳せません（擬似言語の変数は、1つの型の値しか入れられません）`,
      );
    }
    if (!sameType(old, joined)) {
      owner.types.set(name, joined);
      this.changed = true;
    }
  }

  /**
   * 式の型を求める。
   * 型がはっきり合わない計算（文字列 + 数 など）は、ここでエラーにします。
   * 片方の型がまだ分からないときはエラーにしません（読み直しの途中で、まだ決まっていないだけかもしれないため）。
   *
   * @param expr 式
   * @param scope 式が書かれているスコープ
   */
  typeOf(expr: PyExpr, scope: Scope): PyType {
    switch (expr.kind) {
      case "num":
        return { base: expr.isFloat ? "float" : "int", dims: 0 };
      case "str":
      case "fstring": // f 文字列は、中に何を入れても、できあがるのは文字列
        return { base: "str", dims: 0 };
      case "bool":
        return { base: "bool", dims: 0 };
      case "none":
        return UNKNOWN;
      case "name":
        return this.typeOfName(expr.id, scope);
      case "list": {
        let element: PyType = UNKNOWN;
        for (const item of expr.elements) {
          const joined = joinTypes(element, this.typeOf(item, scope));
          if (!joined) fail(expr.line, "リストの中に、種類のちがう値（文字列と数など）が混ざっているので、訳せません");
          element = joined;
        }
        return { base: element.base, dims: element.dims + 1 };
      }
      case "grid": {
        const value = this.typeOf(expr.value, scope);
        if (value.dims > 0) fail(expr.line, "三次元以上のリストは訳せません");
        return { base: value.base, dims: 2 };
      }
      case "binop":
        return this.typeOfBinop(expr, scope);
      case "unary":
        if (expr.op === "not") return { base: "bool", dims: 0 };
        return this.typeOf(expr.operand, scope);
      case "boolop":
      case "compare":
        return { base: "bool", dims: 0 };
      case "call":
        return this.typeOfCall(expr, scope);
      case "method": {
        if (expr.name !== "pop") return UNKNOWN;
        const list = this.typeOf(expr.target, scope);
        return list.dims > 0 ? { base: list.base, dims: list.dims - 1 } : UNKNOWN;
      }
      case "index": {
        const target = this.typeOf(expr.target, scope);
        if (target.dims > 0) return { base: target.base, dims: target.dims - 1 };
        if (target.base === "str") return { base: "str", dims: 0 };
        return UNKNOWN;
      }
      default:
        return UNKNOWN;
    }
  }

  /** 二項演算（+ - * / // % **）の型を求める */
  private typeOfBinop(expr: Extract<PyExpr, { kind: "binop" }>, scope: Scope): PyType {
    const fill = asFill(expr);
    if (fill) {
      const value = this.typeOf(fill.value, scope);
      if (value.dims > 0 || fill.value.kind === "list") {
        fail(
          expr.line,
          "[[0] * m] * n は、すべての行が同じリストになってしまうので訳せません（[[0] * m for _ in range(n)] と書いてください）",
        );
      }
      return { base: value.base, dims: 1 };
    }
    if (expr.op === "*" && expr.right.kind === "list") {
      fail(expr.line, "n * [0] の形は訳せません（[0] * n の順に書いてください）");
    }
    const left = this.typeOf(expr.left, scope);
    const right = this.typeOf(expr.right, scope);
    const op: PyBinOp = expr.op;
    if (left.dims > 0 || right.dims > 0) {
      fail(expr.line, `リストどうしの計算（「${op}」）は訳せません（要素を追加するときは append を使ってください）`);
    }
    if (left.base === "bool" || right.base === "bool") {
      fail(expr.line, "True・False（論理型の値）を、計算に使う形は訳せません");
    }
    const isStr = (t: PyType) => t.base === "str";
    const isNum = (t: PyType) => t.base === "int" || t.base === "float";
    if (isStr(left) || isStr(right)) {
      if (op === "*") fail(expr.line, "文字列の繰返し（\"ab\" * 3 のような書き方）は訳せません");
      if (op !== "+") fail(expr.line, `文字列に「${op}」の計算はできません`);
      if (isNum(left) || isNum(right)) {
        fail(expr.line, "文字列と数は、+ でつなげません（数を文字列にするには str(x) を使います。Python でもエラーになります）");
      }
      return { base: "str", dims: 0 };
    }
    if (left.base === "unknown" && right.base === "unknown") return UNKNOWN;
    const bothInt = (left.base === "int" || left.base === "unknown") && (right.base === "int" || right.base === "unknown");
    if (op === "/") return { base: "float", dims: 0 };
    return { base: bothInt ? "int" : "float", dims: 0 };
  }

  /** 関数の呼出しの型（戻り値の型）を求める */
  private typeOfCall(expr: Extract<PyExpr, { kind: "call" }>, scope: Scope): PyType {
    const target = this.functions.get(expr.func);
    if (target) return target.returnType ?? UNKNOWN;
    switch (expr.func) {
      case "len":
      case "int":
        return { base: "int", dims: 0 };
      case "str":
        return { base: "str", dims: 0 };
      case "abs":
        return expr.args.length > 0 ? this.typeOf(expr.args[0], scope) : UNKNOWN;
      case "max":
      case "min": {
        let result: PyType = UNKNOWN;
        for (const arg of expr.args) result = joinTypes(result, this.typeOf(arg, scope)) ?? result;
        return result;
      }
      default:
        return UNKNOWN;
    }
  }

  /**
   * 代入先（x、a[i]、m[i][j]）に、型 type の値を入れたことを記録する。
   * a[i] = 3 なら、a は「整数の配列」と分かります。
   */
  private addTargetType(target: PyExpr, type: PyType, scope: Scope, line: number): void {
    if (target.kind === "name") {
      this.addType(target.id, scope, type, line);
      return;
    }
    const root = targetRoot(target);
    if (!root) return fail(line, "この形の代入は訳せません（代入の左には、変数かリストの要素を書きます）");
    const current = this.typeOfName(root.root, scope);
    if (current.base === "str" && current.dims === 0) {
      fail(line, `文字列 ${root.root} の1文字を書き換えること（${root.root}[i] = …）はできません（Python でもエラーになります）`);
    }
    this.addType(root.root, scope, { base: type.base, dims: type.dims + root.depth }, line);
  }

  /** 文の並びを読んで、型を推測する（1回分の読み直し） */
  private visitBody(stmts: PyStmt[], scope: Scope): void {
    for (const stmt of stmts) this.visitStmt(stmt, scope);
  }

  /** 文を1つ読んで、分かった型を記録する */
  private visitStmt(stmt: PyStmt, scope: Scope): void {
    for (const expr of stmtExprs(stmt)) this.visitCalls(expr, scope);
    switch (stmt.kind) {
      case "assign":
        if (stmt.targets.length !== stmt.values.length) {
          fail(stmt.line, `「=」の左（${stmt.targets.length} 個）と右（${stmt.values.length} 個）で、値の数が合いません`);
        }
        stmt.targets.forEach((target, i) => this.addTargetType(target, this.typeOf(stmt.values[i], scope), scope, stmt.line));
        break;
      case "augassign": {
        const combined: PyExpr = { kind: "binop", op: stmt.op, left: stmt.target, right: stmt.value, line: stmt.line };
        this.addTargetType(stmt.target, this.typeOf(combined, scope), scope, stmt.line);
        break;
      }
      case "expr": {
        const expr = stmt.expr;
        if (expr.kind === "method" && expr.name === "append" && expr.args.length === 1) {
          // a.append(x)：a は「x の型の配列」
          const root = targetRoot(expr.target);
          if (root) {
            const value = this.typeOf(expr.args[0], scope);
            this.addType(root.root, scope, { base: value.base, dims: value.dims + root.depth + 1 }, stmt.line);
          }
        }
        break;
      }
      case "if":
        stmt.branches.forEach((b) => this.visitBody(b.body, scope));
        if (stmt.elseBody) this.visitBody(stmt.elseBody, scope);
        break;
      case "while":
        this.visitBody(stmt.body, scope);
        break;
      case "for": {
        const iter = stmt.iter;
        if (iter.kind === "call" && iter.func === "range") {
          this.addType(stmt.target, scope, { base: "int", dims: 0 }, stmt.line);
        } else {
          const t = this.typeOf(iter, scope);
          if (t.dims > 0) this.addType(stmt.target, scope, { base: t.base, dims: t.dims - 1 }, stmt.line);
          else if (t.base === "str") this.addType(stmt.target, scope, { base: "str", dims: 0 }, stmt.line);
        }
        this.visitBody(stmt.body, scope);
        break;
      }
      case "return":
        if (stmt.value) {
          const t = this.typeOf(stmt.value, scope);
          if (!scope.returnType) {
            scope.returnType = t;
            this.changed = true;
          } else {
            const joined = joinTypes(scope.returnType, t);
            if (!joined) fail(stmt.line, `関数 ${scope.name} が、種類のちがう値を返しているので、訳せません`);
            if (!sameType(joined, scope.returnType)) {
              scope.returnType = joined;
              this.changed = true;
            }
          }
        } else if (scope.bareReturnLine === null) {
          scope.bareReturnLine = stmt.line;
        }
        break;
      default:
        break;
    }
  }

  /** 式の中の、関数の呼出しを探して、渡している値から引数の型を記録する */
  private visitCalls(expr: PyExpr, scope: Scope): void {
    if (expr.kind === "call") {
      const target = this.functions.get(expr.func);
      if (target) {
        expr.args.forEach((arg, i) => this.addType(target.params[i], target, this.typeOf(arg, scope), expr.line));
      }
    }
    for (const child of childExprs(expr)) this.visitCalls(child, scope);
  }

  /** 型が変わらなくなるまで、プログラム全体を読み直す */
  private fixpoint(): void {
    for (let round = 0; round < 50; round += 1) {
      this.changed = false;
      for (const scope of this.scopes) this.visitBody(scope.body, scope);
      if (!this.changed) return;
    }
  }

  /**
   * 型の推測の全体：読み直し → 決まらなかった型を補う → もう一度読み直す（補った型が、ほかへ伝わるように）。
   */
  private inferAll(): void {
    for (let round = 0; round < 5; round += 1) {
      this.fixpoint();
      if (!this.fillUnknown()) break;
    }
    for (const scope of this.functions.values()) {
      if (scope.returnType && scope.bareReturnLine !== null) {
        fail(scope.bareReturnLine, `関数 ${scope.name} の中で、値を返す return と、値を返さない return が混ざっているので、訳せません`);
      }
    }
  }

  /**
   * 最後まで決まらなかった型を、整数型にする（notes に書く）。
   *
   * @returns 何か補ったら true
   */
  private fillUnknown(): boolean {
    let filled = false;
    for (const scope of this.scopes) {
      const where = scope.name ? `関数 ${scope.name} の` : "";
      const names = scope === this.module ? scope.locals : [...scope.params, ...scope.locals];
      for (const name of names) {
        if (scope !== this.module && scope.globalNames.has(name)) continue;
        const t = scope.types.get(name) ?? UNKNOWN;
        if (t.base !== "unknown") continue;
        let dims = t.dims;
        // 呼ばれていない関数の引数は、使われ方（a[i] のように添字が付いているか）から配列かどうかを決める
        if (dims === 0 && scope.params.includes(name)) dims = this.subscriptDepth(name, scope.body);
        const fixed: PyType = { base: "int", dims };
        scope.types.set(name, fixed);
        filled = true;
        const typeName = dims === 0 ? "整数型" : dims === 1 ? "整数型の配列" : "整数型の二次元配列";
        const role = scope.params.includes(name) ? "引数" : "変数";
        this.notes.push(`${where}${role} ${name} の型が分からなかったので，${typeName}にしました`);
      }
      if (scope.returnType && scope.returnType.base === "unknown") {
        scope.returnType = { base: "int", dims: scope.returnType.dims };
        filled = true;
        this.notes.push(`関数 ${scope.name} の戻り値の型が分からなかったので，整数型にしました`);
      }
    }
    return filled;
  }

  /**
   * 変数が、何次元のリストとして使われているか。
   *   a[i] → 1、m[i][j] → 2、a.append(x) → 1、len(a) → 1、for x in a → 1
   * 呼ばれていない関数の引数の型を決めるための手がかりです（文字列かもしれないものも、整数の配列とみなします）。
   */
  private subscriptDepth(name: string, body: PyStmt[]): number {
    let max = 0;
    const isName = (expr: PyExpr) => expr.kind === "name" && expr.id === name;
    const visit = (expr: PyExpr) => {
      const root = targetRoot(expr);
      if (root && root.root === name) max = Math.max(max, root.depth);
      if (expr.kind === "method" && expr.name === "append") {
        const r = targetRoot(expr.target);
        if (r && r.root === name) max = Math.max(max, r.depth + 1);
      }
      if (expr.kind === "call" && expr.func === "len" && expr.args.length === 1 && isName(expr.args[0])) max = Math.max(max, 1);
      for (const child of childExprs(expr)) visit(child);
    };
    forEachStmt(body, (stmt) => {
      stmtExprs(stmt).forEach(visit);
      if (stmt.kind === "for" && isName(stmt.iter)) max = Math.max(max, 1);
    });
    return Math.min(max, 2);
  }
}
