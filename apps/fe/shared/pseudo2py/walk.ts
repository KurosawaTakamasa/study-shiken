/*
  ================================================================
  擬似言語 → Python の翻訳：AST（プログラムの木）をたどる小さな関数
  ================================================================
  訳すときには、「この繰返しの中で、変数 i に代入しているか」「この式の中に、手続の呼出しがあるか」のように、
  木の中を全部見て回って調べることが何度もあります。その「見て回る」部分を、ここにまとめています。

  ■ 知らない種類の節への備え
    実行エンジン（shared/pseudo/）は、別の担当が機能を足していきます。この翻訳がまだ知らない種類の節
    （kind）が木に入っていても、ここの関数は落ちずに「子はない」として扱います。
    「まだ訳せません」というエラーにするのは、書き出す側（emitter.ts）の役目です。
*/

import type { Expr, Stmt } from "../pseudo/ast";

/**
 * 式のすぐ下にある式（子）を並べて返す。
 * 例：a + b なら [a, b]、data[i] なら [data, i]。
 */
export function childExprs(expr: Expr): Expr[] {
  switch (expr.kind) {
    case "index":
      return [expr.target, ...expr.indices];
    case "member":
      return [expr.target];
    case "call":
      return expr.args;
    case "methodCall":
      return [expr.target, ...expr.args];
    case "superCall":
      return expr.args;
    case "spread":
      return [expr.target];
    case "unary":
      return [expr.operand];
    case "binary":
      return [expr.left, expr.right];
    case "isUndef":
      return [expr.operand];
    case "length":
      return [expr.target];
    case "charAt":
      return [expr.target, expr.position];
    case "arrayLit":
      return expr.elements;
    case "arrayFill":
      return [expr.count, expr.value];
    case "arrayFill2":
      return [expr.rows, expr.cols, expr.value];
    default:
      // 数・文字列・変数など、子のない式。知らない種類の節も、ここに来る
      return [];
  }
}

/**
 * 文に直接書かれている式を並べて返す（文の中の文＝if の中身などは含めない。それは childBlocks で取る）。
 * 例：if 文なら条件の式、代入なら代入先と値。
 */
export function stmtExprs(stmt: Stmt): Expr[] {
  switch (stmt.kind) {
    case "decl":
      return stmt.items.flatMap((item) => (item.init ? [item.init] : []));
    case "assign":
      return [stmt.target, stmt.value];
    case "call":
      return [stmt.expr];
    case "if":
      return stmt.branches.map((branch) => branch.cond);
    case "while":
    case "doWhile":
      return [stmt.cond];
    case "for":
      return [stmt.from, stmt.to, stmt.step];
    case "return":
      return stmt.value ? [stmt.value] : [];
    case "output":
      return stmt.items;
    case "append":
    case "prepend":
      return [stmt.target, stmt.value];
    case "removeLast":
    case "removeFirst":
      return [stmt.target];
    case "swap":
      return [stmt.left, stmt.right];
    default:
      return [];
  }
}

/** 文の中にある「文の並び」（if・while・for などの中身）を並べて返す */
export function childBlocks(stmt: Stmt): Stmt[][] {
  switch (stmt.kind) {
    case "if":
      return [...stmt.branches.map((branch) => branch.body), ...(stmt.elseBody ? [stmt.elseBody] : [])];
    case "while":
    case "doWhile":
    case "for":
      return [stmt.body];
    default:
      return [];
  }
}

/**
 * 式の中（自分自身と、子・孫…すべて）に、条件に合う式が1つでもあるか。
 *
 * @param expr 調べる式
 * @param test 条件（式を受け取って true / false を返す関数）
 */
export function someExpr(expr: Expr, test: (e: Expr) => boolean): boolean {
  return test(expr) || childExprs(expr).some((child) => someExpr(child, test));
}

/**
 * 文の並びの中（入れ子の文の中まで全部）に、条件に合う文が1つでもあるか。
 *
 * @param stmts 調べる文の並び
 * @param test 条件（文を受け取って true / false を返す関数）
 */
export function someStmt(stmts: Stmt[], test: (s: Stmt) => boolean): boolean {
  return stmts.some((stmt) => test(stmt) || childBlocks(stmt).some((block) => someStmt(block, test)));
}

/** 文の並びの中（入れ子の文の中まで全部）に書かれた式のどこかに、条件に合う式が1つでもあるか */
export function someExprInStmts(stmts: Stmt[], test: (e: Expr) => boolean): boolean {
  return someStmt(stmts, (stmt) => stmtExprs(stmt).some((expr) => someExpr(expr, test)));
}

/** 式の中に、その名前の変数が出てくるか */
export function mentionsVar(expr: Expr, name: string): boolean {
  return someExpr(expr, (e) => e.kind === "var" && e.name === name);
}

/**
 * 代入先の式の「おおもとの変数」の名前を返す。
 * 例：x → "x"、data[i] → "data"、p.next.val → "p"。変数から始まっていなければ null。
 */
export function rootName(expr: Expr): string | null {
  if (expr.kind === "var") return expr.name;
  if (expr.kind === "index" || expr.kind === "member") return rootName(expr.target);
  return null;
}

/**
 * 文の並びの中で「書き換えられる」変数の名前を集める（入れ子の文の中まで）。
 * 書き換えとは、代入・for の変数・入れ替え・配列への追加と削除・宣言のことです。
 * data[i] ← 0 や p.next ← q のように、配列の要素やメンバ変数を書き換えるときも、おおもとの変数（data、p）を数えます。
 */
export function modifiedNames(stmts: Stmt[]): Set<string> {
  const names = new Set<string>();
  const add = (expr: Expr) => {
    const name = rootName(expr);
    if (name !== null) names.add(name);
  };
  someStmt(stmts, (stmt) => {
    if (stmt.kind === "assign") add(stmt.target);
    else if (stmt.kind === "for") names.add(stmt.varName);
    else if (stmt.kind === "swap") {
      add(stmt.left);
      add(stmt.right);
    } else if (
      stmt.kind === "append" ||
      stmt.kind === "prepend" ||
      stmt.kind === "removeLast" ||
      stmt.kind === "removeFirst"
    ) {
      add(stmt.target);
    } else if (stmt.kind === "decl") {
      for (const item of stmt.items) names.add(item.name);
    }
    return false; // 最後まで見て回るために、いつも false を返す
  });
  return names;
}

/**
 * 変数 name の値が、「その変数を回す for の中身」より外で読まれているか。
 *
 * for を Python の「for i in range(…)」に訳してよいかの判定に使います。
 * 擬似言語の for は、繰返しが終わったあとの i が「終わりの値を1回分こえた値」になりますが、
 * Python の range では「最後に回した値」のままです。そのため、繰返しのあとで i を読むプログラムは、
 * range に訳すと結果が変わります。i が「i を回す for の中身」でしか読まれていなければ、この違いは表に出ません。
 *
 * @param stmts 調べる範囲（手続・関数の中身の全体か、手続・関数の外の文の全体）
 * @param name 変数の名前
 */
export function readsOutsideOwnFor(stmts: Stmt[], name: string): boolean {
  const visit = (list: Stmt[], inside: boolean): boolean =>
    list.some((stmt) => {
      if (stmt.kind === "for" && stmt.varName === name) {
        // for の「初めの値・終わりの値・増分」に自分が出てくる形は、安全側に倒して「外で読まれている」とみなす
        if ([stmt.from, stmt.to, stmt.step].some((e) => mentionsVar(e, name))) return true;
        return visit(stmt.body, true);
      }
      if (!inside) {
        // 「i ← 0」の左の i は、読んでいるのではなく書いているだけなので、右の式だけを調べる
        const exprs = stmt.kind === "assign" && stmt.target.kind === "var" ? [stmt.value] : stmtExprs(stmt);
        if (exprs.some((e) => mentionsVar(e, name))) return true;
      }
      return childBlocks(stmt).some((block) => visit(block, inside));
    });
  return visit(stmts, false);
}

/**
 * 変数 name が、値を入れる前に読まれることがあるか（宣言のあとに続く文を、上から順にたどって調べる）。
 *
 * 初期値のない宣言（整数型: i）で、Python の「i = None」を書かなくてよいかの判定に使います。
 * 擬似言語では、宣言しただけの変数は「未定義」です。Python では、代入していない変数を読むとエラーになるので、
 * 「代入の前に読まれることは、どの道筋でもない」と言えるときだけ、None の行を省けます。
 *
 * 調べ方（「必ず代入済みか」を、文の並びに沿って持ち回る）：
 *   ・代入「name ← 式」… 式を調べてから、「代入済み」にする
 *   ・if … どの枝でも代入していて、else もあるときだけ、if のあとを「代入済み」にする
 *   ・while・for … 1回も回らないことがあるので、繰返しのあとは、前と同じ状態のまま
 *   ・do 〜 while … 中身は必ず1回実行されるので、中身のあとの状態を引き継ぐ
 *                   （途中で「繰返し処理を終了する」があるときは、代入を飛ばして抜けるかもしれないので、引き継がない）
 *   ・name を回す for … 繰返しの変数として値が入るので、「代入済み」にする
 * 迷うところは「読まれるかもしれない」の側に倒しています（None の行を1つ多く書くだけで、結果は変わらないため）。
 *
 * @param stmts 宣言のあとに続く文
 * @param name 変数の名前
 * @returns 代入の前に読まれることがあれば true
 */
export function readsBeforeAssigned(stmts: Stmt[], name: string): boolean {
  let violated = false;
  /** 式の中で name を読んでいて、まだ代入済みでなければ、「読まれる」と記録する */
  const reads = (exprs: Expr[], assigned: boolean) => {
    if (!assigned && exprs.some((e) => mentionsVar(e, name))) violated = true;
  };
  /** 文の並びをたどる。start は始めの状態、戻り値は終わりの状態（代入済みなら true） */
  const run = (list: Stmt[], start: boolean): boolean => {
    let assigned = start;
    for (const stmt of list) {
      if (stmt.kind === "assign") {
        if (stmt.target.kind === "var" && stmt.target.name === name) {
          reads([stmt.value], assigned);
          assigned = true;
        } else {
          reads([stmt.target, stmt.value], assigned);
        }
      } else if (stmt.kind === "for") {
        if (stmt.varName === name) {
          reads([stmt.from], assigned);
          assigned = true;
          run(stmt.body, true);
        } else {
          reads([stmt.from, stmt.to, stmt.step], assigned);
          run(stmt.body, assigned);
        }
      } else if (stmt.kind === "if") {
        let all = stmt.elseBody !== null;
        for (const branch of stmt.branches) {
          reads([branch.cond], assigned);
          if (!run(branch.body, assigned)) all = false;
        }
        if (stmt.elseBody && !run(stmt.elseBody, assigned)) all = false;
        assigned = assigned || all;
      } else if (stmt.kind === "while") {
        reads([stmt.cond], assigned);
        run(stmt.body, assigned);
      } else if (stmt.kind === "doWhile") {
        const after = run(stmt.body, assigned);
        reads([stmt.cond], after);
        if (!someStmt(stmt.body, (s) => s.kind === "break")) assigned = after;
      } else {
        reads(stmtExprs(stmt), assigned);
      }
    }
    return assigned;
  };
  run(stmts, false);
  return violated;
}
