/*
  ================================================================
  擬似言語の実行エンジン：実行（interpreter）
  ================================================================
  構文解析でできた木（AST。ast.ts）を、上からたどりながら1文ずつ実行します。
  このように、プログラムを別の言語に変換せず、その場で読みながら動かすしくみを「インタプリタ」といいます。

  ■ なぜ eval や new Function を使わないのか（セキュリティ）
    擬似言語を JavaScript の文字列に書き換えて eval（文字列を JavaScript として実行する機能）で動かす方法も
    ありますが、使いません。利用者が書いた文字列を JavaScript として実行すると、書き方しだいで
    ページの中のデータ（ログイン情報など）を読んだり、外へ送ったりできてしまうおそれがあるからです。
    このファイルでは、木の種類ごとに「何をするか」を自分で書いているので、
    擬似言語にできること（計算・代入・出力）以外は、どう書いても起こりません。

  ■ 値の扱いの決まり（根拠）
    ・配列は「参照」で渡す：手続に配列を渡して中で書き換えると、呼び出した側の配列も変わります。
      問題プールに、引数の配列を書き換える手続が多くあるためです（alg-0011 のバブルソートなど）。
      「b ← a」と配列を代入したときも、a と b は同じ配列を指します。
    ・「a ÷ b の商」は整数の商（小数点以下を切り捨て。alg-0045 の問題文「小数点以下は切り捨てる」）。
      「a ÷ b」は、そのままの割り算で、割り切れなければ小数になります（alg-0059「実数として計算する」）。
      小数を整数型の変数に入れようとするとエラーにして、「の商」の書き忘れに気づけるようにしています。
    ・and と or は、左だけで結果が決まるときは右を計算しません（短絡評価といいます）。
      alg-0023 の注記「listHead が未定義のときは，x < listHead.val は評価しないものとする」に合わせています。
    ・変数は、使う前に宣言が必要です。宣言しただけで値を入れていない変数は「未定義」です（IPA の記述形式）。
    ・手続・関数の中から見える変数は、その中で宣言した変数・引数と、「大域:」の変数だけです。

  ■ 止まらないプログラムへの備え
    文を1つ実行するたび・繰返しの条件を1回確かめるたびに数を数え、上限（maxSteps）を超えたら止めます。
    ブラウザの JavaScript は、計算が終わるまで画面が動かなくなるので、無限ループを必ず止める必要があります。
*/

import type { BinaryOp, Expr, Procedure, Program, Stmt, TypeRef } from "./ast";
import { fail } from "./errors";
import type { PseudoValue, RunOptions, TraceStep } from "./types";
import { checkType, cloneValue, describeValue, elementType, formatNumber, formatOutput, formatValue } from "./values";

/** 変数1つ：いまの値と、宣言された型 */
type Variable = { value: PseudoValue; type: TypeRef };

/**
 * 変数の入れ物（変数名 → 変数）。手続・関数を1回呼ぶごとに1つ作ります。
 * 再帰で同じ関数を何回も呼んでも、呼出しごとに別の入れ物になるので、変数が混ざりません。
 * Map は「名前 → 値」の対応表で、入れた順番を覚えています（トレース表の列の順に使えます）。
 */
type Frame = Map<string, Variable>;

/**
 * 文を実行した結果の「合図」。
 *   null       … ふつうに終わった（次の文へ進む）
 *   "break"    … 「繰返し処理を終了する」が実行された（いちばん内側の繰返しを抜ける）
 *   { value }  … return が実行された（手続・関数を抜ける。value は戻り値で、値なしの return なら undefined）
 * 文の中の文（if の中の return など）から外側へ、「抜ける」ことを伝えるために使います。
 */
type Signal = null | "break" | { value: PseudoValue | undefined };

/** 実行が最後まで進んだときの結果（エラーのときは PseudoFailure が投げられる） */
export type Outcome = { returnValue: PseudoValue | undefined };

/** 配列を作るときの要素数の上限（{n個の 0} で大きすぎる数を書いて、メモリを使い切らないようにする） */
const MAX_ARRAY_SIZE = 1000000;

/**
 * 実行の本体。
 * 出力・トレース・実行した文の数は、エラーで止まったときにも外から読めるように、公開の項目にしています。
 */
export class Interpreter {
  /** 出力された文字列 */
  readonly output: string[] = [];
  /** トレース（実行した行ごとの変数の値） */
  readonly trace: TraceStep[] = [];
  /** 実行した文の数 */
  steps = 0;
  /** トレースを上限で打ち切ったか */
  traceTruncated = false;
  /** いま実行している行（思いがけないエラーが起きたときに、場所を知らせるため） */
  currentLine = 1;

  private readonly program: Program;
  private readonly arrayBase: 0 | 1;
  private readonly maxSteps: number;
  private readonly maxTraceSteps: number;
  private readonly maxCallDepth: number;
  private readonly entry: RunOptions["entry"];
  private readonly presetGlobals: Record<string, PseudoValue>;

  /** 大域変数の入れ物 */
  private readonly globals: Frame = new Map();
  /** 手続・関数の外に書かれた文のための入れ物（「大域:」を付けずに外で宣言した変数が入る） */
  private readonly topFrame: Frame = new Map();
  /** 手続・関数の名前 → 宣言 */
  private readonly procedures = new Map<string, Procedure>();
  /** いまの呼出しの深さ（手続・関数の中から、さらに呼んだ回数） */
  private callDepth = 0;

  /**
   * @param program 構文解析の結果
   * @param options 実行の設定（省略した項目は、既定の値を使う）
   */
  constructor(program: Program, options: RunOptions = {}) {
    this.program = program;
    this.arrayBase = options.arrayBase ?? 1;
    this.maxSteps = options.maxSteps ?? 100000;
    this.maxTraceSteps = options.maxTraceSteps ?? 2000;
    this.maxCallDepth = options.maxCallDepth ?? 300;
    this.entry = options.entry;
    this.presetGlobals = options.globals ?? {};
    for (const procedure of program.procedures) this.procedures.set(procedure.name, procedure);
  }

  /**
   * プログラムを実行する。
   * entry の指定がなければ、手続・関数の外の文を上から実行します。
   * 指定があれば、「大域:」の宣言だけを実行してから、その手続・関数を呼びます。
   */
  run(): Outcome {
    if (!this.entry) {
      for (const stmt of this.program.topLevel) {
        const signal = this.execute(stmt, this.topFrame);
        if (signal !== null && signal !== "break") return { returnValue: signal.value };
      }
      this.checkPresetGlobals();
      return { returnValue: undefined };
    }

    for (const stmt of this.program.topLevel) {
      if (stmt.kind === "decl" && stmt.global) this.execute(stmt, this.topFrame);
    }
    this.checkPresetGlobals();
    const procedure = this.procedures.get(this.entry.name);
    const line = procedure ? procedure.line : 1;
    // 画面側から受け取った配列を、実行中の書き換えで変えてしまわないように、複製してから渡す
    const args = this.entry.args.map(cloneValue);
    return { returnValue: this.callProcedure(this.entry.name, args, line) };
  }

  /** 設定の globals に、プログラムで「大域:」と宣言されていない名前があれば知らせる（名前の打ちまちがいに気づけるように） */
  private checkPresetGlobals(): void {
    for (const name of Object.keys(this.presetGlobals)) {
      if (!this.globals.has(name)) {
        fail("runtime", 1, `大域変数 ${name} に値を入れる設定ですが、プログラムに「大域: … ${name}」の宣言がありません`);
      }
    }
  }

  /**
   * 設定の globals に、その名前の値があるか。
   * 「name in オブジェクト」と書くと、constructor のような、もとから備わっている名前まで「ある」と判定されるので、
   * 自分で入れた項目だけを調べる hasOwnProperty を使います。
   */
  private hasPreset(name: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.presetGlobals, name);
  }

  // ---------------------------------------------------------------
  // 数える・記録する
  // ---------------------------------------------------------------

  /** 実行した文を1つ数える。上限を超えたら、無限ループとみなして止める */
  private tick(line: number): void {
    this.currentLine = line;
    this.steps += 1;
    if (this.steps > this.maxSteps) {
      fail(
        "limit",
        line,
        `実行した文の数が上限（${this.maxSteps}）を超えたので、止めました。繰返しが終わらない条件になっていないか、確かめてください`,
      );
    }
  }

  /**
   * トレースを1行分、記録する：この行を実行した直後の、見えている変数の値。
   * 「見えている変数」は、いまの手続・関数の中の変数と、大域変数です（同じ名前なら、中の変数が優先）。
   */
  private record(line: number, frame: Frame): void {
    if (this.trace.length >= this.maxTraceSteps) {
      this.traceTruncated = true;
      return;
    }
    const vars: Record<string, string> = {};
    for (const [name, variable] of frame) vars[name] = formatValue(variable.value);
    for (const [name, variable] of this.globals) {
      if (!(name in vars)) vars[name] = formatValue(variable.value);
    }
    this.trace.push({ line, vars });
  }

  // ---------------------------------------------------------------
  // 変数
  // ---------------------------------------------------------------

  /** 変数を探す：まず、いまの手続・関数の中、なければ大域変数。どちらにもなければエラー */
  private lookup(name: string, frame: Frame, line: number): Variable {
    const found = frame.get(name) ?? this.globals.get(name);
    if (found) return found;
    if (this.topFrame.has(name)) {
      fail(
        "runtime",
        line,
        `変数 ${name} は、手続・関数の外で宣言されているので、ここからは使えません。どの手続・関数からも使うには「大域: 整数型: ${name}」のように「大域:」を付けて宣言します`,
      );
    }
    return fail(
      "runtime",
      line,
      `未定義の変数 ${name} を使っています。使う前に「整数型: ${name}」のように宣言してください（名前の打ちまちがいのこともあります）`,
    );
  }

  /** 変数に値を入れる（型に合うかを確かめてから） */
  private store(variable: Variable, name: string, value: PseudoValue, line: number): void {
    const problem = checkType(variable.type, value);
    if (problem) fail("runtime", line, `${variable.type.text}の変数 ${name} に、${problem}`);
    variable.value = value;
  }

  // ---------------------------------------------------------------
  // 文の実行
  // ---------------------------------------------------------------

  /** 文の並びを順に実行する。途中で break や return の合図が出たら、そこでやめて合図を返す */
  private executeBlock(body: Stmt[], frame: Frame): Signal {
    for (const stmt of body) {
      const signal = this.execute(stmt, frame);
      if (signal !== null) return signal;
    }
    return null;
  }

  /**
   * 文を1つ実行する。
   *
   * @param stmt 実行する文
   * @param frame いまの変数の入れ物
   * @returns 合図（ふつうは null）
   */
  private execute(stmt: Stmt, frame: Frame): Signal {
    this.tick(stmt.line);
    switch (stmt.kind) {
      case "decl": {
        const target = stmt.global ? this.globals : frame;
        for (const item of stmt.items) {
          if (target.has(item.name)) {
            fail("runtime", stmt.line, `変数 ${item.name} は、もう宣言されています（同じ名前を2回宣言できません）`);
          }
          // 初期値がなければ「未定義」。大域変数で、設定に値があれば、それを優先する
          let value: PseudoValue = null;
          if (stmt.global && this.hasPreset(item.name)) value = cloneValue(this.presetGlobals[item.name]);
          else if (item.init) value = this.evaluate(item.init, frame);
          const variable: Variable = { value: null, type: stmt.type };
          this.store(variable, item.name, value, stmt.line);
          target.set(item.name, variable);
        }
        this.record(stmt.line, frame);
        return null;
      }

      case "assign": {
        const value = this.evaluate(stmt.value, frame);
        this.assign(stmt.target, value, frame);
        this.record(stmt.line, frame);
        return null;
      }

      case "call": {
        // 手続の呼出し：戻り値があっても使わない
        if (stmt.expr.kind === "call") {
          const args = stmt.expr.args.map((arg) => this.evaluate(arg, frame));
          this.callProcedure(stmt.expr.name, args, stmt.line);
        } else {
          this.evaluate(stmt.expr, frame);
        }
        this.record(stmt.line, frame);
        return null;
      }

      case "if": {
        // 条件を上から順に確かめ、最初に真になったものの処理だけを実行する（IPA の記述形式）
        for (const branch of stmt.branches) {
          const cond = this.evaluateCondition(branch.cond, frame, "if の条件");
          this.record(branch.line, frame);
          if (cond) return this.executeBlock(branch.body, frame);
        }
        return stmt.elseBody ? this.executeBlock(stmt.elseBody, frame) : null;
      }

      case "while": {
        for (;;) {
          const cond = this.evaluateCondition(stmt.cond, frame, "while の条件");
          this.record(stmt.line, frame);
          if (!cond) return null;
          const signal = this.executeBlock(stmt.body, frame);
          if (signal === "break") return null;
          if (signal !== null) return signal;
          this.tick(stmt.line); // 次の条件の確認も1回と数える（中身が空の無限ループも止められるように）
        }
      }

      case "doWhile": {
        // 後判定：先に処理を実行してから、条件を確かめる（だから、処理は少なくとも1回は実行される）
        for (;;) {
          const signal = this.executeBlock(stmt.body, frame);
          if (signal === "break") return null;
          if (signal !== null) return signal;
          this.tick(stmt.condLine);
          const cond = this.evaluateCondition(stmt.cond, frame, "do 〜 while の条件");
          this.record(stmt.condLine, frame);
          if (!cond) return null;
        }
      }

      case "for":
        return this.executeFor(stmt, frame);

      case "return": {
        const value = stmt.value ? this.evaluate(stmt.value, frame) : undefined;
        this.record(stmt.line, frame);
        return { value };
      }

      case "break":
        this.record(stmt.line, frame);
        return "break";

      case "output": {
        const values = stmt.items.map((item) => this.evaluate(item, frame));
        const texts = values.map(formatOutput);
        if (stmt.mode === "each") this.output.push(...texts);
        else this.output.push(texts.join(stmt.mode === "comma" ? "," : ""));
        this.record(stmt.line, frame);
        return null;
      }

      case "append": {
        const array = this.evaluateArray(stmt.target, frame, "末尾に追加する先");
        const value = this.evaluate(stmt.value, frame);
        this.checkElement(stmt.target, 1, value, frame, stmt.line);
        if (array.length >= MAX_ARRAY_SIZE) {
          fail("limit", stmt.line, `配列の要素数が上限（${MAX_ARRAY_SIZE}）を超えるので、追加できません`);
        }
        array.push(value);
        this.record(stmt.line, frame);
        return null;
      }

      case "removeLast":
      case "removeFirst": {
        const array = this.evaluateArray(stmt.target, frame, "要素を削除する先");
        if (array.length === 0) {
          fail("runtime", stmt.line, `配列 ${this.nameOf(stmt.target)} は空（要素数 0）なので、要素を削除できません`);
        }
        if (stmt.kind === "removeLast") array.pop();
        else array.shift(); // 先頭を取り除く。後ろの要素は1つずつ前に詰まる
        this.record(stmt.line, frame);
        return null;
      }

      default:
        return null;
    }
  }

  /**
   * for 文を実行する：for (i を A から B まで C ずつ増やす)
   *   1. i に A を入れる
   *   2. i ≦ B（減らすときは i ≧ B）でなければ終わる
   *   3. 中身を実行する
   *   4. i に C を足して（減らすときは引いて）、2 に戻る
   * 終わりの値 B と増分 C は、2 と 4 のたびに計算し直します（while で書き直したときと同じ動きにするため）。
   * 繰返しが終わったあとの i は、B を1回分こえた値になります（中断したときは、そのときの値のまま。alg-0066）。
   */
  private executeFor(stmt: Extract<Stmt, { kind: "for" }>, frame: Frame): Signal {
    const variable = this.lookup(stmt.varName, frame, stmt.line);
    const word = stmt.direction === "up" ? "増やす" : "減らす";
    this.store(variable, stmt.varName, this.evaluateNumber(stmt.from, frame, "for の初めの値"), stmt.line);
    for (;;) {
      const current = variable.value;
      if (typeof current !== "number") {
        return fail("runtime", stmt.line, `for の変数 ${stmt.varName} の値が数ではなくなりました（${describeValue(current)}）`);
      }
      const to = this.evaluateNumber(stmt.to, frame, "for の終わりの値");
      this.record(stmt.line, frame);
      const inRange = stmt.direction === "up" ? current <= to : current >= to;
      if (!inRange) return null;

      const signal = this.executeBlock(stmt.body, frame);
      if (signal === "break") return null;
      if (signal !== null) return signal;

      const step = this.evaluateNumber(stmt.step, frame, `for の「ずつ${word}」の数`);
      if (step <= 0) {
        // 0 以下だと変数が進まず、繰返しが終わらなくなる
        fail("runtime", stmt.line, `for の「${formatNumber(step)} ずつ${word}」の数は、1 以上にしてください`);
      }
      const now = variable.value;
      if (typeof now !== "number") {
        return fail("runtime", stmt.line, `for の変数 ${stmt.varName} の値が数ではなくなりました（${describeValue(now)}）`);
      }
      this.store(variable, stmt.varName, stmt.direction === "up" ? now + step : now - step, stmt.line);
      this.tick(stmt.line);
    }
  }

  /**
   * 代入する：代入先が変数か、配列の要素かで分ける。
   *
   * @param target 代入先の式（変数・配列の要素）
   * @param value 入れる値
   */
  private assign(target: Expr, value: PseudoValue, frame: Frame): void {
    if (target.kind === "var") {
      this.store(this.lookup(target.name, frame, target.line), target.name, value, target.line);
      return;
    }
    if (target.kind === "index") {
      const { array, position } = this.locate(target, frame);
      this.checkElement(target.target, target.indices.length, value, frame, target.line);
      array[position] = value;
      return;
    }
    this.unsupportedClass(target.line);
  }

  /**
   * 配列の要素に入れようとしている値が、配列の型に合うかを確かめる。
   * 式をさかのぼって、もとの変数（例：m[i, j] なら m）の型から、要素の型を求めます。
   *
   * @param arrayExpr 配列を表す式（data、graph[v] など）
   * @param extra この式に、さらにいくつ要素番号を付けた場所に入れるか
   */
  private checkElement(arrayExpr: Expr, extra: number, value: PseudoValue, frame: Frame, line: number): void {
    let count = extra;
    let root = arrayExpr;
    while (root.kind === "index") {
      count += root.indices.length;
      root = root.target;
    }
    if (root.kind !== "var") return;
    const variable = frame.get(root.name) ?? this.globals.get(root.name);
    if (!variable) return;
    const type = elementType(variable.type, count);
    if (!type) return;
    const problem = checkType(type, value);
    if (problem) fail("runtime", line, `${variable.type.text} ${root.name} の要素に、${problem}`);
  }

  // ---------------------------------------------------------------
  // 配列
  // ---------------------------------------------------------------

  /** 式を、メッセージに出す名前にする（例：data、graph[…]） */
  private nameOf(expr: Expr): string {
    if (expr.kind === "var") return expr.name;
    if (expr.kind === "index") return `${this.nameOf(expr.target)}[…]`;
    return "（式）";
  }

  /** 式を計算して、配列であることを確かめる。配列でなければエラー */
  private evaluateArray(expr: Expr, frame: Frame, role: string): PseudoValue[] {
    const value = this.evaluate(expr, frame);
    if (Array.isArray(value)) return value;
    const name = this.nameOf(expr);
    if (value === null) {
      return fail(
        "runtime",
        expr.line,
        `${role}の ${name} は未定義です（配列が入っていません）。先に「${name} ← {}」のように配列を入れてください`,
      );
    }
    if (typeof value === "string") {
      return fail(
        "runtime",
        expr.line,
        `${name} は文字列なので、配列のようには使えません。文字列の i 文字目は「${name} の i 文字目の文字」と書きます`,
      );
    }
    return fail("runtime", expr.line, `${role}の ${name} は配列ではありません（${describeValue(value)}）`);
  }

  /**
   * 要素番号を確かめて、配列の中の位置（0 から数えた番号）に直す。
   * 擬似言語の要素番号は 1 から（設定によっては 0 から）始まりますが、JavaScript の配列は必ず 0 からなので、
   * ここで arrayBase の分だけずらします。
   */
  private toPosition(array: PseudoValue[], index: PseudoValue, name: string, line: number): number {
    if (index === null) fail("runtime", line, `配列 ${name} の要素番号が未定義です（値の入っていない変数を使っています）`);
    if (typeof index !== "number" || !Number.isInteger(index)) {
      fail("runtime", line, `配列 ${name} の要素番号は整数で書きます（${describeValue(index)} になっています）`);
    }
    const position = index - this.arrayBase;
    if (position < 0 || position >= array.length) {
      const range =
        array.length === 0
          ? `配列 ${name} は空（要素数 0）です`
          : `${this.arrayBase}〜${this.arrayBase + array.length - 1}`;
      fail("runtime", line, `配列 ${name} の要素番号 ${index} は範囲の外です（${range}）`);
    }
    return position;
  }

  /**
   * 配列の要素の場所を求める：data[i]、m[i, j]、graph[v][k]。
   * 要素番号が2つ（m[i, j]）のときは、まず i 行目の配列を取り出し、その中の j 番目を指します。
   *
   * @returns array は最後の要素番号を当てはめる配列、position はその中の位置（0 から）
   */
  private locate(expr: Extract<Expr, { kind: "index" }>, frame: Frame): { array: PseudoValue[]; position: number } {
    const name = this.nameOf(expr.target);
    let array = this.evaluateArray(expr.target, frame, "要素番号を付けた");
    for (let i = 0; i < expr.indices.length; i += 1) {
      const index = this.evaluate(expr.indices[i], frame);
      const position = this.toPosition(array, index, name, expr.line);
      if (i === expr.indices.length - 1) return { array, position };
      const inner = array[position];
      if (!Array.isArray(inner)) {
        return fail(
          "runtime",
          expr.line,
          `${name} は二次元配列ではないので、要素番号を「行, 列」の2つ書くことはできません`,
        );
      }
      array = inner;
    }
    return fail("runtime", expr.line, "配列の要素番号がありません");
  }

  // ---------------------------------------------------------------
  // 式の計算
  // ---------------------------------------------------------------

  /** 式を計算して、論理型（true / false）であることを確かめる（if・while の条件に使う） */
  private evaluateCondition(expr: Expr, frame: Frame, role: string): boolean {
    const value = this.evaluate(expr, frame);
    if (typeof value !== "boolean") {
      return fail(
        "runtime",
        expr.line,
        `${role}は true か false になる式（例：x > 0）で書きます（${describeValue(value)} になっています）`,
      );
    }
    return value;
  }

  /** 式を計算して、数であることを確かめる */
  private evaluateNumber(expr: Expr, frame: Frame, role: string): number {
    return this.requireNumber(this.evaluate(expr, frame), expr, role);
  }

  /** 値が数であることを確かめる。未定義なら「値を入れる前に使っている」ことを知らせる */
  private requireNumber(value: PseudoValue, expr: Expr, role: string): number {
    if (typeof value === "number") return value;
    if (value === null) {
      const subject = expr.kind === "var" ? `変数 ${expr.name} ` : expr.kind === "index" ? `${this.nameOf(expr)} ` : "式";
      return fail(
        "runtime",
        expr.line,
        `${role}に使った${subject}の値が未定義です。値を代入する前に使っていないか、確かめてください`,
      );
    }
    return fail("runtime", expr.line, `${role}には数が必要ですが、${describeValue(value)} になっています`);
  }

  /** 値が整数であることを確かめる（ビットの演算など） */
  private requireInteger(value: PseudoValue, expr: Expr, role: string): number {
    const n = this.requireNumber(value, expr, role);
    if (!Number.isInteger(n)) fail("runtime", expr.line, `${role}には整数が必要ですが、${formatNumber(n)} になっています`);
    return n;
  }

  /**
   * 式を計算して、値を返す。式の種類（kind）ごとに処理を分けます。
   *
   * @param expr 計算する式
   * @param frame いまの変数の入れ物
   */
  private evaluate(expr: Expr, frame: Frame): PseudoValue {
    switch (expr.kind) {
      case "num":
      case "str":
      case "bool":
        return expr.value;
      case "undef":
        return null;
      case "var":
        return this.lookup(expr.name, frame, expr.line).value;

      case "index": {
        const { array, position } = this.locate(expr, frame);
        return array[position];
      }

      case "member":
      case "methodCall":
        return this.unsupportedClass(expr.line);

      case "call": {
        const args = expr.args.map((arg) => this.evaluate(arg, frame));
        const value = this.callProcedure(expr.name, args, expr.line);
        if (value === undefined) {
          return fail(
            "runtime",
            expr.line,
            `手続 ${expr.name} は値を返さないので、式の中では使えません（値を返すには「○整数型: ${expr.name}(…)」のように戻り値の型を書き、return で値を返します）`,
          );
        }
        return value;
      }

      case "unary": {
        const value = this.evaluate(expr.operand, frame);
        if (expr.op === "not") {
          if (typeof value !== "boolean") {
            fail("runtime", expr.line, `not には true か false が必要ですが、${describeValue(value)} になっています`);
          }
          return !value;
        }
        const n = this.requireNumber(value, expr.operand, `「${expr.op === "-" ? "−" : "+"}」の計算`);
        return expr.op === "-" ? -n : n;
      }

      case "binary":
        return this.evaluateBinary(expr, frame);

      case "isUndef": {
        const isUndefined = this.evaluate(expr.operand, frame) === null;
        return expr.negate ? !isUndefined : isUndefined;
      }

      case "length":
        return this.evaluateLength(expr, frame);

      case "charAt": {
        const text = this.evaluate(expr.target, frame);
        const name = this.nameOf(expr.target);
        if (typeof text !== "string") {
          return fail(
            "runtime",
            expr.line,
            `「〜 文字目の文字」は文字列に使います（${name} は ${describeValue(text)} です）`,
          );
        }
        const position = this.requireInteger(this.evaluate(expr.position, frame), expr.position, "「〜 文字目」の数");
        // Array.from は文字列を1文字ずつに分ける（絵文字などの特別な文字も、正しく1文字として数えるため）
        const chars = Array.from(text);
        if (position < 1 || position > chars.length) {
          const range = chars.length === 0 ? "文字列は空です" : `1〜${chars.length} 文字目まであります`;
          fail("runtime", expr.line, `文字列 ${name} の ${position} 文字目はありません（${range}）`);
        }
        return chars[position - 1]; // 「1 文字目」は先頭の文字。配列の要素番号の設定（arrayBase）とは関係なく 1 から
      }

      case "arrayLit":
        return expr.elements.map((element) => this.evaluate(element, frame));

      case "arrayFill": {
        const count = this.requireCount(this.evaluate(expr.count, frame), expr.count, "「〜個の」の数");
        const value = this.evaluate(expr.value, frame);
        return this.fill(count, value);
      }

      case "arrayFill2": {
        const rows = this.requireCount(this.evaluate(expr.rows, frame), expr.rows, "「〜行」の数");
        const cols = this.requireCount(this.evaluate(expr.cols, frame), expr.cols, "「〜列」の数");
        if (rows * cols > MAX_ARRAY_SIZE) {
          fail("limit", expr.line, `配列の要素数が上限（${MAX_ARRAY_SIZE}）を超えるので、作れません`);
        }
        const value = this.evaluate(expr.value, frame);
        return this.fill(rows, this.fill(cols, value));
      }

      default:
        return null;
    }
  }

  /** 配列の個数（0 以上の整数で、上限以下）であることを確かめる */
  private requireCount(value: PseudoValue, expr: Expr, role: string): number {
    const count = this.requireInteger(value, expr, role);
    if (count < 0) fail("runtime", expr.line, `${role}は 0 以上にしてください（${count} になっています）`);
    if (count > MAX_ARRAY_SIZE) {
      fail("limit", expr.line, `配列の要素数が上限（${MAX_ARRAY_SIZE}）を超えるので、作れません`);
    }
    return count;
  }

  /**
   * 同じ値を count 個並べた配列を作る。
   * 値が配列のとき（二次元配列の1行分）は、要素ごとに複製します。
   * 同じ配列を使い回すと、1行を書き換えたときに全部の行が変わってしまうためです。
   */
  private fill(count: number, value: PseudoValue): PseudoValue[] {
    const result: PseudoValue[] = [];
    for (let i = 0; i < count; i += 1) result.push(cloneValue(value));
    return result;
  }

  /** 「〜の要素数」「〜の行数」「〜の列数」「〜の文字数」を計算する */
  private evaluateLength(expr: Extract<Expr, { kind: "length" }>, frame: Frame): number {
    if (expr.what === "文字数") {
      const text = this.evaluate(expr.target, frame);
      if (typeof text !== "string") {
        return fail(
          "runtime",
          expr.line,
          `「の文字数」は文字列に使います（${this.nameOf(expr.target)} は ${describeValue(text)} です）`,
        );
      }
      return Array.from(text).length;
    }
    const array = this.evaluateArray(expr.target, frame, `「の${expr.what}」を調べる`);
    if (expr.what !== "列数") return array.length; // 要素数、行数（二次元配列の行数＝外側の配列の要素数）
    // 列数＝1行目の要素数（行が1つもなければ 0）
    if (array.length === 0) return 0;
    const firstRow = array[0];
    if (!Array.isArray(firstRow)) {
      return fail("runtime", expr.line, `「の列数」は二次元配列に使います（${this.nameOf(expr.target)} は一次元の配列です）`);
    }
    return firstRow.length;
  }

  /** 二項演算（a + b、a ≦ b、a and b など）を計算する */
  private evaluateBinary(expr: Extract<Expr, { kind: "binary" }>, frame: Frame): PseudoValue {
    const op = expr.op;

    // and・or：左だけで結果が決まるなら、右は計算しない（短絡評価。ファイルの先頭の説明を参照）
    if (op === "and" || op === "or") {
      const left = this.requireBoolean(this.evaluate(expr.left, frame), expr.left, op);
      if (op === "and" && !left) return false;
      if (op === "or" && left) return true;
      return this.requireBoolean(this.evaluate(expr.right, frame), expr.right, op);
    }

    const left = this.evaluate(expr.left, frame);
    const right = this.evaluate(expr.right, frame);

    // 等しい・等しくない：どんな値どうしでも比べられる（未定義どうしは等しい。配列は「同じ配列を指しているか」）
    if (op === "=") return left === right;
    if (op === "≠") return left !== right;

    // 大小の比較：数どうしか、文字どうし（文字は辞書の順）
    if (op === "<" || op === "≦" || op === ">" || op === "≧") {
      return this.compare(op, left, right, expr);
    }

    // ＋：どちらかが文字列なら、つなげる（alg-0042「out ← out + c + str(cnt)」）
    if (op === "+" && (typeof left === "string" || typeof right === "string")) {
      if (left === null || right === null) {
        const side = left === null ? expr.left : expr.right;
        this.requireNumber(null, side, "「+」で文字列につなげる値"); // 未定義のエラーを出す
      }
      return formatOutput(left) + formatOutput(right);
    }

    const label = `「${this.symbolOf(op)}」の計算`;
    const a = this.requireNumber(left, expr.left, label);
    const b = this.requireNumber(right, expr.right, label);
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        if (b === 0) fail("runtime", expr.line, "0 で割ることはできません（÷ の右が 0 になっています）");
        return a / b; // 割り切れなければ小数になる
      case "quot":
        if (b === 0) fail("runtime", expr.line, "0 で割ることはできません（÷ の右が 0 になっています）");
        return Math.trunc(a / b); // 商：小数点以下を切り捨てる
      case "mod":
        if (b === 0) fail("runtime", expr.line, "0 で割った余りは求められません（mod の右が 0 になっています）");
        // 余り。a = b × 商 + 余り（商は切り捨て）が成り立つ値。JavaScript の % と同じで、符号は a に合わせる
        return a % b;
      default: {
        // ビットごとの演算は、整数どうしで行う
        const x = this.requireInteger(a, expr.left, label);
        const y = this.requireInteger(b, expr.right, label);
        if (op === "∧") return x & y;
        if (op === "∨") return x | y;
        if (op === "<<") return x << y;
        return x >> y;
      }
    }
  }

  /** 演算子を、メッセージに出す形にする */
  private symbolOf(op: BinaryOp): string {
    if (op === "-") return "−";
    if (op === "quot") return "÷ … の商";
    return op;
  }

  /** 値が論理型（true / false）であることを確かめる（and・or の両側） */
  private requireBoolean(value: PseudoValue, expr: Expr, op: string): boolean {
    if (typeof value !== "boolean") {
      return fail(
        "runtime",
        expr.line,
        `${op} の両側には、true か false になる式を書きます（${describeValue(value)} になっています）`,
      );
    }
    return value;
  }

  /** 大小を比べる（＜ ≦ ＞ ≧） */
  private compare(op: "<" | "≦" | ">" | "≧", left: PseudoValue, right: PseudoValue, expr: Expr & { kind: "binary" }): boolean {
    const bothNumbers = typeof left === "number" && typeof right === "number";
    const bothStrings = typeof left === "string" && typeof right === "string";
    if (!bothNumbers && !bothStrings) {
      if (left === null) this.requireNumber(left, expr.left, "大小の比較");
      if (right === null) this.requireNumber(right, expr.right, "大小の比較");
      fail(
        "runtime",
        expr.line,
        `大小は、数どうしか文字どうしでしか比べられません（${describeValue(left)} と ${describeValue(right)} を比べています）`,
      );
    }
    const a = left as number | string;
    const b = right as number | string;
    if (op === "<") return a < b;
    if (op === "≦") return a <= b;
    if (op === ">") return a > b;
    return a >= b;
  }

  /** クラス（メンバ変数・メソッド）を使う書き方は、第1段階では実行できないことを知らせる */
  private unsupportedClass(line: number): never {
    return fail(
      "runtime",
      line,
      "「.」を使う書き方（クラスのメンバ変数・メソッド）は、まだ実行できません",
    );
  }

  // ---------------------------------------------------------------
  // 手続・関数の呼出し
  // ---------------------------------------------------------------

  /**
   * 手続・関数を呼び出す。
   *   1. 名前から宣言を探す（なければ、はじめから用意してある関数 max・min など）
   *   2. 新しい変数の入れ物を作り、引数の値を入れる
   *   3. 中身を実行する
   *   4. return の値を返す
   *
   * @param name 手続・関数の名前
   * @param args 引数の値（計算済み）
   * @param line 呼び出した行（エラーの場所に使う）
   * @returns 戻り値。値を返さない手続なら undefined
   */
  private callProcedure(name: string, args: PseudoValue[], line: number): PseudoValue | undefined {
    const procedure = this.procedures.get(name);
    if (!procedure) return this.callBuiltin(name, args, line);

    if (args.length !== procedure.params.length) {
      fail(
        "runtime",
        line,
        `${name} の引数は ${procedure.params.length} 個ですが、${args.length} 個で呼び出しています`,
      );
    }
    if (this.callDepth >= this.maxCallDepth) {
      fail(
        "limit",
        line,
        `手続・関数の呼出しが ${this.maxCallDepth} 段より深くなったので、止めました。再帰が終わる条件（呼出しをやめる if）があるか、確かめてください`,
      );
    }

    const frame: Frame = new Map();
    procedure.params.forEach((param, i) => {
      const problem = checkType(param.type, args[i]);
      if (problem) fail("runtime", line, `${name} の引数 ${param.name}（${param.type.text}）に、${problem}`);
      frame.set(param.name, { value: args[i], type: param.type });
    });

    this.callDepth += 1;
    const signal = this.executeBlock(procedure.body, frame);
    this.callDepth -= 1;
    this.currentLine = line;

    const value = signal !== null && signal !== "break" ? signal.value : undefined;
    if (!procedure.returnType) {
      if (value !== undefined) {
        fail(
          "runtime",
          procedure.line,
          `手続 ${name} には戻り値の型が書かれていないので、return で値を返せません。値を返すには「○整数型: ${name}(…)」のように型を書きます`,
        );
      }
      return undefined;
    }
    if (value === undefined) {
      fail(
        "runtime",
        procedure.line,
        `関数 ${name} は ${procedure.returnType.text} の値を返すはずですが、return で値を返さずに終わりました`,
      );
    }
    const problem = checkType(procedure.returnType, value);
    if (problem) fail("runtime", procedure.line, `関数 ${name} の戻り値（${procedure.returnType.text}）に、${problem}`);
    return value;
  }

  /**
   * はじめから用意してある関数（プログラムに ○ の宣言がなくても使える）。
   *
   * IPA の記述形式には、決まった関数はありません。ただ、問題プールでは次の関数が「問題文の中で意味を説明して」
   * 同じ意味でくり返し使われているので、用意しています（同じ名前を ○ で宣言すれば、そちらが優先されます）。
   *   max(a, b)・min(a, b) … 大きい方・小さい方（alg-0028、alg-0061、alg-0154 など）
   *   abs(x)               … 絶対値（alg-0092）
   *   int(s)               … 数字の文字列を整数にする（alg-0020、alg-0047）
   *   str(n)               … 整数を文字列にする（alg-0042）
   */
  private callBuiltin(name: string, args: PseudoValue[], line: number): PseudoValue {
    const dummy: Expr = { kind: "undef", line };
    const needArgs = (count: number) => {
      if (args.length !== count) fail("runtime", line, `${name} の引数は ${count} 個ですが、${args.length} 個で呼び出しています`);
    };
    switch (name) {
      case "max":
      case "min": {
        needArgs(2);
        const a = this.requireNumber(args[0], dummy, `${name} の1つ目の引数`);
        const b = this.requireNumber(args[1], dummy, `${name} の2つ目の引数`);
        return name === "max" ? Math.max(a, b) : Math.min(a, b);
      }
      case "abs":
        needArgs(1);
        return Math.abs(this.requireNumber(args[0], dummy, "abs の引数"));
      case "int": {
        needArgs(1);
        const text = args[0];
        // 数字だけ（先頭に − が付いてもよい）の文字列かを、1文字ずつ確かめる
        const digits = typeof text === "string" ? text.replace(/^[-−]/, "") : "";
        const allDigits = digits.length > 0 && Array.from(digits).every((ch) => ch >= "0" && ch <= "9");
        if (typeof text !== "string" || !allDigits) {
          return fail("runtime", line, `int には数字だけの文字列（例："12"）を渡します（${describeValue(text)} を渡しています）`);
        }
        return Number(text.replace("−", "-"));
      }
      case "str":
        needArgs(1);
        return formatNumber(this.requireNumber(args[0], dummy, "str の引数"));
      default:
        break;
    }
    // 大文字で始まる名前は、クラスのインスタンスを作る書き方（例：ListElement(x)）のことが多い
    if (name[0] >= "A" && name[0] <= "Z") {
      return fail(
        "runtime",
        line,
        `${name}(…) が見つかりません。クラスのインスタンスを作る書き方（例：ListElement(x)）は、まだ実行できません`,
      );
    }
    return fail(
      "runtime",
      line,
      `手続・関数 ${name} が見つかりません。「○${name}(…)」の宣言があるか、名前の打ちまちがいがないか、確かめてください`,
    );
  }
}
