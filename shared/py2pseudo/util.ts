/*
  ================================================================
  Python → 擬似言語の翻訳：木（AST）をたどる小さな関数
  ================================================================
  型の推測（infer.ts）と書き出し（emitter.ts）の両方で使う、
  「式の中に〜があるか調べる」「式を少し作り変える」ための関数をまとめています。
  同じ処理を2か所に書かないようにして、直すときに1か所で済むようにするためです。
*/

import type { PyExpr, PyStmt } from "./ast";

/**
 * 式のすぐ下にある式（子）を並べる。
 * たとえば a + f(b) なら、子は a と f(b) です（f(b) の中の b は「孫」なので入れません）。
 * 木を全部たどる関数（mentions など）は、これを使って子へ、そのまた子へと進みます。
 */
export function childExprs(expr: PyExpr): PyExpr[] {
  switch (expr.kind) {
    case "list":
      return expr.elements;
    case "grid":
      return [expr.value, expr.cols, expr.rows];
    case "binop":
    case "boolop":
      return [expr.left, expr.right];
    case "unary":
      return [expr.operand];
    case "compare":
      return [expr.left, ...expr.rights];
    case "call":
      return [...expr.args, ...expr.keywords.map((k) => k.value)];
    case "method":
      return [expr.target, ...expr.args];
    case "index":
      return [expr.target, expr.index];
    case "fstring":
      // 文字の部分（string）は式ではないので除き、{ } の中の式だけを子にする。
      // filter の (p): p is PyExpr は「型の述語」。この条件を満たしたものは PyExpr だと TypeScript に教える書き方
      return expr.parts.filter((p): p is PyExpr => typeof p !== "string");
    default:
      return [];
  }
}

/**
 * 式の中に、指定の名前の変数が出てくるか。
 *
 * @param expr 調べる式
 * @param name 変数の名前
 */
export function mentions(expr: PyExpr, name: string): boolean {
  if (expr.kind === "name") return expr.id === name;
  return childExprs(expr).some((child) => mentions(child, name));
}

/** 式の中に出てくる変数の名前を、すべて集める（同じ名前は1回だけ） */
export function namesIn(expr: PyExpr, found: Set<string> = new Set()): Set<string> {
  if (expr.kind === "name") found.add(expr.id);
  for (const child of childExprs(expr)) namesIn(child, found);
  return found;
}

/**
 * 式の中に、利用者が定義した関数の呼出しや、メソッド（append・pop）の呼出しがあるか。
 * 訳すときに同じ式を2回書くことがある（a < b < c を a < b and b < c にするなど）ので、
 * 2回計算すると結果が変わるおそれのある式（呼ぶたびに何かを変える関数など）を見分けるために使います。
 * len・abs・max・min・str・int は、何も変えない（何回呼んでも同じ）ので、ここでは数えません。
 */
export function containsCall(expr: PyExpr): boolean {
  if (expr.kind === "method") return true;
  if (expr.kind === "call" && !["len", "abs", "max", "min", "str", "int"].includes(expr.func)) return true;
  return childExprs(expr).some(containsCall);
}

/** 文の中に直接書かれた式（代入の左右・条件・return の値など）を並べる。中身の文の式は入れない */
export function stmtExprs(stmt: PyStmt): PyExpr[] {
  switch (stmt.kind) {
    case "assign":
      return [...stmt.targets, ...stmt.values];
    case "augassign":
      return [stmt.target, stmt.value];
    case "expr":
      return [stmt.expr];
    case "if":
      return stmt.branches.map((b) => b.cond);
    case "while":
      return [stmt.cond];
    case "for":
      return [stmt.iter];
    case "return":
      return stmt.value ? [stmt.value] : [];
    default:
      return [];
  }
}

/** 文の中にある、文の並び（if の各枝、while・for・def の中身）を並べる */
export function childBodies(stmt: PyStmt): PyStmt[][] {
  switch (stmt.kind) {
    case "if":
      return [...stmt.branches.map((b) => b.body), ...(stmt.elseBody ? [stmt.elseBody] : [])];
    case "while":
    case "for":
    case "def":
      return [stmt.body];
    default:
      return [];
  }
}

/**
 * 文の並びの中のすべての文に、順に fn を呼ぶ（中身の文の中まで。def の中には入らない）。
 * def の中に入らないのは、関数の中は別の「変数の世界（スコープ）」なので、別に調べるためです。
 */
export function forEachStmt(stmts: PyStmt[], fn: (stmt: PyStmt) => void): void {
  for (const stmt of stmts) {
    if (stmt.kind === "def") continue;
    fn(stmt);
    for (const body of childBodies(stmt)) forEachStmt(body, fn);
  }
}

/**
 * 代入先（x、a[i]、m[i][j]）の、もとの変数の名前と、添字の数を求める。
 * 例：m[i][j] → { root: "m", depth: 2 }。もとが変数でない（f()[0] など）ときは null
 */
export function targetRoot(expr: PyExpr): { root: string; depth: number } | null {
  let depth = 0;
  let current = expr;
  while (current.kind === "index") {
    depth += 1;
    current = current.target;
  }
  return current.kind === "name" ? { root: current.id, depth } : null;
}

/** 整数の値そのもの（例：3）か。負の数（-3）は、単項の - と 3 に分かれているので、ここでは false */
export function isIntLiteral(expr: PyExpr): expr is Extract<PyExpr, { kind: "num" }> {
  return expr.kind === "num" && !expr.isFloat;
}

/**
 * 負の整数（-3 のように、単項の - を付けた整数）なら、その絶対値（3）を返す。そうでなければ null。
 * a[-1]（いちばん後ろの要素）のような、負の添字を見分けるのに使います。
 */
export function negativeLiteral(expr: PyExpr): number | null {
  if (expr.kind === "unary" && expr.op === "-" && isIntLiteral(expr.operand)) return expr.operand.value;
  return null;
}

/** 整数の値を、式の形にする（負の数は、単項の - を付けた形にする） */
export function makeInt(value: number, line: number): PyExpr {
  if (value < 0) return { kind: "unary", op: "-", operand: { kind: "num", value: -value, isFloat: false, line }, line };
  return { kind: "num", value, isFloat: false, line };
}

/**
 * 式に、整数 k を足した式を作る。数どうしは計算してまとめる（読みやすくするため）。
 *   addConst(3, 1)       → 4
 *   addConst(n - 1, 1)   → n
 *   addConst(n - 1, -1)  → n - 2
 *   addConst(mid, 1)     → mid + 1
 * 配列の要素番号を 1 から数える形に直すときや、range の終わりの値を求めるときに使います。
 */
export function addConst(expr: PyExpr, k: number): PyExpr {
  if (k === 0) return expr;
  const line = expr.line;
  if (isIntLiteral(expr)) return makeInt(expr.value + k, line);
  const negative = negativeLiteral(expr);
  if (negative !== null) return makeInt(-negative + k, line);
  if (expr.kind === "binop" && (expr.op === "+" || expr.op === "-") && isIntLiteral(expr.right)) {
    const c = (expr.op === "+" ? expr.right.value : -expr.right.value) + k;
    if (c === 0) return expr.left;
    return {
      kind: "binop",
      op: c > 0 ? "+" : "-",
      left: expr.left,
      right: { kind: "num", value: Math.abs(c), isFloat: false, line },
      line,
    };
  }
  return {
    kind: "binop",
    op: k > 0 ? "+" : "-",
    left: expr,
    right: { kind: "num", value: Math.abs(k), isFloat: false, line },
    line,
  };
}

/**
 * [値] * n の形（同じ値を n 個並べたリスト）なら、値と個数を返す。そうでなければ null。
 * 擬似言語の {n個の 0} に対応します。
 */
export function asFill(expr: PyExpr): { value: PyExpr; count: PyExpr } | null {
  if (expr.kind === "binop" && expr.op === "*" && expr.left.kind === "list" && expr.left.elements.length === 1) {
    return { value: expr.left.elements[0], count: expr.right };
  }
  return null;
}

/** len(式) の呼出しの形を作る（負の添字 a[-1] を、a の要素数を使った形に直すときに使う） */
export function lenOf(expr: PyExpr): PyExpr {
  return { kind: "call", func: "len", args: [expr], keywords: [], line: expr.line };
}
