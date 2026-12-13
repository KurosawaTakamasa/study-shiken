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
      ・クラスのメンバ変数は、self.x = 値 や p.x = 値 で入れている値から決める

  ■ クラス
    class で作ったクラスは、名前ごとに「メンバ変数の型」と「メソッド（それぞれが1つのスコープ）」を覚えます（ClassInfo）。
    インスタンス（クラスから作った実体）の型は、base が "obj" で、cls にクラスの名前を入れた型です。
    メソッドの中の self は、そのクラスのインスタンスとして扱います。

  ■ 継承
    class Dog(Animal): の Dog は、Animal のメンバ変数とメソッドを引き継ぎます。そこで、メンバ変数やメソッドを探すときは
    「自分 → 親 → そのまた親」の順にたどります（findMember・findMethod）。
    型を合わせるとき（1つの変数に Dog と Cat のインスタンスを入れる、など）は、共通の親（Animal）の型にします。
    擬似言語（実行エンジン）でも、親クラスの型の変数には、子クラスのインスタンスを入れられるためです。
    メソッドの中の super() は、親クラスのインスタンスとして扱います（super().show() が、親のメソッド show の呼出しになる）。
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
 *   obj … クラスのインスタンス（どのクラスかは PyType の cls）
 */
export type BaseType = "int" | "float" | "str" | "bool" | "obj" | "unknown";

/** 型。dims は配列の次元（0 ならふつうの値、1 なら配列、2 なら二次元配列）。cls は、base が "obj" のときのクラスの名前 */
export type PyType = { base: BaseType; dims: number; cls?: string };

/** 「まだ分からない」ふつうの値の型 */
export const UNKNOWN: PyType = { base: "unknown", dims: 0 };

/** 対応している、はじめから用意されている関数（Python の組み込み関数） */
export const SUPPORTED_BUILTINS = ["print", "len", "range", "abs", "max", "min", "str", "int"];

/** リストのメソッドのうち、訳せるもの（a.append(x)・a.pop()・a.insert(0, x)） */
export const LIST_METHODS = ["append", "pop", "insert"];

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
  /** メソッドなら、クラスの名前。ふつうの関数といちばん外側は null */
  cls: string | null;
};

/** クラス1つ分の情報 */
export type ClassInfo = {
  name: string;
  /** 親クラスの名前（継承しないクラスは null） */
  parent: string | null;
  /** class の行 */
  line: number;
  /** このクラスで足したメンバ変数の名前 → 型（親から引き継いだ分は入らない。Map は、入れた順を覚えている） */
  members: Map<string, PyType>;
  /** このクラスに書かれたメソッドの名前 → スコープ（__init__ も入る。def の順に並ぶ。親から引き継いだ分は入らない） */
  methods: Map<string, Scope>;
};

/** クラス cls のインスタンスの型を作る */
export function objType(cls: string, dims = 0): PyType {
  return { base: "obj", dims, cls };
}

/** スコープを、メッセージに出す言い方にする（例：「関数 f」「クラス Stack のメソッド push」「クラス Stack の __init__」） */
export function scopeLabel(scope: Scope): string {
  if (scope.cls === null) return `関数 ${scope.name}`;
  if (scope.name === "__init__") return `クラス ${scope.cls} の __init__`;
  return `クラス ${scope.cls} のメソッド ${scope.name}`;
}

/** 型を、メッセージに出す日本語にする（例：整数、文字列の配列） */
export function describeType(type: PyType): string {
  const names: Record<BaseType, string> = {
    int: "整数",
    float: "実数",
    str: "文字列",
    bool: "論理型の値",
    obj: `クラス ${type.cls ?? ""} のインスタンス`,
    unknown: "値",
  };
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
  // インスタンスどうしは、同じクラスのときだけ合わせられる
  if (a.base === "obj" || b.base === "obj") return a.base === b.base && a.cls === b.cls ? a : null;
  if (a.base === b.base) return a;
  const numeric = (t: PyType) => t.base === "int" || t.base === "float";
  if (numeric(a) && numeric(b)) return { base: "float", dims: a.dims };
  return null;
}

/** 2つの型が同じか */
function sameType(a: PyType | undefined, b: PyType | undefined): boolean {
  return a?.base === b?.base && a?.dims === b?.dims && a?.cls === b?.cls;
}

/**
 * プログラム全体を調べて、スコープと型を求めるクラス。
 * 書き出し（emitter.ts）は、ここで求めた結果（typeOf など）を使って、宣言の型や、
 * 「len(x) は要素数か文字数か」のような、型によって変わる訳し方を決めます。
 */
export class Analyzer {
  /** いちばん外側のスコープ */
  readonly module: Scope;
  /** 関数の名前 → スコープ（def の順に並ぶ。クラスのメソッドは入らない） */
  readonly functions = new Map<string, Scope>();
  /** クラスの名前 → クラスの情報（class の順に並ぶ） */
  readonly classes = new Map<string, ClassInfo>();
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
      if (stmt.kind === "class") this.addClass(stmt);
      if (stmt.kind !== "def") continue;
      if (this.functions.has(stmt.name)) fail(stmt.line, `関数 ${stmt.name} が2回定義されています`);
      if (this.classes.has(stmt.name)) fail(stmt.line, `${stmt.name} という名前が、クラスと関数の両方に使われているので、訳せません`);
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
  private newScope(name: string | null, def: PyDef | null, body: PyStmt[], params: string[], cls: string | null = null): Scope {
    return { name, def, body, params, locals: [], globalNames: new Set(), types: new Map(), returnType: null, bareReturnLine: null, cls };
  }

  /** クラスを1つ登録する（メソッド1つずつに、スコープを作る） */
  private addClass(stmt: Extract<PyStmt, { kind: "class" }>): void {
    if (this.classes.has(stmt.name)) fail(stmt.line, `クラス ${stmt.name} が2回定義されています`);
    if (this.functions.has(stmt.name)) fail(stmt.line, `${stmt.name} という名前が、クラスと関数の両方に使われているので、訳せません`);
    if ([...SUPPORTED_BUILTINS, "sum", "enumerate"].includes(stmt.name)) {
      fail(stmt.line, `${stmt.name} という名前のクラスは、Python にはじめからある関数と重なるので訳せません`);
    }
    // 親クラスは、先に（上の行で）定義されていなければならない（Python の決まり。これで、継承が輪になることもない）
    if (stmt.parent !== null && !this.classes.has(stmt.parent)) {
      fail(stmt.line, `親クラス ${stmt.parent} が見つかりません（class ${stmt.name} より上に、class ${stmt.parent} を書いてください）`);
    }
    const info: ClassInfo = { name: stmt.name, parent: stmt.parent, line: stmt.line, members: new Map(), methods: new Map() };
    // メンバ変数を、メソッドの中で self.x = … と書かれた順に、先に並べておく（型はまだ分からないので UNKNOWN）。
    // こうしないと、クラスの外で先に p.x = … と書かれたメンバ変数が先頭に来て、宣言の順が __init__ の順と変わってしまう
    for (const method of stmt.methods) {
      forEachStmt(method.body, (s) => {
        const targets = s.kind === "assign" ? s.targets : s.kind === "augassign" ? [s.target] : [];
        for (const target of targets) {
          const isSelfMember = target.kind === "attr" && target.target.kind === "name" && target.target.id === "self";
          if (!isSelfMember) continue;
          this.allNames.add(target.name); // 新しく作る変数（i・tmp など）の名前が、メンバ変数と重ならないように
          // 親から引き継いだメンバ変数（self.name）は、子クラスでは宣言しない（もう一度宣言すると、実行エンジンでエラーになる）
          if (!this.findMember(info, target.name)) info.members.set(target.name, UNKNOWN);
        }
      });
    }
    for (const method of stmt.methods) {
      info.methods.set(method.name, this.newScope(method.name, method, method.body, method.params, stmt.name));
      this.allNames.add(method.name);
      method.params.forEach((p) => this.allNames.add(p));
    }
    this.classes.set(stmt.name, info);
    this.allNames.add(stmt.name);
  }

  /** メソッドのスコープを、すべて並べる（クラスの順、その中では def の順） */
  get methodScopes(): Scope[] {
    return [...this.classes.values()].flatMap((info) => [...info.methods.values()]);
  }

  /** すべてのスコープ（いちばん外側 → 関数 → メソッドの順） */
  get scopes(): Scope[] {
    return [this.module, ...this.functions.values(), ...this.methodScopes];
  }

  /** クラスを「自分 → 親 → そのまた親 …」の順に並べる（継承しないクラスは、自分だけ） */
  chain(cls: ClassInfo): ClassInfo[] {
    const result: ClassInfo[] = [];
    // 親は必ず先に定義されている（addClass で確かめた）ので、たどっても輪にはならない
    for (let current: ClassInfo | undefined = cls; current; current = current.parent ? this.classes.get(current.parent) : undefined) {
      result.push(current);
    }
    return result;
  }

  /** メンバ変数を、自分 → 親の順に探す。見つかったら、それを宣言しているクラスと型を返す */
  findMember(cls: ClassInfo, name: string): { owner: ClassInfo; type: PyType } | null {
    for (const owner of this.chain(cls)) {
      const type = owner.members.get(name);
      if (type) return { owner, type };
    }
    return null;
  }

  /** メソッドを、自分 → 親の順に探す（子クラスで上書きしていれば、子クラスのものが先に見つかる） */
  findMethod(cls: ClassInfo, name: string): Scope | null {
    for (const owner of this.chain(cls)) {
      const scope = owner.methods.get(name);
      if (scope) return scope;
    }
    return null;
  }

  /**
   * cls と「親子の関係」にあるクラス（自分・親たち・子や孫たち）に書かれた、同じ名前のメソッドをすべて並べる。
   * a.voice() の a が Animal 型でも、実際に動くのは Dog の voice かもしれない（多態）ので、
   * 渡した引数の型は、上書きしたメソッドにも、上書きされたメソッドにも伝えます。
   */
  private relatedMethods(cls: ClassInfo, name: string): Scope[] {
    const up = this.chain(cls);
    const down = [...this.classes.values()].filter((other) => other !== cls && this.chain(other).includes(cls));
    return [...up, ...down].flatMap((c) => c.methods.get(name) ?? []);
  }

  /**
   * 2つの型を合わせる（joinTypes に、継承の決まりを足したもの）。
   * クラスの違うインスタンスどうしは、共通の親クラスがあれば、その親クラスの型にします
   * （Dog と Cat → Animal。Dog と Animal → Animal）。共通の親がなければ null（合わせられない）。
   */
  private join(a: PyType, b: PyType): PyType | null {
    if (a.base === "obj" && b.base === "obj" && a.dims === b.dims && a.cls !== b.cls) {
      const first = this.classes.get(a.cls ?? "");
      const second = this.classes.get(b.cls ?? "");
      if (!first || !second) return null;
      const others = this.chain(second);
      const common = this.chain(first).find((c) => others.includes(c));
      return common ? objType(common.name, a.dims) : null;
    }
    return joinTypes(a, b);
  }

  /** 式が、親クラスを表す super() か（かっこの中は空） */
  isSuper(expr: PyExpr): boolean {
    return expr.kind === "call" && expr.func === "super";
  }

  /** 式の型がインスタンスなら、そのクラスの情報を返す（インスタンスでなければ null） */
  classOf(type: PyType): ClassInfo | null {
    if (type.base !== "obj" || type.dims !== 0 || !type.cls) return null;
    return this.classes.get(type.cls) ?? null;
  }

  // ---------------------------------------------------------------
  // 1. どの名前が、どのスコープの変数か
  // ---------------------------------------------------------------

  /** 各スコープで代入されている名前を集めて、そのスコープの変数にする */
  private collectVariables(): void {
    for (const scope of this.scopes) {
      const add = (name: string, line: number) => {
        if (name === "self" && scope.cls) fail(line, "self に値を代入することはできません");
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
          for (const target of stmt.targets) if (target.kind === "name") add(target.id, stmt.line);
        } else if (stmt.kind === "augassign" && stmt.target.kind === "name") {
          add(stmt.target.id, stmt.line);
        } else if (stmt.kind === "for") {
          add(stmt.target, stmt.line);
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
      if (this.classes.has(name)) fail(1, `${name} という名前が、変数とクラスの両方に使われているので、訳せません`);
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
        if (expr.kind === "call") this.checkCall(expr, scope);
        // 古い書き方「親クラス名.__init__(self, …)」は、ていねいに案内する（このあと「クラスを値として使う形」のエラーになってしまうため）
        if (expr.kind === "method" && expr.target.kind === "name" && this.classes.has(expr.target.id)) {
          fail(
            expr.line,
            `${expr.target.id}.${expr.name}(…) のように、クラスの名前からメソッドを呼ぶ形は訳せません（親クラスのメソッドは、super().${expr.name}(…) と書いて呼んでください）`,
          );
        }
        // メソッドの名前：リストの append・pop・insert か、どれかのクラスで定義したメソッドだけ。
        // （どのクラスのメソッドかは、型が決まってから、書き出しのときに確かめる）
        if (expr.kind === "method" && !LIST_METHODS.includes(expr.name) && !this.methodScopes.some((m) => m.name === expr.name)) {
          fail(
            expr.line,
            `メソッド ${expr.name}() は訳せません（訳せるのは、リストの append・pop・insert(0, x) と、class で定義したメソッドだけです）`,
          );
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
    // メソッドの中の self は、そのインスタンス自身（変数として宣言はしない）
    if (name === "self" && scope.cls) return;
    if (this.classes.has(name)) fail(line, `クラス ${name} を、値として使う形は訳せません（インスタンスは ${name}(…) と書いて作ります）`);
    if (this.module.locals.includes(name)) {
      if (scope !== this.module) this.sharedGlobals.add(name);
      return;
    }
    if (this.functions.has(name)) fail(line, `関数 ${name} を、値として使う形は訳せません（関数は ${name}(…) と呼び出して使います）`);
    if (SUPPORTED_BUILTINS.includes(name) || UNSUPPORTED_BUILTINS.includes(name)) {
      fail(line, `${name} を、値として使う形は訳せません`);
    }
    if (name === "self") fail(line, "self は、クラスのメソッドの中でだけ使えます");
    if (name === "__name__") {
      fail(line, "__name__ は、if __name__ == \"__main__\": の形でだけ訳せます");
    }
    fail(line, `変数 ${name} が見つかりません（値を入れる前に使っているか、名前の打ちまちがいかもしれません）`);
  }

  /** 呼び出している関数が、定義された関数か、訳せる組み込み関数かを確かめる */
  private checkCall(call: Extract<PyExpr, { kind: "call" }>, scope: Scope): void {
    if (call.func === "super") {
      // super()：親クラス。親のあるクラスのメソッドの中で、かっこの中を空にした形だけ
      const parent = scope.cls ? this.classes.get(scope.cls)?.parent : null;
      if (!parent) fail(call.line, "super() は、親クラスのあるクラス（class 子(親): の形）のメソッドの中でだけ使えます");
      if (call.args.length > 0 || call.keywords.length > 0) {
        fail(call.line, "super(クラス, self) のように、かっこの中に何か書く形は訳せません（super() と書いてください）");
      }
      return;
    }
    const target = this.functions.get(call.func);
    if (target) {
      if (call.keywords.length > 0) fail(call.line, `関数 ${call.func} に「名前=値」の形で引数を渡す書き方は訳せません`);
      if (call.args.length !== target.params.length) {
        fail(call.line, `関数 ${call.func} の引数は ${target.params.length} 個ですが、${call.args.length} 個で呼び出しています`);
      }
      return;
    }
    const cls = this.classes.get(call.func);
    if (cls) {
      // クラスの名前( ) はインスタンスを作る。引数は、__init__ の引数（self を除く）と同じ数だけ渡す
      // 子クラスに __init__ がなければ、いちばん近い親の __init__ が使われる（Python の決まり。実行エンジンも同じ）
      const count = this.findMethod(cls, "__init__")?.params.length ?? 0;
      if (call.keywords.length > 0) fail(call.line, `クラス ${call.func} に「名前=値」の形で引数を渡す書き方は訳せません`);
      if (call.args.length !== count) {
        fail(call.line, `クラス ${call.func} の __init__ の引数（self を除く）は ${count} 個ですが、${call.args.length} 個で作ろうとしています`);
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
    if (call.func === "sum") fail(call.line, "sum() は、sum(リスト) の形だけ訳せます");
    if (call.func === "enumerate") fail(call.line, "enumerate() は、for i, x in enumerate(リスト): の形でだけ訳せます");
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
    const joined = this.join(old, type);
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
        if (expr.id === "self" && scope.cls) return objType(scope.cls);
        return this.typeOfName(expr.id, scope);
      case "attr":
        // p.x：p のクラスの、メンバ変数 x の型（p の型やメンバ変数がまだ分からなければ UNKNOWN）
        return this.memberType(this.typeOf(expr.target, scope), expr.name);
      case "list": {
        let element: PyType = UNKNOWN;
        for (const item of expr.elements) {
          const joined = this.join(element, this.typeOf(item, scope));
          if (!joined) fail(expr.line, "リストの中に、種類のちがう値（文字列と数など）が混ざっているので、訳せません");
          element = joined;
        }
        return { ...element, dims: element.dims + 1 };
      }
      case "grid": {
        const value = this.typeOf(expr.value, scope);
        if (value.dims > 0) fail(expr.line, "三次元以上のリストは訳せません");
        return { ...value, dims: 2 };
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
        const owner = this.typeOf(expr.target, scope);
        // p.total()：p のクラスのメソッドの戻り値の型
        const cls = this.classOf(owner);
        if (cls) return this.findMethod(cls, expr.name)?.returnType ?? UNKNOWN;
        if (expr.name !== "pop") return UNKNOWN;
        return owner.dims > 0 ? { ...owner, dims: owner.dims - 1 } : UNKNOWN;
      }
      case "index": {
        const target = this.typeOf(expr.target, scope);
        if (target.dims > 0) return { ...target, dims: target.dims - 1 };
        if (target.base === "str") return { base: "str", dims: 0 };
        return UNKNOWN;
      }
      default:
        return UNKNOWN;
    }
  }

  /** インスタンスの型 owner の、メンバ変数 name の型（親から引き継いだものも探す。分からなければ UNKNOWN） */
  private memberType(owner: PyType, name: string): PyType {
    const cls = this.classOf(owner);
    return (cls ? this.findMember(cls, name)?.type : undefined) ?? UNKNOWN;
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
      return { ...value, dims: 1 };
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
    if (left.base === "obj" || right.base === "obj") {
      fail(expr.line, "クラスのインスタンスを、計算に使う形は訳せません（p.x のように、メンバ変数を使ってください）");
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
    if (this.classes.has(expr.func)) return objType(expr.func); // クラスの名前( ) は、そのクラスのインスタンス
    if (expr.func === "super") {
      // super() は、親クラスのインスタンスとして扱う（super().show() で、親クラスのメソッドが見つかるように）
      const parent = scope.cls ? this.classes.get(scope.cls)?.parent : null;
      return parent ? objType(parent) : UNKNOWN;
    }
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
        for (const arg of expr.args) result = this.join(result, this.typeOf(arg, scope)) ?? result;
        return result;
      }
      default:
        return UNKNOWN;
    }
  }

  /**
   * 代入先（x、a[i]、m[i][j]、self.x、self.items[i]）に、型 type の値を入れたことを記録する。
   * a[i] = 3 なら、a は「整数の配列」と分かります。self.x = 3 なら、そのクラスのメンバ変数 x は整数と分かります。
   *
   * 代入先を外側から1段ずつはがしていきます（再帰）。
   *   a[i] に 整数            → a に「整数の配列」
   *   self.items[i] に 整数   → self.items に「整数の配列」 → クラスのメンバ変数 items に「整数の配列」
   */
  private addTargetType(target: PyExpr, type: PyType, scope: Scope, line: number): void {
    if (target.kind === "name") {
      this.addType(target.id, scope, type, line);
      return;
    }
    if (target.kind === "attr") {
      // p.x = 値：p がどのクラスのインスタンスか、まだ分からなければ、次の読み直しにまかせる
      const cls = this.classOf(this.typeOf(target.target, scope));
      if (cls) this.addMemberType(cls, target.name, type, line);
      return;
    }
    if (target.kind === "index") {
      const current = this.typeOf(target.target, scope);
      if (current.base === "str" && current.dims === 0) {
        const root = targetRoot(target)?.root ?? "s";
        fail(line, `文字列 ${root} の1文字を書き換えること（${root}[i] = …）はできません（Python でもエラーになります）`);
      }
      this.addTargetType(target.target, { ...type, dims: type.dims + 1 }, scope, line);
      return;
    }
    fail(line, "この形の代入は訳せません（代入の左には、変数・リストの要素・メンバ変数を書きます）");
  }

  /**
   * クラスのメンバ変数の型に、新しく分かった型を合わせる（変数の addType と同じ考え方）。
   *
   * @param cls クラスの情報
   * @param member メンバ変数の名前
   */
  private addMemberType(start: ClassInfo, member: string, type: PyType, line: number): void {
    // 親から引き継いだメンバ変数なら、それを宣言している親クラスの型に合わせる（なければ、このクラスのメンバ変数にする）
    const cls = this.findMember(start, member)?.owner ?? start;
    if (this.findMethod(start, member)) {
      fail(line, `クラス ${start.name} で、${member} という名前が、メンバ変数とメソッドの両方に使われているので、訳せません`);
    }
    this.allNames.add(member);
    const old = cls.members.get(member);
    if (!old) {
      cls.members.set(member, type);
      this.changed = true;
      return;
    }
    const joined = this.join(old, type);
    if (!joined) {
      fail(
        line,
        `クラス ${cls.name} のメンバ変数 ${member} に、種類のちがう値（${describeType(old)}と${describeType(type)}）を入れているので、訳せません（擬似言語の変数は、1つの型の値しか入れられません）`,
      );
    }
    if (!sameType(old, joined)) {
      cls.members.set(member, joined);
      this.changed = true;
    }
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
        // a.append(x)・a.insert(0, x)：a は「x の型の配列」（a が、append というメソッドを持つクラスのインスタンスなら別）
        const added =
          expr.kind === "method" && expr.name === "append" && expr.args.length === 1
            ? expr.args[0]
            : expr.kind === "method" && expr.name === "insert" && expr.args.length === 2
              ? expr.args[1]
              : null;
        if (expr.kind === "method" && added && ["name", "attr", "index"].includes(expr.target.kind)) {
          if (!this.classOf(this.typeOf(expr.target, scope))) {
            const value = this.typeOf(added, scope);
            this.addTargetType(expr.target, { ...value, dims: value.dims + 1 }, scope, stmt.line);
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
          if (t.dims > 0) this.addType(stmt.target, scope, { ...t, dims: t.dims - 1 }, stmt.line);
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
            const joined = this.join(scope.returnType, t);
            if (!joined) fail(stmt.line, `${scopeLabel(scope)} が、種類のちがう値を返しているので、訳せません`);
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
      // クラスの名前( ) なら、渡した値が __init__ の引数になる
      const cls = this.classes.get(expr.func);
      const callee = target ?? (cls ? this.findMethod(cls, "__init__") : null);
      if (callee && expr.args.length === callee.params.length) {
        expr.args.forEach((arg, i) => this.addType(callee.params[i], callee, this.typeOf(arg, scope), expr.line));
      }
    }
    if (expr.kind === "method") {
      // p.add(3)：p のクラスのメソッド add の引数に、渡した値の型を記録する（引数の数が合わないときは、書き出しでエラーにする）
      // 上書きしたメソッド・されたメソッドにも、同じ型を伝える（relatedMethods の説明を参照）
      const cls = this.classOf(this.typeOf(expr.target, scope));
      // ただし super().名前(…) と __init__ は、呼ばれるメソッドが1つに決まっている（多態にならない）ので、それだけに伝える
      const exact = this.isSuper(expr.target) || expr.name === "__init__";
      const found = cls && exact ? this.findMethod(cls, expr.name) : null;
      const targets = !cls ? [] : exact ? (found ? [found] : []) : this.relatedMethods(cls, expr.name);
      for (const method of targets) {
        if (expr.args.length !== method.params.length) continue;
        expr.args.forEach((arg, i) => this.addType(method.params[i], method, this.typeOf(arg, scope), expr.line));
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
    for (const scope of [...this.functions.values(), ...this.methodScopes]) {
      if (scope.returnType && scope.bareReturnLine !== null) {
        fail(scope.bareReturnLine, `${scopeLabel(scope)} の中で、値を返す return と、値を返さない return が混ざっているので、訳せません`);
      }
      if (scope.name === "__init__" && scope.returnType) {
        fail(scope.def?.line ?? 1, `${scopeLabel(scope)} は、値を返せません`);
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
      const where = scope.name ? `${scopeLabel(scope)} の` : "";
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
        const typeName = filledTypeName(dims);
        const role = scope.params.includes(name) ? "引数" : "変数";
        this.notes.push(`${where}${role} ${name} の型が分からなかったので，${typeName}にしました`);
      }
      if (scope.returnType && scope.returnType.base === "unknown") {
        scope.returnType = { base: "int", dims: scope.returnType.dims };
        filled = true;
        this.notes.push(`${scopeLabel(scope)} の戻り値の型が分からなかったので，整数型にしました`);
      }
    }
    // クラスのメンバ変数（self.next = None としか書かれていない、など）
    for (const cls of this.classes.values()) {
      for (const [member, t] of cls.members) {
        if (t.base !== "unknown") continue;
        cls.members.set(member, { base: "int", dims: t.dims });
        filled = true;
        this.notes.push(`クラス ${cls.name} のメンバ変数 ${member} の型が分からなかったので，${filledTypeName(t.dims)}にしました`);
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

/** 型が分からずに整数型で補ったときの、型の名前（notes に出す） */
function filledTypeName(dims: number): string {
  return dims === 0 ? "整数型" : dims === 1 ? "整数型の配列" : "整数型の二次元配列";
}
