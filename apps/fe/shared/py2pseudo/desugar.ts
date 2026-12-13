/*
  ================================================================
  Python → 擬似言語の翻訳：書き直し（desugar）
  ================================================================
  構文解析（parser.ts）でできた木のうち、擬似言語に「そのままの形」がない書き方を、
  すでに訳せる書き方（代入・for・if・append）に書き直します。型の推測（infer.ts）の前に行います。

  desugar（デシュガー）とは、便利な短い書き方（糖衣構文。syntactic sugar）を、
  同じ意味の基本的な書き方にほどくことです。

  ■ 書き直すもの
      b = [x * 2 for x in a]            b = []
                                   →    for x in a:
                                            b.append(x * 2)

      total = sum(a)                    total2 = 0             （total2 は新しく作った変数）
                                   →    for item in a:
                                            total2 += item
                                        total = total2

      m = max(a)                        largest = a[0]
                                   →    for item in a:
                                            if item > largest:
                                                largest = item
                                        m = largest

      if x in a:                        found = False
          …                        →    for item in a:
                                            if item == x:
                                                found = True
                                        if found:
                                            …

      y = a if c else b            →    if c:  y = a   else:  y = b
      print(a if c else b)         →    if c:  print(a)   else:  print(b)

      for x in [1, 2, 3]:          →    items = [1, 2, 3]
                                        for x in items:

      if __name__ == "__main__":   →    （中身を、そのまま外に出す）
          main()

  ■ なぜ「書き直し」にするのか
    擬似言語（科目B の記述形式）には、内包表記も、合計を求める関数も、「含まれているか」を調べる演算子もありません。
    試験のプログラムでは、どれも for で1つずつ調べる形で書かれます。
    Python の段階で同じ形に書き直しておけば、型の推測（新しく作った変数の型も、ふつうの変数と同じように決まる）や
    書き出し（要素番号を 1 からに直す処理など）は、今までのしくみがそのまま使えます。

  ■ 式の中から「文」を取り出せる場所
    sum(a)・max(a)・x in a は、式の途中に書かれていても、その文の「直前」に for を置いて、結果を変数に入れておけます
    （print(sum(a)) → total = 0 / for … / print(total)）。
    ただし、直前に置けるのは、その式が「文が実行されるときに1回だけ」計算される場所に限ります。
    while の条件（繰り返すたびに計算し直す）や elif の条件（前の条件が外れたときだけ計算する）では、
    直前に置くと計算の回数や順番が変わってしまうので、取り出さずにエラーにします。
*/

import type { PyDef, PyExpr, PyStmt } from "./ast";
import { fail } from "./errors";
import { childBodies, childExprs, containsCall, makeInt, mapChildren, mentions, stmtExprs } from "./util";

/**
 * プログラム全体を書き直す。
 *
 * @param program 構文解析の結果（いちばん外側の文の並び）
 * @param usedNames プログラムに出てくる、すべての名前（新しく作る変数の名前が重ならないようにするため）
 * @returns 書き直した文の並び（内包表記・条件式・in は残っていない）
 * 書き直せない場所に書かれていたら、TranslateFailure を投げます。
 */
export function desugar(program: PyStmt[], usedNames: Set<string>): PyStmt[] {
  const result = new Desugarer(usedNames).block(program);
  checkLeftover(result);
  return result;
}

/** 名前を表す式を作る */
function nameOf(id: string, line: number): PyExpr {
  return { kind: "name", id, line };
}

/** 「左 = 右」の代入の文を作る */
function assign(target: PyExpr, value: PyExpr, line: number): PyStmt {
  return { kind: "assign", targets: [target], values: [value], line };
}

/** 書き直しの本体。新しく作った名前を覚えておくので、クラスにしています */
class Desugarer {
  /** 使われている名前（新しい名前を作るたびに足す） */
  private readonly used: Set<string>;

  constructor(usedNames: Set<string>) {
    this.used = new Set(usedNames);
  }

  /**
   * まだ使われていない名前を作る。base が空いていればそのまま、使われていれば後ろに 2、3 … を付ける。
   *
   * @param base 使いたい名前（例："total"）
   */
  private fresh(base: string): string {
    let name = base;
    for (let n = 2; this.used.has(name); n += 1) name = `${base}${n}`;
    this.used.add(name);
    return name;
  }

  /** 文の並びを書き直す（1つの文が、いくつかの文に増えることがある） */
  block(stmts: PyStmt[]): PyStmt[] {
    // flatMap：1つの文を「文の配列」に変えてから、1段に平らにつなぐ
    return stmts.flatMap((stmt) => this.stmt(stmt));
  }

  /** 文を1つ書き直す。戻り値は、その文の代わりに置く文の並び */
  private stmt(stmt: PyStmt): PyStmt[] {
    // 条件式（a if c else b）が値の位置にあれば、先に if 文に開く（開いた文は、もう一度この関数を通る）
    const split = this.splitConditional(stmt);
    if (split) return this.block(split);
    // pre：この文の「直前」に置く文（sum(a) の for など）をためる入れ物
    const pre: PyStmt[] = [];
    switch (stmt.kind) {
      case "assign": {
        const value = stmt.values[0];
        if (stmt.targets.length === 1 && stmt.values.length === 1) {
          const target = stmt.targets[0];
          if (value.kind === "listcomp") return this.expandComprehension(target, value, stmt.line);
        }
        // total = sum(a) のように、右が sum( ) などそのものなら、新しい変数を作らずに、代入先の変数に直接求める
        // （total2 のような余分な変数を増やさないため。代入先が右にも出てくる a = max(a) などは、直接には求められない）
        const single = stmt.targets.length === 1 ? stmt.targets[0] : null;
        const into = single?.kind === "name" && !mentions(value, single.id) ? single : null;
        const values = stmt.values.map((v) => this.hoist(v, pre, into));
        // 直接求めたときは、hoist が代入先そのものを返すので、「total = total」になる代入は置かない
        if (into && values[0] === into) return pre;
        return [...pre, { ...stmt, values }];
      }
      case "augassign": {
        const value = this.hoist(stmt.value, pre);
        return [...pre, { ...stmt, value }];
      }
      case "expr": {
        const expr = this.hoist(stmt.expr, pre);
        return [...pre, { ...stmt, expr }];
      }
      case "return": {
        const value = stmt.value;
        if (value?.kind === "listcomp") {
          // return [x * 2 for x in a] → 新しい変数にリストを作ってから、それを返す
          const temp = nameOf(this.fresh("result"), stmt.line);
          return [...this.expandComprehension(temp, value, stmt.line), { ...stmt, value: temp }];
        }
        const hoisted = value ? this.hoist(value, pre) : null;
        return [...pre, { ...stmt, value: hoisted }];
      }
      case "if": {
        if (this.isMainGuard(stmt)) return this.block(stmt.branches[0].body);
        // 最初の条件だけは、if 文の直前で計算してよい（elif の条件は、前の条件が外れたときだけ計算するので、取り出さない）
        const branches = stmt.branches.map((branch, i) => ({
          ...branch,
          cond: i === 0 ? this.hoist(branch.cond, pre) : branch.cond,
          body: this.block(branch.body),
        }));
        return [...pre, { ...stmt, branches, elseBody: stmt.elseBody ? this.block(stmt.elseBody) : null }];
      }
      case "while":
        return [{ ...stmt, body: this.block(stmt.body) }];
      case "for": {
        // for x in [1, 2, 3]・for ch in "abc" は、先に変数に入れてから回す（range( ) の for は、そのまま）
        const isRange = stmt.iter.kind === "call" && stmt.iter.func === "range";
        const iter = isRange ? stmt.iter : this.iterable(stmt.iter, pre, stmt.line);
        return [...pre, { ...stmt, iter, body: this.block(stmt.body) }];
      }
      case "def":
        return [this.def(stmt)];
      case "class":
        return [{ ...stmt, methods: stmt.methods.map((m) => this.def(m)) }];
      default:
        return [stmt];
    }
  }

  /** 関数・メソッドの中身を書き直す */
  private def(def: PyDef): PyDef {
    return { ...def, body: this.block(def.body) };
  }

  /**
   * 文の「値の位置」に条件式（a if c else b）があれば、その文を if 文に開く。
   *
   *   y = a if c else b         →   if c:  y = a          else:  y = b
   *   return a if c else b      →   if c:  return a       else:  return b
   *   print("x", a if c else b) →   if c:  print("x", a)  else:  print("x", b)
   *   y += a if c else b        →   if c:  y += a         else:  y += b
   *
   * 擬似言語には、条件で値を選ぶ「式」がないので、文ごと2つに分けて if 〜 else 〜 endif にします。
   * 値の位置とは、代入の右・return の値・print の引数そのもののことです。
   * 式の途中（x + (a if c else b) など）にあるものは、ここでは開かず、checkLeftover がエラーにします。
   *
   * @returns 開いた文の並び（知らせと if 文）。条件式がなければ null
   */
  private splitConditional(stmt: PyStmt): PyStmt[] | null {
    // with：見つけた条件式を value に置き換えた文を作る関数。found：見つけた条件式
    let found: Extract<PyExpr, { kind: "ifexp" }> | null = null;
    let withValue: ((value: PyExpr) => PyStmt) | null = null;
    if (stmt.kind === "assign" && stmt.targets.length === 1 && stmt.values.length === 1 && stmt.values[0].kind === "ifexp") {
      found = stmt.values[0];
      withValue = (value) => ({ ...stmt, values: [value] });
    } else if (stmt.kind === "augassign" && stmt.value.kind === "ifexp") {
      found = stmt.value;
      withValue = (value) => ({ ...stmt, value });
    } else if (stmt.kind === "return" && stmt.value?.kind === "ifexp") {
      found = stmt.value;
      withValue = (value) => ({ ...stmt, value });
    } else if (stmt.kind === "expr" && stmt.expr.kind === "call" && stmt.expr.func === "print") {
      const call = stmt.expr;
      const at = call.args.findIndex((arg) => arg.kind === "ifexp");
      const arg = call.args[at];
      if (arg?.kind === "ifexp") {
        found = arg;
        withValue = (value) => ({ ...stmt, expr: { ...call, args: call.args.map((a, i) => (i === at ? value : a)) } });
      }
    }
    if (!found || !withValue) return null;
    const line = stmt.line;
    return [
      { kind: "note", key: "ifexp", text: "「a if 条件 else b」（条件式）は，if 〜 else 〜 endif の形にしました", line },
      { kind: "if", branches: [{ cond: found.cond, body: [withValue(found.then)], line }], elseBody: [withValue(found.otherwise)], line },
    ];
  }

  /**
   * if __name__ == "__main__": か（else・elif なし）。
   * 「このファイルを直接実行したときだけ動かす」という Python の決まり文句で、擬似言語にはない考え方なので、
   * 中身をそのまま外に出します（ブラウザの中で訳して動かすときは、いつも「直接実行した」のと同じため）。
   */
  private isMainGuard(stmt: Extract<PyStmt, { kind: "if" }>): boolean {
    if (stmt.branches.length !== 1 || stmt.elseBody) return false;
    const cond = stmt.branches[0].cond;
    if (cond.kind !== "compare" || cond.ops.length !== 1 || cond.ops[0] !== "==") return false;
    const sides = [cond.left, cond.rights[0]];
    return sides.some((e) => e.kind === "name" && e.id === "__name__") && sides.some((e) => e.kind === "str" && e.value === "__main__");
  }

  /**
   * for で回せる「リストの変数」にする。
   *   変数・メンバ変数・リストの要素（a、self.items、m[i]） → そのまま
   *   [1, 2, 3]・"abc" のように直接書いた値               → 新しい変数に入れて、その変数を返す
   * 擬似言語の for は要素番号で数える形なので、「aの要素数」「a[i]」と書くための名前が必要だからです。
   *
   * @param pre 直前に置く文をためる入れ物
   */
  private iterable(expr: PyExpr, pre: PyStmt[], line: number): PyExpr {
    if (["name", "attr", "index"].includes(expr.kind) && !containsCall(expr)) return expr;
    if (expr.kind === "list" || expr.kind === "str") {
      const temp = nameOf(this.fresh(expr.kind === "str" ? "text" : "items"), line);
      pre.push(assign(temp, expr, line));
      return temp;
    }
    return fail(
      line,
      "ここには、リストか文字列の変数を書いてください（関数の結果や range( ) を回すときは、先に変数に入れるか、for i in range(…) の形で書いてください）",
    );
  }

  /**
   * 式の中の sum(a)・max(a)・min(a)・x in a を、直前の for で求めた変数に置き換える。
   *
   * @param expr もとの式
   * @param pre 直前に置く文をためる入れ物（ここに for などを足す）
   * @param into 結果を直接入れてよい変数（x = sum(a) の x）。なければ null で、新しい変数を作る。
   *             式のいちばん外側にだけ使う（内側の sum( ) には渡さない）
   * @returns 置き換えたあとの式
   */
  private hoist(expr: PyExpr, pre: PyStmt[], into: PyExpr | null = null): PyExpr {
    // 内包表記・条件式の中のものは取り出さない（mapChildren の説明を参照）。残ったものは checkLeftover がエラーにする
    if (expr.kind === "listcomp" || expr.kind === "ifexp") return expr;
    // 先に子（内側）を書き直す。sum(a) の中の a などが、先に変数になる
    const e = mapChildren(expr, (child) => this.hoist(child, pre));
    const line = e.line;

    if (e.kind === "call" && e.func === "sum" && e.args.length === 1 && e.keywords.length === 0) {
      // 合計：total = 0 / for item in a: total += item
      const list = this.iterable(e.args[0], pre, line);
      const total = into ?? nameOf(this.fresh("total"), line);
      const item = this.fresh("item");
      pre.push(
        { kind: "note", key: "sum", text: "sum(a) は，for で1つずつ足していく形にしました", line },
        assign(total, makeInt(0, line), line),
        { kind: "for", target: item, iter: list, body: [{ kind: "augassign", target: total, op: "+", value: nameOf(item, line), line }], line },
      );
      return total;
    }

    if (e.kind === "call" && (e.func === "max" || e.func === "min") && e.args.length === 1 && e.keywords.length === 0) {
      // 最大値・最小値：largest = a[0] / for item in a: if item > largest: largest = item
      const isMax = e.func === "max";
      const list = this.iterable(e.args[0], pre, line);
      const best = into ?? nameOf(this.fresh(isMax ? "largest" : "smallest"), line);
      const item = this.fresh("item");
      const better: PyExpr = { kind: "compare", left: nameOf(item, line), ops: [isMax ? ">" : "<"], rights: [best], line };
      pre.push(
        {
          kind: "note",
          key: e.func,
          text: `${e.func}(a) は，最初の要素を仮の${isMax ? "最大値" : "最小値"}にして，for で1つずつ比べる形にしました（空のリストではエラーになります）`,
          line,
        },
        assign(best, { kind: "index", target: list, index: makeInt(0, line), line }, line),
        {
          kind: "for",
          target: item,
          iter: list,
          body: [{ kind: "if", branches: [{ cond: better, body: [assign(best, nameOf(item, line), line)], line }], elseBody: null, line }],
          line,
        },
      );
      return best;
    }

    if (e.kind === "contains") {
      // 含まれているか：found = False / for item in a: if item == x: found = True
      // x に関数の呼出しがあると、for の中で何回も呼ぶことになる（Python では1回）ので、訳さない
      if (containsCall(e.item)) {
        fail(line, "in の左で、関数を呼ぶ形は訳せません（先に変数に入れてください。例：v = f(x) のあとに v in a）");
      }
      const list = this.iterable(e.list, pre, line);
      // not in のときは、求めた結果をひっくり返して使うので、代入先には直接入れない
      const found = (e.negated ? null : into) ?? nameOf(this.fresh("found"), line);
      const item = this.fresh("item");
      const same: PyExpr = { kind: "compare", left: nameOf(item, line), ops: ["=="], rights: [e.item], line };
      pre.push(
        { kind: "note", key: "contains", text: "x in a（含まれているか）は，for で1つずつ比べて，結果を論理型の変数に入れる形にしました", line },
        assign(found, { kind: "bool", value: false, line }, line),
        {
          kind: "for",
          target: item,
          iter: list,
          body: [
            {
              kind: "if",
              branches: [{ cond: same, body: [assign(found, { kind: "bool", value: true, line }, line)], line }],
              elseBody: null,
              line,
            },
          ],
          line,
          search: true,
        },
      );
      return e.negated ? { kind: "unary", op: "not", operand: found, line } : found;
    }
    return e;
  }

  /**
   * 内包表記を、「空のリストに、for で1つずつ追加する」形に開く。
   *
   *   b = [x * 2 for x in a if x > 0]        b = []
   *                                     →    for x in a:
   *                                              if x > 0:
   *                                                  b.append(x * 2)
   *
   * 代入先が、内包表記の中にも出てくるとき（a = [x * 2 for x in a]）は、先に a を空にすると元の値が消えてしまうので、
   * 新しい変数（result）に作ってから、最後に代入します。代入先が変数でないとき（self.items = […]、m[i] = […]）も同じです。
   *
   * @param target 代入先
   * @param comp 内包表記
   */
  private expandComprehension(target: PyExpr, comp: Extract<PyExpr, { kind: "listcomp" }>, line: number): PyStmt[] {
    const direct = target.kind === "name" && !mentions(comp, target.id);
    const dest = direct ? target : nameOf(this.fresh("result"), line);
    const pre: PyStmt[] = [];
    const isRange = comp.iter.kind === "call" && comp.iter.func === "range";
    const iter = isRange ? comp.iter : this.iterable(comp.iter, pre, line);
    const append: PyStmt = { kind: "expr", expr: { kind: "method", target: dest, name: "append", args: [comp.element], line }, line };
    const body: PyStmt[] = comp.cond
      ? [{ kind: "if", branches: [{ cond: comp.cond, body: [append], line }], elseBody: null, line }]
      : [append];
    const stmts: PyStmt[] = [
      {
        kind: "note",
        key: "listcomp",
        text: `内包表記は，空の配列に for で1つずつ追加する形にしました（内包表記の変数 ${comp.variable} は，ふつうの変数になります）`,
        line,
      },
      ...pre,
      assign(dest, { kind: "list", elements: [], line }, line),
      { kind: "for", target: comp.variable, iter, body, line },
    ];
    if (!direct) stmts.push(assign(target, dest, line));
    // できた文も、もう一度書き直す（要素の式や条件に sum( ) や in があるかもしれない）
    return this.block(stmts);
  }
}

/**
 * 書き直せなかった書き方が残っていないかを確かめる（残っていたら、どう書けばよいかを添えてエラーにする）。
 * while の条件・elif の条件・内包表記の中など、「直前に for を置く」ことができない場所に書かれたものが残ります。
 */
function checkLeftover(stmts: PyStmt[]): void {
  const checkExpr = (expr: PyExpr): void => {
    if (expr.kind === "listcomp") {
      fail(expr.line, "内包表記は、x = [式 for 変数 in …]・return [式 for 変数 in …] の形でだけ訳せます（ほかの場所では、先に変数に入れてください）");
    }
    if (expr.kind === "ifexp") {
      fail(
        expr.line,
        "「x if 条件 else y」（条件式）は、代入の右・return の値・print の引数にそのまま書いた形でだけ訳せます（式の途中や、ほかの場所では、if 文で書いてください）",
      );
    }
    if (expr.kind === "contains") {
      fail(
        expr.line,
        "in（含まれているかを調べる演算子）は、while・elif の条件や、内包表記・条件式の中では訳せません（先に found = x in a のように、結果を変数に入れてください）",
      );
    }
    if (expr.kind === "call" && expr.keywords.length === 0 && expr.args.length === 1 && ["sum", "max", "min"].includes(expr.func)) {
      fail(
        expr.line,
        `${expr.func}(リスト) は、while・elif の条件や、内包表記・条件式の中では訳せません（先に v = ${expr.func}(a) のように、結果を変数に入れてください）`,
      );
    }
    childExprs(expr).forEach(checkExpr);
  };
  for (const stmt of stmts) {
    stmtExprs(stmt).forEach(checkExpr);
    for (const body of childBodies(stmt)) checkLeftover(body);
    if (stmt.kind === "class") for (const method of stmt.methods) checkLeftover(method.body);
  }
}
