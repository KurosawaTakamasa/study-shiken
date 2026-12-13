/*
  ================================================================
  Python → 擬似言語の翻訳：書き出し（emitter）
  ================================================================
  構文解析（parser.ts）でできた木と、型の推測（infer.ts）の結果を使って、
  擬似言語のプログラムを1行ずつ書き出します。書いた結果は、shared/pseudo の実行エンジン（runPseudo）で
  そのまま動く書き方にします（エンジンが受け付ける書き方は shared/pseudo/parser.ts の先頭のコメントを参照）。

  ■ 書き出すプログラムの並び
      クラス: Counter                ← クラス（Python の class。メンバ変数の宣言・コンストラクタ・メソッドを字下げして並べる）
        整数型: value
        ○Counter(整数型: start)
          …
                                     ← 空行
      大域: 整数型: count            ← 関数から使われる外側の変数（「大域:」付き）
      整数型: i, s                   ← 外側だけで使う変数
                                     ← 空行
      ○整数型: f(整数型: n)          ← 関数（宣言は関数の先頭にまとめる）
        整数型: k
        …
                                     ← 空行
      for (i を 1 から 10 まで …)    ← 関数の外の文（Python で def の外に書いた文）

  ■ 配列の要素番号（options.arrayBase が 1 のとき）
    Python のリストの添字は 0 から、擬似言語の配列の要素番号は 1 から数えます（試験の決まり）。そこで、
      (1) for i in range(n) の i が、ループの中で a[i] のように「添字としてだけ」使われているなら、
          i を 1 から n まで数えるように、ループの範囲を変える（添字の a[i] はそのまま）。
          読みやすさのために、この形をいちばんに使います。
      (2) それ以外（i を出力している、while で数えている、など）は、添字に 1 を足す（a[mid] → a[mid + 1]）。
          範囲を変えると、出力される i の値まで変わってしまうためです。notes に書きます。
    文字列の「i 文字目」は、arrayBase に関係なく、いつも 1 から数えます（実行エンジンの決まり）。
    arrayBase が 0 のときは、配列の要素番号は直しません。

  ■ 式のかっこ（優先順位）
    書き出す式には「どれだけ強く結び付くか」（優先順位）を持たせ、必要なときだけかっこを付けます。
    擬似言語の優先順位（強い順）：単項（not・−）＞ × ÷ mod ＞ ＋ − ＞ 比較 ＞ and ＞ or
    Python の not は比較より弱いので、not a == b は「not (a = b)」と、かっこを付けて書きます。
*/

import type { PyExpr, PyFor, PyStmt } from "./ast";
import { fail } from "./errors";
import { type Analyzer, type ClassInfo, LIST_METHODS, type PyType, type Scope, scopeLabel, UNKNOWN } from "./infer";
import {
  addConst,
  asFill,
  childBodies,
  childExprs,
  containsCall,
  forEachStmt,
  isIntLiteral,
  lenOf,
  makeInt,
  mentions,
  namesIn,
  negativeLiteral,
  stmtExprs,
  targetRoot,
} from "./util";

/** 書き出した結果 */
export type EmitResult = { pseudo: string; lineMap: number[]; notes: string[] };

/** 優先順位（数が大きいほど強く結び付く） */
const PREC = { or: 1, and: 2, rel: 3, add: 4, mul: 5, unary: 6, atom: 7 };

/** 書き出した式：文字列と、その優先順位 */
type Out = { text: string; prec: number };

/**
 * 擬似言語では決まった意味のある語（予約語）。Python では変数名に使えても、擬似言語では使えないので、名前を変える。
 * （if・while などは Python でも予約語なので、ここに来るのは elseif・endif・do・mod・true などだけです）
 */
const PSEUDO_RESERVED = new Set([
  "if",
  "elseif",
  "else",
  "endif",
  "while",
  "endwhile",
  "do",
  "for",
  "endfor",
  "return",
  "and",
  "or",
  "not",
  "mod",
  "true",
  "false",
]);

/** 比較の演算子 → 擬似言語の記号 */
const CMP_SYMBOLS: Record<string, string> = { "==": "=", "!=": "≠", "<": "<", "<=": "≦", ">": ">", ">=": "≧" };

/** 1行分：字下げ込みの文字列と、もとの Python の行番号（対応がなければ 0） */
type Line = { text: string; line: number };

/** スコープ1つ分の、書き出しの途中の状態 */
type ScopeState = {
  lines: Line[];
  /** 訳すために新しく作った変数（for x in a の要素番号、入れ替えの一時変数）。宣言に加える */
  extra: { name: string; type: PyType }[];
  /** 作った要素番号の変数（あとの for で使い回す） */
  indexVars: string[];
  /** 作った一時変数（型と何番目か → 名前） */
  temps: Map<string, string>;
};

/** 文を書き出すときの文脈（どのスコープの、どの深さに書いているか） */
type Ctx = {
  scope: Scope;
  state: ScopeState;
  /** 字下げの段数（1段は半角スペース2つ） */
  indent: number;
  /** 範囲を 1 からに変えた for の変数（Python の名前）。この変数の添字は、そのまま書く */
  shifted: string[];
  /** いま中にいる for の変数（擬似言語の名前）。同じ変数を内側の for で使っていないかの確認用 */
  activeLoops: string[];
};

/**
 * 擬似言語のプログラムを書き出す。
 *
 * @param program 構文解析の結果
 * @param analyzer 型の推測の結果
 * @param arrayBase 配列の要素番号の始まり（1 か 0）
 */
export function emitPseudo(program: PyStmt[], analyzer: Analyzer, arrayBase: 0 | 1): EmitResult {
  return new Emitter(program, analyzer, arrayBase).run();
}

/** 書き出しの本体 */
class Emitter {
  private readonly program: PyStmt[];
  private readonly analyzer: Analyzer;
  private readonly base: 0 | 1;
  private readonly notes: string[] = [];
  private readonly noteKeys = new Set<string>();
  /** 使われている名前（新しい名前を作るとき、重ならないようにする） */
  private readonly used: Set<string>;
  /** Python の名前 → 擬似言語の名前（予約語と重なる名前だけ変える） */
  private readonly renames = new Map<string, string>();
  /** メソッドごとの、名前の付け替え（メンバ変数と同じ名前の引数・変数。vname を参照） */
  private readonly scopedRenames = new Map<Scope, Map<string, string>>();

  constructor(program: PyStmt[], analyzer: Analyzer, arrayBase: 0 | 1) {
    this.program = program;
    this.analyzer = analyzer;
    this.base = arrayBase;
    this.used = new Set(analyzer.allNames);
  }

  /** プログラム全体を書き出す */
  run(): EmitResult {
    // 型の推測で補ったことを、先に notes に入れる
    for (const text of this.analyzer.notes) this.note(text, text);

    const blocks: Line[][] = [];
    // クラスを先に書く（そのあとの宣言「Counter: c」で、型の名前として使うので、読む人にも先に見せる）
    for (const info of this.analyzer.classes.values()) blocks.push(this.emitClass(info));
    const functionBlocks = [...this.analyzer.functions.values()].map((scope) => this.emitFunction(scope, 0));

    // 関数の外の文
    const moduleState = this.newState();
    const ctx: Ctx = { scope: this.analyzer.module, state: moduleState, indent: 0, shifted: [], activeLoops: [] };
    this.emitBlock(this.program, ctx);
    const moduleDecls = this.moduleDeclarations(moduleState);

    if (moduleDecls.length > 0) blocks.push(moduleDecls);
    blocks.push(...functionBlocks);
    if (moduleState.lines.length > 0) blocks.push(moduleState.lines);

    // ブロックの間に空行を1つはさんで、1つにつなげる
    const lines: Line[] = [];
    blocks.forEach((block, i) => {
      if (i > 0) lines.push({ text: "", line: 0 });
      lines.push(...block);
    });
    return { pseudo: lines.map((l) => l.text).join("\n"), lineMap: lines.map((l) => l.line), notes: this.notes };
  }

  // ---------------------------------------------------------------
  // 小さな道具
  // ---------------------------------------------------------------

  /** notes に1つ加える（同じ key のものは1回だけ） */
  private note(key: string, text: string): void {
    if (this.noteKeys.has(key)) return;
    this.noteKeys.add(key);
    this.notes.push(text);
  }

  /** 新しいスコープの状態を作る */
  private newState(): ScopeState {
    return { lines: [], extra: [], indexVars: [], temps: new Map() };
  }

  /** 1行書く */
  private push(ctx: Ctx, text: string, line: number): void {
    ctx.state.lines.push({ text: "  ".repeat(ctx.indent) + text, line });
  }

  /** 1段深い字下げの文脈を作る */
  private deeper(ctx: Ctx): Ctx {
    return { ...ctx, indent: ctx.indent + 1 };
  }

  /**
   * まだ使われていない名前を作る。candidates を順に試し、全部使われていたら、1つ目の後ろに 2、3 … を付ける。
   *
   * @param candidates 使いたい名前の候補（例：["i", "j", "k"]）
   */
  private fresh(candidates: string[]): string {
    let name = candidates.find((c) => !this.used.has(c));
    for (let n = 2; !name; n += 1) {
      const candidate = `${candidates[0]}${n}`;
      if (!this.used.has(candidate)) name = candidate;
    }
    this.used.add(name);
    return name;
  }

  /** Python の名前を、擬似言語の名前にする（擬似言語の予約語と重なるときだけ、後ろに _ を付ける） */
  private pname(name: string): string {
    const cached = this.renames.get(name);
    if (cached) return cached;
    let result = name;
    if (PSEUDO_RESERVED.has(name)) {
      result = this.fresh([`${name}_`]);
      this.note(`rename-${name}`, `${name} は擬似言語では決まった意味のある語なので，名前を ${result} に変えました`);
    }
    this.renames.set(name, result);
    return result;
  }

  /**
   * 変数（引数を含む）の名前を、擬似言語の名前にする。ふつうは pname と同じ。
   *
   * メソッドの中で、メンバ変数と同じ名前の引数・変数があるときだけ、後ろに 0 を付けた名前に変えます。
   *   def __init__(self, name):        ○Person(文字列型: name0)
   *       self.name = name        →      name ← name0
   * 擬似言語（実行エンジン）のメソッドの中では、メンバ変数を名前だけ（name）で読み書きし、
   * 名前を探す順は「引数・その中の変数 → メンバ変数」です。同じ名前の引数があると、メンバ変数に届かなくなるためです。
   * （0 を付けるのは、試験の問題の表の書き方「Point(整数型: x0, 整数型: y0)」に合わせています）
   *
   * @param name Python の名前
   * @param scope その名前が書かれているスコープ
   */
  private vname(name: string, scope: Scope): string {
    const cls = scope.cls ? this.analyzer.classes.get(scope.cls) : undefined;
    // 親から引き継いだメンバ変数も、名前だけで書くので、同じように調べる（findMember）
    if (!cls || !this.analyzer.findMember(cls, name) || !this.analyzer.isLocal(name, scope)) return this.pname(name);
    const renames = this.scopedRenames.get(scope) ?? new Map<string, string>();
    this.scopedRenames.set(scope, renames);
    const cached = renames.get(name);
    if (cached) return cached;
    // もとのプログラムの名前と重ならなければよい（別のメソッドの name0 とは、変数の世界が別なので、同じ名前でかまわない）
    let result = `${name}0`;
    for (let n = 2; this.analyzer.allNames.has(result); n += 1) result = `${name}0_${n}`;
    this.used.add(result);
    renames.set(name, result);
    this.note(
      `member-rename-${name}`,
      `メソッドの引数・変数 ${name} は，メンバ変数 ${name} と同じ名前なので，${result} に変えました（擬似言語では，メンバ変数を名前だけで書くため）`,
    );
    return result;
  }

  /** 式の型 */
  private t(expr: PyExpr, ctx: Ctx): PyType {
    return this.analyzer.typeOf(expr, ctx.scope);
  }

  /**
   * 型を、擬似言語の型の名前にする（例：整数型、文字列型の配列、整数型の二次元配列）。
   *
   * @param line 三次元以上のときのエラーの行
   */
  private typeText(type: PyType, line: number): string {
    const names = { int: "整数型", float: "実数型", str: "文字列型", bool: "論理型", unknown: "整数型" };
    // インスタンスの型は、クラスの名前そのもの（例：「Counter: c」「Counterの配列: list」）
    const base = type.base === "obj" ? (type.cls ?? "") : names[type.base];
    if (type.dims === 0) return base;
    if (type.dims === 1) return `${base}の配列`;
    if (type.dims === 2) return `${base}の二次元配列`;
    return fail(line, "三次元以上のリストは訳せません");
  }

  /** 式の優先順位が min より弱ければ、かっこで囲む */
  private wrap(out: Out, min: number): string {
    return out.prec < min ? `(${out.text})` : out.text;
  }

  // ---------------------------------------------------------------
  // 宣言
  // ---------------------------------------------------------------

  /**
   * 変数の宣言の行を作る。同じ型の変数は1行にまとめる（例：「整数型: i, s」）。
   *
   * @param entries 変数の名前（擬似言語の名前）と型（最初に出てきた順）
   * @param prefix 行の先頭に付ける語（「大域: 」など）
   * @param indent 字下げの段数
   */
  private declarationLines(entries: { name: string; type: PyType }[], prefix: string, indent: number, line: number): Line[] {
    const groups = new Map<string, string[]>();
    for (const entry of entries) {
      const text = this.typeText(entry.type, line);
      groups.set(text, [...(groups.get(text) ?? []), entry.name]);
    }
    return [...groups].map(([type, names]) => ({ text: `${"  ".repeat(indent)}${prefix}${type}: ${names.join(", ")}`, line: 0 }));
  }

  /** スコープの変数のうち、宣言するもの（for _ の「_」のように、置き換えて使わなくなったものを除く） */
  private declaredNames(scope: Scope): string[] {
    return scope.locals.filter((name) => !(name === "_" && !this.analyzer.underscoreRead) && !scope.globalNames.has(name));
  }

  /** 型の推測の結果を notes に書く（「型は値と使われ方から推測しました（i：整数型）」） */
  private typeNote(scope: Scope, entries: { name: string; type: PyType }[]): void {
    const parts: string[] = [];
    const line = scope.def?.line ?? 1;
    if (scope.def) {
      for (const p of scope.params) parts.push(`引数 ${this.vname(p, scope)}：${this.typeText(scope.types.get(p) ?? UNKNOWN, line)}`);
      if (scope.returnType) parts.push(`戻り値：${this.typeText(scope.returnType, line)}`);
    }
    for (const e of entries) parts.push(`${e.name}：${this.typeText(e.type, line)}`);
    if (parts.length === 0) return;
    const head = !scope.def ? "型は，" : scope.cls ? `${scopeLabel(scope)} の型は，` : `関数 ${this.pname(scope.def.name)} の型は，`;
    this.note(`types-${scope.cls ?? ""}-${scope.name ?? ""}`, `${head}値と使われ方から推測しました（${parts.join("，")}）`);
  }

  /** 関数の外の変数の宣言（関数から使うものは「大域:」を付ける） */
  private moduleDeclarations(state: ScopeState): Line[] {
    const moduleScope = this.analyzer.module;
    const entries = this.declaredNames(moduleScope).map((name) => ({
      name,
      pyName: name,
      type: moduleScope.types.get(name) ?? UNKNOWN,
    }));
    const shared = entries.filter((e) => this.analyzer.sharedGlobals.has(e.pyName));
    const plain = entries.filter((e) => !this.analyzer.sharedGlobals.has(e.pyName));
    const toEntry = (e: { pyName: string; type: PyType }) => ({ name: this.pname(e.pyName), type: e.type });
    const all = [...plain.map(toEntry), ...state.extra];
    this.typeNote(moduleScope, [...shared.map(toEntry), ...all]);
    if (shared.length > 0) {
      this.note("global", "関数の中から使う変数は，「大域:」を付けて宣言しました");
    }
    return [...this.declarationLines(shared.map(toEntry), "大域: ", 0, 1), ...this.declarationLines(all, "", 0, 1)];
  }

  // ---------------------------------------------------------------
  // 関数
  // ---------------------------------------------------------------

  /**
   * 関数（またはメソッド）1つを書き出す：「○戻り値の型: 名前(型: 引数, …)」、宣言、中身。
   *
   * @param scope 関数・メソッドのスコープ
   * @param indent 「○」の行の字下げの段数（関数は 0、クラスの中のメソッドは 1）
   * @returns 書き出した行。中身も引数もない __init__ は、書くことがないので空の配列
   */
  private emitFunction(scope: Scope, indent: number): Line[] {
    const def = scope.def;
    if (!def) return [];
    const isInit = scope.cls !== null && def.name === "__init__";
    const state = this.newState();
    const ctx: Ctx = { scope, state, indent: indent + 1, shifted: [], activeLoops: [] };
    this.emitBlock(def.body, ctx);
    if (state.lines.length === 0 && scope.cls !== null && !isInit && !scope.returnType) {
      // 中身が pass だけのメソッド（親クラスで「形だけ」決めておき、子クラスで上書きするもの）は、
      // 擬似言語の手続に中身が1行以上いるので、「何もせずに戻る」return を1行だけ書く
      this.push(ctx, "return", def.line);
    }
    if (state.lines.length === 0) {
      // 中身が pass だけで引数もない __init__ は、コンストラクタを書かない（擬似言語では、なくてもインスタンスを作れる）。
      // ただし、親クラスにコンストラクタがあるときは、書かないと親のものが使われてしまうので、訳さない
      const parent = this.analyzer.classes.get(scope.cls ?? "")?.parent;
      const parentInfo = parent ? this.analyzer.classes.get(parent) : undefined;
      const inherited = parentInfo ? this.analyzer.findMethod(parentInfo, "__init__") : null;
      if (isInit && scope.params.length === 0 && !inherited) return [];
      const label = scope.cls ? scopeLabel(scope) : `関数 ${def.name}`;
      fail(def.line, `${label} の中身が空なので、訳せません（擬似言語の関数には、中身が1行以上いります）`);
    }

    const params = scope.params
      .map((p) => `${this.typeText(scope.types.get(p) ?? UNKNOWN, def.line)}: ${this.vname(p, scope)}`)
      .join(", ");
    const ret = scope.returnType ? `${this.typeText(scope.returnType, def.line)}: ` : "";
    // コンストラクタ（__init__）は、クラスと同じ名前の手続にする（実行エンジンの決まり）
    const name = isInit ? (scope.cls ?? "") : this.pname(def.name);
    const header: Line = { text: `${"  ".repeat(indent)}○${ret}${name}(${params})`, line: def.line };

    const locals = this.declaredNames(scope).map((n) => ({ name: this.vname(n, scope), type: scope.types.get(n) ?? UNKNOWN }));
    const entries = [...locals, ...state.extra];
    this.typeNote(scope, entries);
    return [header, ...this.declarationLines(entries, "", indent + 1, def.line), ...state.lines];
  }

  // ---------------------------------------------------------------
  // クラス
  // ---------------------------------------------------------------

  /**
   * クラス1つを書き出す（書き方は、このアプリの決まり。shared/pseudo/parser.ts の先頭「クラスの宣言」）。
   *
   *   class Counter:                         クラス: Counter
   *       def __init__(self, start):           整数型: value            ← メンバ変数（self.value）の宣言を先頭にまとめる
   *           self.value = start        →
   *       def add(self, n):                    ○Counter(整数型: start)   ← __init__ は、クラスと同じ名前のコンストラクタ
   *           self.value += n                    value ← start           ← self.value は、名前だけ（value）で書く
   *
   *                                            ○add(整数型: n)
   *                                              value ← value + n
   *
   * Python ではメンバ変数を宣言せず、self.x = 値 と代入したときにできます。
   * 擬似言語では型を書いて宣言するので、型の推測（infer.ts）で集めたメンバ変数を、クラスの先頭に並べます。
   *
   * ■ 継承（書き方は shared/pseudo/parser.ts の先頭「クラスの継承」）
   *   class Dog(Animal):                →  クラス: Dog（Animal を継承）
   *       super().__init__(name)        →    super(name)        ← 親クラスのコンストラクタ（コンストラクタの中だけ）
   *       super().show()                →    super.show()       ← 親クラスのメソッド
   *   親から引き継いだメンバ変数は、子クラスでは宣言しません（子クラスで足したものだけを並べる）。
   */
  private emitClass(info: ClassInfo): Line[] {
    this.note(
      "class",
      "class は，「クラス: 名前」の形にしました（メンバ変数はクラスの先頭にまとめて宣言し，self.x は x と書きます。__init__ は，クラスと同じ名前のコンストラクタにしました）",
    );
    const parentInfo = info.parent ? this.analyzer.classes.get(info.parent) : undefined;
    if (parentInfo) {
      this.note("inherit", "継承（class 子(親):）は，「クラス: 子（親 を継承）」の形にしました（super().__init__(…) は super(…)，super().名前(…) は super.名前(…) と書きます）");
    }
    const lines: Line[] = [{ text: `クラス: ${info.name}${parentInfo ? `（${parentInfo.name} を継承）` : ""}`, line: info.line }];
    const members = [...info.members].map(([name, type]) => ({ name, type }));
    for (const member of members) {
      // 親と同じ名前のメンバ変数を、子クラスでもう一度宣言すると、実行エンジンでエラーになる。
      // ふつうは型の推測が親のメンバ変数にまとめるので起こらないが、クラスの外から親の変数に足したとき（a.x = 1）などに起こりうる
      if (parentInfo && this.analyzer.findMember(parentInfo, member.name)) {
        fail(info.line, `メンバ変数 ${member.name} が、クラス ${info.name} とその親クラスの両方にあるので、訳せません（親クラスの __init__ の中で self.${member.name} = … と書いてください）`);
      }
      if (PSEUDO_RESERVED.has(member.name)) {
        fail(info.line, `メンバ変数の名前 ${member.name} は、擬似言語では決まった意味のある語なので、訳せません（別の名前にしてください）`);
      }
    }
    lines.push(...this.declarationLines(members, "", 1, info.line));
    if (members.length > 0) {
      const parts = members.map((m) => `${m.name}：${this.typeText(m.type, info.line)}`);
      this.note(`types-members-${info.name}`, `クラス ${info.name} のメンバ変数の型は，値と使われ方から推測しました（${parts.join("，")}）`);
    }
    for (const scope of info.methods.values()) {
      const method = this.emitFunction(scope, 1);
      if (method.length === 0) continue;
      if (lines.length > 1) lines.push({ text: "", line: 0 }); // メンバ変数・メソッドのあいだは、1行あける
      lines.push(...method);
    }
    // 子クラスは、親から引き継いだものだけで成り立つので、中身がなくてもよい
    if (lines.length === 1 && !parentInfo) {
      fail(info.line, `クラス ${info.name} には、メンバ変数もメソッドの中身もないので、訳せません`);
    }
    return lines;
  }

  /**
   * 式が、クラスのインスタンスのメソッドの呼出し（p.add(3)、self.add(3)）なら、書き出した文字列と、メソッドのスコープを返す。
   * リストのメソッド（a.append(x) など）なら null。
   * クラスにないメソッド・引数の数のまちがいは、ここでエラーにします。
   */
  private userMethod(expr: Extract<PyExpr, { kind: "method" }>, ctx: Ctx): { text: string; scope: Scope } | null {
    const cls = this.analyzer.classOf(this.t(expr.target, ctx));
    if (!cls) return null;
    // super().名前(…)：expr.target が super() のとき、cls は親クラス（型の推測で、super() を親クラスのインスタンスとしている）
    const viaSuper = this.analyzer.isSuper(expr.target);
    // メソッドは「自分 → 親」の順に探す（引き継いだメソッドも呼べる）
    const scope = this.analyzer.findMethod(cls, expr.name);
    if (!scope) fail(expr.line, `クラス ${cls.name} に、メソッド ${expr.name} がありません`);
    if (expr.name === "__init__") {
      if (!viaSuper) fail(expr.line, "__init__ を直接呼ぶ形は訳せません（インスタンスは、クラスの名前( ) で作ります）");
      // 擬似言語の super(…) は、コンストラクタの中でだけ書ける（実行エンジンの決まり）
      if (ctx.scope.name !== "__init__") fail(expr.line, "super().__init__(…) は、__init__ の中でだけ訳せます");
    }
    if (expr.args.length !== scope.params.length) {
      fail(expr.line, `${scopeLabel(scope)} の引数（self を除く）は ${scope.params.length} 個ですが、${expr.args.length} 個で呼び出しています`);
    }
    const args = expr.args.map((a) => this.ex(a, ctx).text).join(", ");
    if (viaSuper) {
      // super().__init__(n) → super(n)、super().show() → super.show()
      return { text: expr.name === "__init__" ? `super(${args})` : `super.${expr.name}(${args})`, scope };
    }
    // self.add(3) は、名前だけ（add(3)）で呼ぶ。p.add(3) は、そのまま
    const owner = this.isSelf(expr.target, ctx) ? "" : `${this.wrap(this.ex(expr.target, ctx), PREC.atom)}.`;
    return { text: `${owner}${expr.name}(${args})`, scope };
  }

  /** 式が、メソッドの中の self（そのインスタンス自身）か */
  private isSelf(expr: PyExpr, ctx: Ctx): boolean {
    return expr.kind === "name" && expr.id === "self" && ctx.scope.cls !== null && !this.analyzer.isLocal("self", ctx.scope);
  }

  /** 式が、リストの pop（a.pop()・a.pop(0)）か。pop という名前のメソッドを持つクラスのインスタンスなら false */
  private isListPop(expr: PyExpr, ctx: Ctx): expr is Extract<PyExpr, { kind: "method" }> {
    return expr.kind === "method" && expr.name === "pop" && !this.analyzer.classOf(this.t(expr.target, ctx));
  }

  // ---------------------------------------------------------------
  // 文
  // ---------------------------------------------------------------

  /** 文の並びを書き出す（def と class は別に書き出すので飛ばす） */
  private emitBlock(stmts: PyStmt[], ctx: Ctx): void {
    for (const stmt of stmts) {
      if (stmt.kind !== "def" && stmt.kind !== "class") this.emitStmt(stmt, ctx);
    }
  }

  /** 文を1つ書き出す */
  private emitStmt(stmt: PyStmt, ctx: Ctx): void {
    switch (stmt.kind) {
      case "assign":
        this.emitAssign(stmt, ctx);
        return;
      case "augassign": {
        if (containsCall(stmt.target)) fail(stmt.line, "添字の中で関数を呼ぶ形の複合代入（a[f(x)] += 1）は訳せません");
        const combined: PyExpr = { kind: "binop", op: stmt.op, left: stmt.target, right: stmt.value, line: stmt.line };
        this.push(ctx, `${this.target(stmt.target, ctx)} ← ${this.ex(combined, ctx).text}`, stmt.line);
        return;
      }
      case "expr":
        this.emitExprStmt(stmt.expr, ctx, stmt.line);
        return;
      case "if":
        stmt.branches.forEach((branch, i) => {
          const keyword = i === 0 ? "if" : "elseif";
          this.push(ctx, `${keyword} (${this.cond(branch.cond, ctx, false).text})`, branch.line);
          this.emitBlock(branch.body, this.deeper(ctx));
        });
        if (stmt.elseBody) {
          this.push(ctx, "else", 0);
          this.emitBlock(stmt.elseBody, this.deeper(ctx));
        }
        this.push(ctx, "endif", 0);
        return;
      case "while":
        this.push(ctx, `while (${this.cond(stmt.cond, ctx, false).text})`, stmt.line);
        this.emitBlock(stmt.body, this.deeper(ctx));
        this.push(ctx, "endwhile", 0);
        return;
      case "for":
        if (stmt.iter.kind === "call" && stmt.iter.func === "range") this.emitForRange(stmt, ctx);
        else this.emitForEach(stmt, ctx);
        return;
      case "return":
        if (!stmt.value) {
          this.push(ctx, "return", stmt.line);
        } else if (this.isListPop(stmt.value, ctx)) {
          const temp = this.allocTemp(this.t(stmt.value, ctx), 0, ctx);
          this.emitPop(stmt.value, temp, ctx, stmt.line);
          this.push(ctx, `return ${temp}`, stmt.line);
        } else {
          this.push(ctx, `return ${this.ex(stmt.value, ctx).text}`, stmt.line);
        }
        return;
      case "break":
        this.push(ctx, "繰返し処理を終了する", stmt.line);
        return;
      case "note":
        // 書き直し（desugar.ts）や構文解析が入れた知らせ。擬似言語の行は書かず、notes に足すだけ
        this.note(stmt.key, stmt.text);
        return;
      default:
        // pass と global は、擬似言語では書くことがない（global は宣言の「大域:」で表す）
        return;
    }
  }

  /** 代入先（x、a[i]、self.x）を書き出す */
  private target(target: PyExpr, ctx: Ctx): string {
    if (target.kind === "name") return this.vname(target.id, ctx.scope);
    return this.ex(target, ctx).text;
  }

  /**
   * 代入を書き出す。
   * a, b = b, a のような、まとめた代入は、一時変数を使って1つずつの代入に直します。
   * Python では、右の値を「全部計算してから」左に入れるので、1つずつ入れると、先に入れた値で
   * あとの値が変わってしまうことがあるためです（a ← b のあとに b ← a とすると、b は b のまま）。
   */
  private emitAssign(stmt: Extract<PyStmt, { kind: "assign" }>, ctx: Ctx): void {
    if (stmt.targets.length === 1) {
      const value = stmt.values[0];
      const target = this.target(stmt.targets[0], ctx);
      if (this.isListPop(value, ctx)) {
        this.emitPop(value, target, ctx, stmt.line);
        return;
      }
      this.push(ctx, `${target} ← ${this.ex(value, ctx).text}`, stmt.line);
      return;
    }

    // まとめた代入：k 番目の値が、それより前に代入する変数を使っていたら、先に一時変数に取っておく
    // 代入先のもとの変数（a[i] なら a、self.x や p.x なら self・p）。
    // メンバ変数は「どのインスタンスの x か」まで見分けず、同じ変数から始まる式なら「使っている」とみなす（安全な側に倒す）。
    // もとの変数が分からない代入先（"" になる）があったら、それよりあとの値は、いつも一時変数に取っておく
    const roots = stmt.targets.map((target) => {
      let current = target;
      while (current.kind === "index" || current.kind === "attr") current = current.target;
      return current.kind === "name" ? current.id : "";
    });
    const temps: (string | null)[] = stmt.values.map((value, k) => {
      if (this.isListPop(value, ctx)) fail(stmt.line, "まとめた代入の中の pop() は訳せません（1つずつ代入してください）");
      return roots.slice(0, k).some((root) => root === "" || mentions(value, root)) ? "" : null;
    });
    let slot = 0;
    stmt.values.forEach((value, k) => {
      if (temps[k] === null) return;
      const name = this.allocTemp(this.t(value, ctx), slot, ctx);
      slot += 1;
      temps[k] = name;
      this.push(ctx, `${name} ← ${this.ex(value, ctx).text}`, stmt.line);
    });
    stmt.targets.forEach((target, k) => {
      this.push(ctx, `${this.target(target, ctx)} ← ${temps[k] ?? this.ex(stmt.values[k], ctx).text}`, stmt.line);
    });
    if (slot > 0) {
      this.note("tuple", "a, b = b, a のような，まとめた代入は，一時変数を使って1つずつ代入する形にしました");
    }
  }

  /**
   * 一時変数を用意する（同じ型・同じ番目なら使い回す）。
   *
   * @param type 一時変数の型
   * @param slot 1つの文の中で何番目の一時変数か（同じ文で2つ使うときに、別の名前にするため）
   */
  private allocTemp(type: PyType, slot: number, ctx: Ctx): string {
    const fixed: PyType = type.base === "unknown" ? { base: "int", dims: type.dims } : type;
    const key = `${fixed.base}-${fixed.dims}-${slot}`;
    const found = ctx.state.temps.get(key);
    if (found) return found;
    const name = this.fresh(["tmp"]);
    ctx.state.temps.set(key, name);
    ctx.state.extra.push({ name, type: fixed });
    return name;
  }

  /**
   * a.pop()・a.pop(0) を書き出す。
   * 擬似言語には「取り出して、その値を返す」書き方がないので、
   * 「値を読む」と「要素を削除する」の2行に分けます。
   *
   * @param assignTo 取り出した値を入れる変数（擬似言語の名前）。値を使わないなら null
   */
  private emitPop(method: Extract<PyExpr, { kind: "method" }>, assignTo: string | null, ctx: Ctx, line: number): void {
    if (this.t(method.target, ctx).dims === 0) fail(line, "pop() は、リストにだけ使えます");
    let last: boolean;
    if (method.args.length === 0) last = true;
    else if (method.args.length === 1 && isIntLiteral(method.args[0]) && method.args[0].value === 0) last = false;
    else return fail(line, "pop は、pop()（末尾を取り出す）か pop(0)（先頭を取り出す）の形だけ訳せます");
    const list = this.wrap(this.ex(method.target, ctx), PREC.atom);
    if (assignTo !== null) {
      // 末尾の要素番号は、1 から数えるなら「要素数」、0 から数えるなら「要素数 − 1」
      const position = last ? (this.base === 1 ? `${list}の要素数` : `${list}の要素数 − 1`) : String(this.base);
      this.push(ctx, `${assignTo} ← ${list}[${position}]`, line);
    }
    this.push(ctx, `${list}の${last ? "末尾" : "先頭"}の要素を削除する`, line);
    if (assignTo !== null) {
      this.note("pop", "pop() は，「値を読む」と「要素を削除する」の2行に分けて書きました");
    }
  }

  /** 式だけの文（print・関数の呼出し・インスタンスのメソッドの呼出し・リストの append・insert・pop）を書き出す */
  private emitExprStmt(expr: PyExpr, ctx: Ctx, line: number): void {
    // 文字列だけの行（関数の説明 docstring など）は、何もしないので訳さない
    if (expr.kind === "str") return;
    if (expr.kind === "call" && expr.func === "print") {
      this.emitPrint(expr, ctx, line);
      return;
    }
    if (expr.kind === "call" && this.analyzer.functions.has(expr.func)) {
      const args = expr.args.map((a) => this.ex(a, ctx).text).join(", ");
      this.push(ctx, `${this.pname(expr.func)}(${args})`, line);
      return;
    }
    if (expr.kind === "method" && expr.name === "__init__" && this.analyzer.isSuper(expr.target) && expr.args.length === 0) {
      // super().__init__() と書いてあるが、親クラス（から上）に __init__ がないとき：呼ぶものがないので、何も書かない
      const parent = this.analyzer.classOf(this.t(expr.target, ctx));
      if (parent && !this.analyzer.findMethod(parent, "__init__")) return;
    }
    if (expr.kind === "method") {
      // クラスのインスタンスのメソッド（p.add(3)、self.add(3)、super().show()）。値を返すメソッドでも、文として呼べる
      const called = this.userMethod(expr, ctx);
      if (called) {
        this.push(ctx, called.text, line);
        return;
      }
    }
    if (expr.kind === "method" && expr.name === "append") {
      if (expr.args.length !== 1) fail(line, "append には、追加する値を1つ渡します");
      if (this.t(expr.target, ctx).dims === 0) fail(line, "append は、リストにだけ使えます");
      const list = this.wrap(this.ex(expr.target, ctx), PREC.atom);
      this.push(ctx, `${list}の末尾に ${this.ex(expr.args[0], ctx).text} を追加する`, line);
      return;
    }
    if (expr.kind === "method" && expr.name === "insert") {
      // a.insert(0, x)：先頭に追加する（擬似言語の「a の先頭に x を追加する」）。
      // 途中に差し込む insert(2, x) は、擬似言語に対応する書き方がないので訳さない
      const position = expr.args[0];
      if (expr.args.length !== 2 || !isIntLiteral(position) || position.value !== 0) {
        fail(line, "insert は、insert(0, x)（先頭に追加する）の形だけ訳せます（末尾に追加するときは append を使ってください）");
      }
      if (this.t(expr.target, ctx).dims === 0) fail(line, "insert は、リストにだけ使えます");
      const list = this.wrap(this.ex(expr.target, ctx), PREC.atom);
      this.push(ctx, `${list}の先頭に ${this.ex(expr.args[1], ctx).text} を追加する`, line);
      return;
    }
    if (expr.kind === "method" && expr.name === "pop") {
      this.emitPop(expr, null, ctx, line);
      return;
    }
    fail(line, "この行は、値を計算するだけで何もしない式なので、訳せません");
  }

  /**
   * print(…) を書き出す。
   *   print(x)             → x を出力する
   *   print(a, b)          → a と " " と b をこの順に続けて出力する
   *   print(a, b, sep="-") → a と "-" と b をこの順に続けて出力する（sep="" なら a と b をこの順に続けて出力する）
   *   print(x, end="")     → x を出力する（擬似言語には「改行しない」の書き分けがないので、notes に書く）
   *
   * ■ 値が2つ以上のとき、「この順に出力する」ではなく「この順に続けて出力する」にする理由
   *   Python の print(a, b) は、値のあいだに空白を1つはさんで、1行に「a b」と出力します。
   *   実行エンジンの「a と b をこの順に出力する」は値を1つずつ出力する（値ごとに改行される）ので、
   *   そのまま訳すと、Python と出力の行の分かれ方が食い違い、「訳が間違っている」と受け取られやすくなります。
   *   「この順に続けて出力する」は、並べた値を文字にしてすき間なくつなぎ、1行にまとめて出力します
   *   （shared/pseudo/ast.ts の output の mode "concat"）。値が整数でも論理型でも文字にしてからつなぐので、
   *   str() で文字列に直さなくても、型を気にせずつなげられます。あいだに " " をはさめば、Python と同じ1行になります。
   */
  private emitPrint(call: Extract<PyExpr, { kind: "call" }>, ctx: Ctx, line: number): void {
    let end = "\n";
    // sep：値と値のあいだにはさむ文字列（Python の決まりでは、書かなければ空白1つ）。
    // 擬似言語の文字列として書き出した形（"…"）で持っておき、そのまま「と」でつなぐ並びに入れます。
    let sep: string | null = '" "';
    for (const keyword of call.keywords) {
      if (keyword.name === "end") {
        if (keyword.value.kind !== "str") fail(line, "print の end= には、文字列（例：\"\"）を書きます");
        end = keyword.value.value;
      } else if (keyword.name === "sep") {
        // sep= に変数や式を渡されると、何をはさむかが実行するまで分からず、Python と同じ形に訳せないので、
        // 文字列リテラル（"-" のように直接書いた文字列）だけを受け付けます。
        if (keyword.value.kind !== "str") fail(line, "print の sep= には、文字列（例：\"-\"）を直接書きます");
        // sep="" なら何もはさまない（null）。それ以外は、文字列の書き出し（ex）を通して、
        // 「"」や改行を含む文字列は、ほかの文字列と同じエラーにします。
        sep = keyword.value.value === "" ? null : this.ex(keyword.value, ctx).text;
      } else {
        fail(line, `print の ${keyword.name}= は訳せません`);
      }
    }
    if (end !== "\n") {
      // print 1回分は、値がいくつあっても1行にまとめて出力する（下の「この順に続けて出力する」）ので、
      // 「値を1つずつ」ではなく「print 1回ごとに1行」と知らせます。
      this.note("print-end", "print の end= は擬似言語にないので，print 1回ごとに1行ずつ出力する形にしました（改行の位置は Python と違います）");
    }
    if (call.args.length === 0) {
      if (end !== "") this.push(ctx, '"" を出力する', line);
      return;
    }
    const first = call.args[0];
    if (call.args.length === 1 && this.isListPop(first, ctx)) {
      const temp = this.allocTemp(this.t(first, ctx), 0, ctx);
      this.emitPop(first, temp, ctx, line);
      this.push(ctx, `${temp} を出力する`, line);
      return;
    }
    const items = call.args.map((arg) => {
      const type = this.t(arg, ctx);
      if (type.base === "obj") {
        fail(line, "クラスのインスタンスを、そのまま print する形は訳せません（print(p.x) のように、メンバ変数を出力してください）");
      }
      if (type.dims > 0) this.note("print-list", "リストは，擬似言語では {1, 2, 3} の形で出力されます（Python では [1, 2, 3]）");
      else if (type.base === "bool") this.note("print-bool", "True・False は，擬似言語では true・false と出力されます");
      else if (type.base === "float") {
        this.note("print-float", "実数は，Python では 2.0 のように出力されることがありますが，擬似言語では 2 のように出力されます");
      }
      return this.ex(arg, ctx).text;
    });
    if (items.length === 1) {
      this.push(ctx, `${items[0]} を出力する`, line);
      return;
    }
    // 値が2つ以上：あいだに sep をはさんで、1行にまとめて出力する（理由はこの関数の上の説明）
    // sep= を書いたときは空白ではなくその文字列をはさむので、notes の文にもそれを書いておきます
    // （sep=", " なのに「空白をはさんで」と書くと、訳と notes が食い違って見えるため）。
    this.note("print-concat", "print(a, b) は，値のあいだに空白（sep= を書いたときはその文字列）をはさんで1行に出力する形にしました");
    // flatMap：各要素を配列に変えてから、1段に平らにつなぐ（[a, b] → [a, " ", b]）。
    // 関数の中では let の sep の型の絞り込み（null でない）が効かないので、const に移してから使います。
    const between = sep;
    const joined = between === null ? items : items.flatMap((item, i) => (i === 0 ? [item] : [between, item]));
    this.push(ctx, `${joined.join(" と ")} をこの順に続けて出力する`, line);
  }

  // ---------------------------------------------------------------
  // for 文
  // ---------------------------------------------------------------

  /**
   * for 変数 in range(…) を書き出す。
   *   range(n)          → 0 から n − 1 まで（範囲を 1 からに変えるときは 1 から n まで）
   *   range(a, b)       → a から b − 1 まで
   *   range(a, b, 2)    → a から b − 1 まで 2 ずつ増やす
   *   range(a, b, -1)   → a から b + 1 まで 1 ずつ減らす
   * range の終わりの値は「含まない」ので、擬似言語の「まで」（含む）に合わせて、1 ずらします。
   */
  private emitForRange(stmt: PyFor, ctx: Ctx): void {
    const call = stmt.iter;
    if (call.kind !== "call") return;
    if (call.keywords.length > 0 || call.args.length < 1 || call.args.length > 3) {
      fail(stmt.line, "range には、値を1つから3つ渡します（例：range(n)、range(1, n)、range(n, 0, -1)）");
    }
    for (const arg of call.args) {
      const type = this.t(arg, ctx);
      if (!(type.dims === 0 && (type.base === "int" || type.base === "unknown"))) {
        fail(stmt.line, "range に渡す値は、整数にします");
      }
    }
    const start = call.args.length >= 2 ? call.args[0] : makeInt(0, stmt.line);
    const stop = call.args.length >= 2 ? call.args[1] : call.args[0];
    // 増分（3つ目の値）。数なら、その符号で「増やす」か「減らす」かを決める。
    // 変数など（range(i * i, n + 1, i) の i）は、値が分からないので、正の数とみなして「増やす」にする（notes に書く）。
    // もし 0 以下だったら、実行エンジンが「1 以上にしてください」のエラーで知らせてくれる
    let step = 1;
    let stepText = "1";
    if (call.args.length === 3) {
      const s = call.args[2];
      const negative = negativeLiteral(s);
      if (isIntLiteral(s)) step = s.value;
      else if (negative !== null) step = -negative;
      else {
        if (containsCall(s)) fail(stmt.line, "range の増分（3つ目の値）で、関数を呼ぶ形は訳せません");
        stepText = this.wrap(this.ex(s, ctx), PREC.atom);
        this.note(`step-${stmt.line}`, `range の増分 ${stepText} は，正の数とみなして「ずつ増やす」にしました`);
      }
      if (step === 0) fail(stmt.line, "range の増分（3つ目の値）に 0 は使えません");
      if (stepText === "1") stepText = String(Math.abs(step));
    }

    const variable = this.loopVariable(stmt, ctx);
    const shift = this.canShift(stmt, ctx);
    let from: PyExpr;
    let to: PyExpr;
    if (step > 0) {
      from = shift ? addConst(start, 1) : start;
      to = shift ? stop : addConst(stop, -1);
    } else {
      // 減らしていくとき：Python は i > b の間くり返すので、整数なら i ≧ b + 1 と同じ
      from = shift ? addConst(start, 1) : start;
      to = shift ? addConst(stop, 2) : addConst(stop, 1);
    }
    const fromText = this.ex(from, ctx).text;
    const toText = this.ex(to, ctx).text;
    const direction = step > 0 ? "ずつ増やす" : "ずつ減らす";
    this.push(ctx, `for (${variable} を ${fromText} から ${toText} まで ${stepText} ${direction})`, stmt.line);

    if (shift && stmt.target !== "_") {
      this.note(
        `shift-${variable}`,
        `${variable} は添字（[ ] の中）としてだけ使われているので，1 から数えるように for の範囲を変えました（Python の ${stmt.target} に 1 を足した値になります）`,
      );
    } else if (!shift) {
      this.note("range-end", `range の終わりの値は含まないので，「まで」の値を ${toText} にしました`);
    }
    this.noteChangingRange(stmt, call.args.slice(call.args.length >= 2 ? 1 : 0));
    if (!shift && this.usesOutside(ctx.scope.body, stmt.target) > 0 && stmt.target !== "_") {
      this.note(
        `after-${variable}`,
        `for が終わったあとの ${variable} の値は，Python と違います（擬似言語では，終わりの値を1つこえた値になります）`,
      );
    }

    const inner: Ctx = {
      ...this.deeper(ctx),
      shifted: shift ? [...ctx.shifted, stmt.target] : ctx.shifted.filter((v) => v !== stmt.target),
      activeLoops: [...ctx.activeLoops, variable],
    };
    this.emitBlock(stmt.body, inner);
    this.push(ctx, "endfor", 0);
  }

  /**
   * for 変数 in リスト（または文字列）を書き出す。
   * 擬似言語の for は数を数える形だけなので、要素番号の変数を新しく作り、
   *   for (i を 1 から aの要素数 まで 1 ずつ増やす)
   *     x ← a[i]
   * のように、1つずつ取り出す形に直します。
   */
  private emitForEach(stmt: PyFor, ctx: Ctx): void {
    const iter = stmt.iter;
    if (containsCall(iter) || !(iter.kind === "name" || iter.kind === "index" || iter.kind === "attr")) {
      fail(
        stmt.line,
        "for x in … の … には、リストか文字列の変数を書いてください（for x in [1, 2, 3] のような形は、先にリストを変数に入れてください）",
      );
    }
    const type = this.t(iter, ctx);
    const element = this.loopVariable(stmt, ctx);
    const index = this.allocIndexVar(ctx);
    const listText = this.wrap(this.ex(iter, ctx), PREC.atom);
    let header: string;
    let pick: string;
    if (type.dims === 0 && type.base === "str") {
      // x in s を開いた for（desugar.ts）は、1文字ずつ比べる形。"ab" in "cab" のような「文字列の中の文字列」は正しく調べられない
      if (stmt.search) {
        fail(stmt.line, "文字列の中に文字列があるかを調べる in は訳せません（in は、リストにだけ使えます）");
      }
      header = `for (${index} を 1 から ${listText}の文字数 まで 1 ずつ増やす)`;
      pick = `${listText} の ${index} 文字目の文字`;
    } else if (type.dims > 0) {
      const count = `${listText}の${type.dims === 2 ? "行数" : "要素数"}`; // 二次元の配列を1行ずつ取り出すときは「行数」
      const to = this.base === 1 ? count : `${count} − 1`;
      header = `for (${index} を ${this.base} から ${to} まで 1 ずつ増やす)`;
      pick = `${listText}[${index}]`;
    } else {
      return fail(stmt.line, "for x in … は、リストか文字列にだけ使えます");
    }
    this.push(ctx, header, stmt.line);
    const inner: Ctx = {
      ...this.deeper(ctx),
      shifted: ctx.shifted.filter((v) => v !== stmt.target),
      activeLoops: [...ctx.activeLoops, index, element],
    };
    if (!(stmt.target === "_" && !this.analyzer.underscoreRead)) this.push(inner, `${element} ← ${pick}`, stmt.line);
    this.note(`foreach-${element}`, `for ${element} in ${listText} は，要素番号 ${index} を使う for に直しました`);
    this.emitBlock(stmt.body, inner);
    this.push(ctx, "endfor", 0);
  }

  /**
   * for の変数の、擬似言語での名前を決める。
   * for _ in range(n) の「_」がどこでも読まれていなければ、i などの読みやすい名前に置き換えます。
   * 外側の for と同じ変数を、内側の for でも使っていたらエラーにします
   * （擬似言語の for は変数の値で回数を数えるので、内側で値が変わると、外側の回数が狂うため）。
   * for の変数を、繰返しの中で書き換えている場合も、同じ理由でエラーにします。
   */
  private loopVariable(stmt: PyFor, ctx: Ctx): string {
    const name =
      stmt.target === "_" && !this.analyzer.underscoreRead ? this.allocIndexVar(ctx) : this.vname(stmt.target, ctx.scope);
    if (ctx.activeLoops.includes(name)) {
      fail(stmt.line, `外側の for と同じ変数 ${stmt.target} を、内側の for でも使っているので、訳せません（別の名前にしてください）`);
    }
    if (stmt.iter.kind === "call" && stmt.iter.func === "range") {
      forEachStmt(stmt.body, (s) => {
        const assigned =
          (s.kind === "assign" && s.targets.some((t) => t.kind === "name" && t.id === stmt.target)) ||
          (s.kind === "augassign" && s.target.kind === "name" && s.target.id === stmt.target);
        if (assigned) {
          fail(s.line, `for の変数 ${stmt.target} を、繰返しの中で書き換えているので、訳せません（擬似言語では、繰り返す回数が変わってしまいます）`);
        }
      });
    }
    return name;
  }

  /** 要素番号に使う変数を用意する（いま使っていないものがあれば使い回す） */
  private allocIndexVar(ctx: Ctx): string {
    const free = ctx.state.indexVars.find((name) => !ctx.activeLoops.includes(name));
    if (free) return free;
    const name = this.fresh(["i", "j", "k", "m", "p", "q"]);
    ctx.state.indexVars.push(name);
    ctx.state.extra.push({ name, type: { base: "int", dims: 0 } });
    return name;
  }

  /**
   * for の範囲を 1 からに変えてよいか（ファイルの先頭の「配列の要素番号」の (1)）。
   * 次のすべてに当てはまるときだけ変えます。
   *   ・arrayBase が 1
   *   ・ループの中で、変数が「添字としてだけ」使われている（a[i]、a[i + 1]、s[i − 1] の形。i を出力するなどはしていない）
   *   ・ループの外では、その変数を使っていない（ループのあとで i を読むと、値が 1 ずれてしまうため）
   *   ・関数から使われる大域変数ではない
   */
  private canShift(stmt: PyFor, ctx: Ctx): boolean {
    if (this.base !== 1) return false;
    const v = stmt.target;
    // 関数から使われる外側の変数は、ほかの関数からも読まれるので、値をずらせない
    const isModuleVar = ctx.scope === this.analyzer.module || !this.analyzer.isLocal(v, ctx.scope);
    if (isModuleVar && this.analyzer.sharedGlobals.has(v)) return false;
    let onlyIndex = true;
    forEachStmt(stmt.body, (s) => {
      for (const e of stmtExprs(s)) if (!onlyIndexUses(e, v)) onlyIndex = false;
    });
    if (!onlyIndex) return false;
    return this.usesOutside(ctx.scope.body, v) === 0;
  }

  /**
   * スコープの中で、for v … の外にある、変数 v の使われた回数を数える
   * （for v のループの中は、そのループが v を決めているので数えない）。
   */
  private usesOutside(stmts: PyStmt[], v: string): number {
    let count = 0;
    const countIn = (expr: PyExpr): number =>
      (expr.kind === "name" && expr.id === v ? 1 : 0) + childExprs(expr).reduce((sum, c) => sum + countIn(c), 0);
    const walk = (list: PyStmt[]) => {
      for (const s of list) {
        if (s.kind === "def") continue;
        for (const e of stmtExprs(s)) count += countIn(e);
        if (s.kind === "for" && s.target === v) continue; // v を決めている for の中身は数えない
        for (const body of childBodies(s)) walk(body);
      }
    };
    walk(stmts);
    return count;
  }

  /**
   * range の終わりや増分に使う変数を、ループの中で変えていたら、notes に書く。
   * 擬似言語の for は「まで」の値を毎回計算し直しますが、Python の range は最初に1回だけ計算するので、
   * 繰り返す回数が変わることがあるためです。
   */
  private noteChangingRange(stmt: PyFor, args: PyExpr[]): void {
    const names = new Set<string>();
    for (const arg of args) namesIn(arg, names);
    const changed = new Set<string>();
    forEachStmt(stmt.body, (s) => {
      if (s.kind === "assign") s.targets.forEach((t) => changed.add(targetRoot(t)?.root ?? ""));
      if (s.kind === "augassign") changed.add(targetRoot(s.target)?.root ?? "");
      if (s.kind === "expr" && s.expr.kind === "method") changed.add(targetRoot(s.expr.target)?.root ?? "");
    });
    const both = [...names].filter((n) => changed.has(n));
    if (both.length > 0) {
      this.note(
        `range-change-${stmt.line}`,
        `${stmt.line}行目の for は，繰返しの中で ${both.join("，")} を変えているので，Python と繰り返す回数が違うことがあります（擬似言語の for は，「まで」の値を毎回計算し直します）`,
      );
    }
  }

  // ---------------------------------------------------------------
  // 条件
  // ---------------------------------------------------------------

  /**
   * 条件（if・while の条件、and・or・not の両側）を書き出す。
   * 擬似言語の条件は、true か false になる式でなければなりません。
   * Python では「while stack:」（リストが空でない間）や「if n:」（0 でないとき）のように、
   * 数やリストをそのまま条件に書けるので、比較の式に直します。
   *
   * @param strict true なら、直さずにエラーにする（条件ではない場所の and・or・not。x = a and b など）
   */
  private cond(expr: PyExpr, ctx: Ctx, strict: boolean): Out {
    if (expr.kind === "boolop") {
      const prec = expr.op === "and" ? PREC.and : PREC.or;
      const left = this.cond(expr.left, ctx, strict);
      const right = this.cond(expr.right, ctx, strict);
      return { text: `${this.wrap(left, prec)} ${expr.op} ${this.wrap(right, prec + 1)}`, prec };
    }
    if (expr.kind === "unary" && expr.op === "not") {
      if (this.isBool(expr.operand, ctx)) {
        return { text: `not ${this.wrap(this.cond(expr.operand, ctx, strict), PREC.unary)}`, prec: PREC.unary };
      }
      if (strict) fail(expr.line, "not の右には、True か False になる式を書きます（ここは訳せません）");
      return this.truthy(expr.operand, ctx, false);
    }
    if (this.isBool(expr, ctx)) return this.ex(expr, ctx);
    if (strict) fail(expr.line, "and・or・not の両側には、True か False になる式を書きます（ここは訳せません）");
    return this.truthy(expr, ctx, true);
  }

  /** 式が論理型（True・False）か */
  private isBool(expr: PyExpr, ctx: Ctx): boolean {
    const type = this.t(expr, ctx);
    return type.base === "bool" && type.dims === 0;
  }

  /**
   * 数・リスト・文字列を、条件の式に直す。
   *   数 x       → x ≠ 0           （not x なら x = 0）
   *   リスト a   → aの要素数 > 0   （not a なら aの要素数 = 0）
   *   文字列 s   → sの文字数 > 0   （not s なら sの文字数 = 0）
   *   インスタンス p → p ≠ 未定義   （not p なら p = 未定義。連結リストの while node: など）
   *
   * @param positive false なら「not 式」の意味（空・0 のとき true）にする
   */
  private truthy(expr: PyExpr, ctx: Ctx, positive: boolean): Out {
    const type = this.t(expr, ctx);
    const out = this.ex(expr, ctx);
    let text: string;
    if (type.dims > 0) text = `${this.wrap(out, PREC.atom)}の要素数 ${positive ? ">" : "="} 0`;
    else if (type.base === "str") text = `${this.wrap(out, PREC.atom)}の文字数 ${positive ? ">" : "="} 0`;
    else if (type.base === "int" || type.base === "float") text = `${this.wrap(out, PREC.add)} ${positive ? "≠" : "="} 0`;
    else if (type.base === "obj") text = `${this.wrap(out, PREC.add)} ${positive ? "≠" : "="} 未定義`;
    else return fail(expr.line, "この値は、条件には使えません（比較の式で書いてください）");
    this.note("truthy", `Python の「while stack:」「if n:」のような条件は，「stackの要素数 > 0」「n ≠ 0」のような比較の式に直しました`);
    return { text, prec: PREC.rel };
  }

  // ---------------------------------------------------------------
  // 式
  // ---------------------------------------------------------------

  /** 式を書き出す */
  private ex(expr: PyExpr, ctx: Ctx): Out {
    switch (expr.kind) {
      case "num": {
        if (!expr.isFloat && !Number.isSafeInteger(expr.value)) fail(expr.line, "大きすぎる数は訳せません");
        const text = expr.isFloat && Number.isInteger(expr.value) ? `${expr.value}.0` : String(expr.value);
        if (text.includes("e")) fail(expr.line, "この数の書き方は訳せません");
        return { text, prec: PREC.atom };
      }
      case "str":
        if (expr.value.includes('"')) {
          fail(expr.line, "「\"」を含む文字列は訳せません（擬似言語の文字列は \" で囲むので、中に \" を書けません）");
        }
        if (expr.value.includes("\n")) fail(expr.line, "改行を含む文字列は訳せません");
        return { text: `"${expr.value}"`, prec: PREC.atom };
      case "bool":
        return { text: expr.value ? "true" : "false", prec: PREC.atom };
      case "none":
        return { text: "未定義", prec: PREC.atom };
      case "name": {
        if (this.isSelf(expr, ctx)) {
          return fail(expr.line, "self を、そのまま値として使う形は訳せません（擬似言語には、self にあたる書き方がありません。self.x・self.メソッド( ) の形で使ってください）");
        }
        // メソッドの中では、名前だけで書くとメンバ変数が先に見つかる。同じ名前の外側の変数は読めなくなるので、訳さない
        const own = ctx.scope.cls ? this.analyzer.classes.get(ctx.scope.cls) : undefined;
        if (own && this.analyzer.findMember(own, expr.id) && !this.analyzer.isLocal(expr.id, ctx.scope)) {
          fail(expr.line, `メソッドの中で、メンバ変数と同じ名前の外側の変数 ${expr.id} を使う形は訳せません（どちらかの名前を変えてください）`);
        }
        return { text: this.vname(expr.id, ctx.scope), prec: PREC.atom };
      }
      case "attr": {
        // p.x（メンバ変数）。メソッドの中の self.x は、名前だけ（x）で書く
        const cls = this.analyzer.classOf(this.t(expr.target, ctx));
        if (!cls) return fail(expr.line, `「.${expr.name}」は、クラスのインスタンスのメンバ変数にだけ使えます`);
        if (this.analyzer.isSuper(expr.target)) {
          return fail(expr.line, `super().${expr.name} のように、super() からメンバ変数を読む形は訳せません（self.${expr.name} と書いてください）`);
        }
        if (!this.analyzer.findMember(cls, expr.name)) {
          const hint = this.analyzer.findMethod(cls, expr.name) ? `${expr.name} はメソッドなので、${expr.name}( ) とかっこを付けて呼びます` : `self.${expr.name} = … で値を入れてから使います`;
          return fail(expr.line, `クラス ${cls.name} に、メンバ変数 ${expr.name} がありません（${hint}）`);
        }
        if (this.isSelf(expr.target, ctx)) return { text: expr.name, prec: PREC.atom };
        return { text: `${this.wrap(this.ex(expr.target, ctx), PREC.atom)}.${expr.name}`, prec: PREC.atom };
      }
      case "list":
        return { text: `{${expr.elements.map((e) => this.ex(e, ctx).text).join(", ")}}`, prec: PREC.atom };
      case "grid":
        return {
          text: `{${this.simple(expr.rows, ctx)}行${this.simple(expr.cols, ctx)}列の ${this.ex(expr.value, ctx).text}}`,
          prec: PREC.atom,
        };
      case "binop":
        return this.exBinop(expr, ctx);
      case "unary":
        if (expr.op === "not") return this.cond(expr, ctx, true);
        if (expr.op === "+") return this.ex(expr.operand, ctx);
        return { text: `−${this.wrap(this.ex(expr.operand, ctx), PREC.unary)}`, prec: PREC.unary };
      case "boolop":
        return this.cond(expr, ctx, true);
      case "compare":
        return this.exCompare(expr, ctx);
      case "call":
        return this.exCall(expr, ctx);
      case "method": {
        const called = this.userMethod(expr, ctx);
        if (called) {
          if (!called.scope.returnType) {
            fail(expr.line, `${scopeLabel(called.scope)} は値を返さない（return で値を返していない）ので、式の中では使えません`);
          }
          return { text: called.text, prec: PREC.atom };
        }
        if (expr.name === "pop") {
          return fail(expr.line, "pop() は、x = a.pop()、return a.pop()、print(a.pop()) の形か、a.pop() だけを1行に書く形でだけ訳せます");
        }
        if (!LIST_METHODS.includes(expr.name)) {
          return fail(expr.line, `メソッド ${expr.name}() は、そのメソッドを定義したクラスのインスタンスにだけ使えます`);
        }
        return fail(expr.line, `${expr.name} は、a.${expr.name}(…) だけを1行に書く形で訳せます`);
      }
      case "index":
        return this.exIndex(expr, ctx);
      case "fstring":
        return this.exFString(expr, ctx);
      default:
        return fail(1, "訳せない式があります");
    }
  }

  /** 個数などに使う式を書き出す。変数か数ならそのまま、それ以外はかっこで囲む（{(n + 1)個の 0} のように） */
  private simple(expr: PyExpr, ctx: Ctx): string {
    const text = this.ex(expr, ctx).text;
    return expr.kind === "name" || isIntLiteral(expr) ? text : `(${text})`;
  }

  /** 二項演算を書き出す */
  private exBinop(expr: Extract<PyExpr, { kind: "binop" }>, ctx: Ctx): Out {
    const fill = asFill(expr);
    if (fill) {
      this.t(expr, ctx); // 型の確認（[[0] * m] * n などをエラーにする）
      return { text: `{${this.simple(fill.count, ctx)}個の ${this.ex(fill.value, ctx).text}}`, prec: PREC.atom };
    }
    this.t(expr, ctx); // 型の確認（文字列 + 数 などをエラーにする）
    if (expr.op === "**") return this.exPower(expr, ctx);
    const left = this.ex(expr.left, ctx);
    const right = this.ex(expr.right, ctx);
    if (expr.op === "+" || expr.op === "-") {
      const symbol = expr.op === "+" ? "+" : "−";
      return { text: `${this.wrap(left, PREC.add)} ${symbol} ${this.wrap(right, PREC.add + 1)}`, prec: PREC.add };
    }
    const l = this.wrap(left, PREC.mul);
    const r = this.wrap(right, PREC.mul + 1);
    if (expr.op === "//" || expr.op === "%") {
      this.note(
        "floor",
        "// と % は，負の数を使うと Python と結果が違うことがあります（擬似言語の「÷ … の商」と mod は，0 に近い方へ切り捨てて計算するため）",
      );
    }
    switch (expr.op) {
      case "*":
        return { text: `${l} × ${r}`, prec: PREC.mul };
      case "/":
        return { text: `${l} ÷ ${r}`, prec: PREC.mul };
      case "//":
        return { text: `${l} ÷ ${r} の商`, prec: PREC.mul };
      default:
        return { text: `${l} mod ${r}`, prec: PREC.mul };
    }
  }

  /** 累乗 x ** n を、掛け算のくり返し（x × x × …）にして書き出す */
  private exPower(expr: Extract<PyExpr, { kind: "binop" }>, ctx: Ctx): Out {
    const exponent = expr.right;
    if (!isIntLiteral(exponent) || exponent.value > 10) {
      fail(expr.line, "累乗（**）は、指数が 0〜10 の整数のときだけ訳せます（掛け算をくり返す形にします）");
    }
    if (containsCall(expr.left)) fail(expr.line, "関数を呼ぶ式の累乗（f(x) ** 2 など）は訳せません（先に変数に入れてください）");
    if (exponent.value === 0) return { text: "1", prec: PREC.atom };
    const base = this.ex(expr.left, ctx);
    if (exponent.value === 1) return base;
    this.note("power", "累乗（**）は，掛け算をくり返す形にしました（例：x ** 2 → x × x）");
    const factor = this.wrap(base, PREC.unary);
    return { text: Array.from({ length: exponent.value }, () => factor).join(" × "), prec: PREC.mul };
  }

  /** 比較を書き出す。a < b < c は「a < b and b < c」にする */
  private exCompare(expr: Extract<PyExpr, { kind: "compare" }>, ctx: Ctx): Out {
    const operands = [expr.left, ...expr.rights];
    for (let i = 1; i < operands.length - 1; i += 1) {
      if (containsCall(operands[i])) {
        fail(expr.line, "続けて書いた比較（a < f(x) < c）の真ん中で、関数を呼ぶ形は訳せません");
      }
    }
    const parts = expr.ops.map((op, i) => {
      const left = this.wrap(this.ex(operands[i], ctx), PREC.add);
      const right = this.wrap(this.ex(operands[i + 1], ctx), PREC.add);
      return `${left} ${CMP_SYMBOLS[op]} ${right}`;
    });
    if (parts.length === 1) return { text: parts[0], prec: PREC.rel };
    this.note("chain", "a < b < c のような続けた比較は，「a < b and b < c」の形にしました");
    return { text: parts.join(" and "), prec: PREC.and };
  }

  /** 関数の呼出しを書き出す */
  private exCall(expr: Extract<PyExpr, { kind: "call" }>, ctx: Ctx): Out {
    const scope = this.analyzer.functions.get(expr.func);
    if (scope) {
      if (!scope.returnType) {
        fail(expr.line, `関数 ${expr.func} は値を返さない（return で値を返していない）ので、式の中では使えません`);
      }
      const args = expr.args.map((a) => this.ex(a, ctx).text).join(", ");
      return { text: `${this.pname(expr.func)}(${args})`, prec: PREC.atom };
    }
    if (expr.func === "super") {
      return fail(expr.line, "super() は、super().__init__(…)・super().メソッド(…) の形でだけ訳せます");
    }
    if (this.analyzer.classes.has(expr.func)) {
      // クラスの名前( )：インスタンスを作る（引数の数は、型の推測の checkCall で確かめてある）
      const args = expr.args.map((a) => this.ex(a, ctx).text).join(", ");
      return { text: `${expr.func}(${args})`, prec: PREC.atom };
    }
    const arg = expr.args[0];
    const argType = arg ? this.t(arg, ctx) : UNKNOWN;
    const isNumber = argType.dims === 0 && (argType.base === "int" || argType.base === "float");
    switch (expr.func) {
      case "len":
        if (expr.args.length !== 1) fail(expr.line, "len() には、値を1つ渡します");
        return this.exLen(arg, ctx);
      case "abs":
        if (expr.args.length !== 1 || !isNumber) fail(expr.line, "abs() には、数を1つ渡します");
        return { text: `abs(${this.ex(arg, ctx).text})`, prec: PREC.atom };
      case "max":
      case "min": {
        if (expr.args.length !== 2) {
          fail(expr.line, `${expr.func}() は、値を2つ渡す形だけ訳せます（リストの中の${expr.func === "max" ? "最大値" : "最小値"}は、for で求めてください）`);
        }
        for (const a of expr.args) {
          const type = this.t(a, ctx);
          if (!(type.dims === 0 && (type.base === "int" || type.base === "float"))) {
            fail(expr.line, `${expr.func}() には、数を渡します`);
          }
        }
        const args = expr.args.map((a) => this.ex(a, ctx).text).join(", ");
        return { text: `${expr.func}(${args})`, prec: PREC.atom };
      }
      case "str":
        if (expr.args.length !== 1) fail(expr.line, "str() には、値を1つ渡します");
        if (argType.dims === 0 && argType.base === "str") return this.ex(arg, ctx);
        if (!isNumber) fail(expr.line, "str() は、数を文字列にする形だけ訳せます");
        return { text: `str(${this.ex(arg, ctx).text})`, prec: PREC.atom };
      case "int":
        if (expr.args.length !== 1) fail(expr.line, "int() には、値を1つ渡します");
        if (argType.dims === 0 && argType.base === "str") return { text: `int(${this.ex(arg, ctx).text})`, prec: PREC.atom };
        if (argType.dims === 0 && argType.base === "int") return this.ex(arg, ctx);
        if (argType.dims === 0 && argType.base === "float") {
          this.note("int-float", "int(x) で実数の小数点以下を切り捨てる形は，「x ÷ 1 の商」にしました");
          return { text: `${this.wrap(this.ex(arg, ctx), PREC.mul)} ÷ 1 の商`, prec: PREC.mul };
        }
        return fail(expr.line, "int() は、数字の文字列か数を整数にする形だけ訳せます");
      case "range":
        return fail(expr.line, "range() は、for 変数 in range(…) の形でだけ訳せます");
      case "print":
        return fail(expr.line, "print() は、print(…) だけを1行に書く形で訳せます");
      default:
        return fail(expr.line, `関数 ${expr.func}() は訳せません`);
    }
  }

  /**
   * f 文字列を、文字列を + でつなぐ式にして書き出す。
   *   f"x={x}, y={y}"  → "x=" + str(x) + ", y=" + str(y)
   *   f"{name}さん"     → name + "さん"（name が文字列なら、str() は付けない）
   *   f"{x}"           → str(x)（全体が式1つなら、それだけ）
   *
   * ■ なぜ + でつなぐのか
   *   擬似言語には f 文字列にあたる書き方がありません。けれども、文字列どうしの + （連結）と、
   *   数を文字列にする str() はあるので、f 文字列は「文字の部分」と「str(式)」を + でつないだ式と同じ意味になります。
   *
   * ■ { } の中に書ける値
   *   実行エンジンの str() は、数（整数・実数）だけを受け付けます（shared/pseudo/interpreter.ts の str）。
   *   そこで、文字列はそのまま、数は str(…) で囲み、論理型（True・False）やリストはエラーにします。
   *   （Python の f"{flag}" は "True" になりますが、擬似言語にはそれを文字列にする書き方がないためです）
   */
  private exFString(expr: Extract<PyExpr, { kind: "fstring" }>, ctx: Ctx): Out {
    this.note("fstring", "f 文字列は，文字列を + でつなぐ形にしました");
    // parts の1つ1つを書き出す（文字の部分は、ふつうの文字列と同じ書き出し方で "…" にする）
    const pieces = expr.parts.map((part) =>
      typeof part === "string" ? this.ex({ kind: "str", value: part, line: expr.line }, ctx) : this.fstringValue(part, ctx),
    );
    if (pieces.length === 0) return { text: '""', prec: PREC.atom }; // f"" は空の文字列
    if (pieces.length === 1) return pieces[0];
    // + は左から順に計算するので、2つ目からは同じ強さの式（a + b）もかっこで囲む（"x" + (a + b) の形）
    const text = pieces.map((piece, i) => this.wrap(piece, i === 0 ? PREC.add : PREC.add + 1)).join(" + ");
    return { text, prec: PREC.add };
  }

  /**
   * f 文字列の { } の中の式を、文字列の式にして書き出す（exFString の中で使う）。
   *   文字列         → そのまま
   *   整数・実数     → str(式)
   *   それ以外       → エラー（擬似言語の str() が受け付けないため）
   */
  private fstringValue(part: PyExpr, ctx: Ctx): Out {
    const type = this.t(part, ctx);
    if (type.dims === 0 && type.base === "str") return this.ex(part, ctx);
    if (type.dims === 0 && (type.base === "int" || type.base === "float")) {
      if (type.base === "float") {
        this.note("print-float", "実数は，Python では 2.0 のように出力されることがありますが，擬似言語では 2 のように出力されます");
      }
      return { text: `str(${this.ex(part, ctx).text})`, prec: PREC.atom };
    }
    if (type.dims > 0) {
      return fail(part.line, "f 文字列の { } の中に、リストを書く形は訳せません（要素を1つずつ書いてください）");
    }
    if (type.base === "bool") {
      return fail(part.line, "f 文字列の { } の中に、論理型（True・False）の値を書く形は訳せません（擬似言語の str() は、数だけを文字列にするため）");
    }
    return fail(part.line, "f 文字列の { } の中には、数か文字列を書きます");
  }

  /**
   * len(x) を書き出す。x の型によって、擬似言語の言い方が変わります。
   *   文字列 s        → sの文字数
   *   二次元のリスト m → mの行数
   *   m[0]（1行目）   → mの列数
   *   リスト a        → aの要素数
   */
  private exLen(arg: PyExpr, ctx: Ctx): Out {
    const type = this.t(arg, ctx);
    if (type.dims === 0 && type.base === "str") return { text: `${this.wrap(this.ex(arg, ctx), PREC.atom)}の文字数`, prec: PREC.atom };
    if (type.dims === 2) return { text: `${this.wrap(this.ex(arg, ctx), PREC.atom)}の行数`, prec: PREC.atom };
    if (
      type.dims === 1 &&
      arg.kind === "index" &&
      isIntLiteral(arg.index) &&
      arg.index.value === 0 &&
      this.t(arg.target, ctx).dims === 2
    ) {
      return { text: `${this.wrap(this.ex(arg.target, ctx), PREC.atom)}の列数`, prec: PREC.atom };
    }
    if (type.dims >= 1) return { text: `${this.wrap(this.ex(arg, ctx), PREC.atom)}の要素数`, prec: PREC.atom };
    return fail(arg.line, "len() は、リストか文字列にだけ使えます");
  }

  /**
   * 添字 a[i] を書き出す。
   *   リスト a[i]       → a[i + 1]（arrayBase が 1 のとき。範囲を変えた for の変数なら a[i] のまま）
   *   二次元 m[i][j]    → m[i + 1, j + 1]（IPA の書き方「行, 列」）
   *   文字列 s[i]       → s の (i + 1) 文字目の文字
   *   負の添字 a[-1]    → a[aの要素数]（いちばん後ろの要素）
   */
  private exIndex(expr: Extract<PyExpr, { kind: "index" }>, ctx: Ctx): Out {
    const targetType = this.t(expr.target, ctx);
    const indexType = this.t(expr.index, ctx);
    if (!(indexType.dims === 0 && (indexType.base === "int" || indexType.base === "unknown"))) {
      fail(expr.line, "[ ] の中（添字）には、整数を書きます");
    }
    if (targetType.dims === 0) {
      if (targetType.base === "str") return this.exCharAt(expr, ctx);
      return fail(expr.line, "[ ] は、リストか文字列にだけ付けられます");
    }
    const inner = expr.target;
    if (inner.kind === "index" && this.t(inner.target, ctx).dims === 2) {
      const matrix = this.wrap(this.ex(inner.target, ctx), PREC.atom);
      return {
        text: `${matrix}[${this.indexText(inner.index, inner.target, ctx)}, ${this.indexText(expr.index, inner, ctx)}]`,
        prec: PREC.atom,
      };
    }
    const list = this.wrap(this.ex(expr.target, ctx), PREC.atom);
    return { text: `${list}[${this.indexText(expr.index, expr.target, ctx)}]`, prec: PREC.atom };
  }

  /** 添字が、範囲を 1 からに変えた for の変数（i、i + 1、i − 1 の形）か */
  private isShiftedForm(index: PyExpr, ctx: Ctx): boolean {
    if (index.kind === "name") return ctx.shifted.includes(index.id);
    return (
      index.kind === "binop" &&
      (index.op === "+" || index.op === "-") &&
      index.left.kind === "name" &&
      ctx.shifted.includes(index.left.id) &&
      isIntLiteral(index.right)
    );
  }

  /**
   * 配列の要素番号を書き出す（ファイルの先頭の「配列の要素番号」を参照）。
   *
   * @param index Python の添字の式
   * @param list 添字を付けるリストの式（負の添字を「要素数」で表すのに使う）
   */
  private indexText(index: PyExpr, list: PyExpr, ctx: Ctx): string {
    const negative = negativeLiteral(index);
    if (negative !== null) {
      // a[-k] は、後ろから k 番目。0 から数えると「要素数 − k」、1 から数えると「要素数 − k + 1」
      this.note("negative-index", "a[-1] のような負の添字は，「aの要素数」を使った要素番号に直しました");
      return this.ex(addConst(lenOf(list), this.base - negative), ctx).text;
    }
    if (this.base === 0 || this.isShiftedForm(index, ctx)) return this.ex(index, ctx).text;
    const shifted = addConst(index, 1);
    if (!isIntLiteral(index)) {
      const listText = this.wrap(this.ex(list, ctx), PREC.atom);
      this.note(
        "index-plus-one",
        `配列の要素番号は 1 から始まるので，Python の添字に 1 を足しました（例：${listText}[${this.ex(index, ctx).text}] → ${listText}[${this.ex(shifted, ctx).text}]）`,
      );
    }
    return this.ex(shifted, ctx).text;
  }

  /** 文字列の添字 s[i] を、「s の (i + 1) 文字目の文字」にする（文字目は、いつも 1 から数える） */
  private exCharAt(expr: Extract<PyExpr, { kind: "index" }>, ctx: Ctx): Out {
    const negative = negativeLiteral(expr.index);
    let position: PyExpr;
    if (negative !== null) position = addConst(lenOf(expr.target), 1 - negative);
    else if (this.base === 1 && this.isShiftedForm(expr.index, ctx)) position = expr.index;
    else {
      position = addConst(expr.index, 1);
      this.note("char-plus-one", "文字列の「〜文字目」は 1 から数えるので，Python の添字に 1 を足しました（例：s[i] → s の (i + 1) 文字目の文字）");
    }
    const out = this.ex(position, ctx);
    // 「文字目」の前には、変数・数・かっこしか書けない（実行エンジンの決まり）ので、それ以外はかっこで囲む
    const positionText = out.prec < PREC.atom || out.text.includes("の") ? `(${out.text})` : out.text;
    return { text: `${this.wrap(this.ex(expr.target, ctx), PREC.atom)} の ${positionText} 文字目の文字`, prec: PREC.atom };
  }
}

/**
 * 式の中で、変数 v が「添字としてだけ」使われているか（a[v]、a[v + 1]、a[v − 1] の形）。
 * for の範囲を 1 からに変えてよいかの判定（Emitter.canShift）に使います。
 */
function onlyIndexUses(expr: PyExpr, v: string): boolean {
  if (expr.kind === "name") return expr.id !== v;
  if (expr.kind === "index") {
    const index = expr.index;
    const isForm =
      (index.kind === "name" && index.id === v) ||
      (index.kind === "binop" &&
        (index.op === "+" || index.op === "-") &&
        index.left.kind === "name" &&
        index.left.id === v &&
        isIntLiteral(index.right));
    return onlyIndexUses(expr.target, v) && (isForm || onlyIndexUses(index, v));
  }
  return childExprs(expr).every((child) => onlyIndexUses(child, v));
}

