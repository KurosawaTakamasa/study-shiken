/*
  ================================================================
  Python → 擬似言語の翻訳：Python のプログラムの構造（AST）
  ================================================================
  AST（抽象構文木）とは、プログラムを「文の中に式があり、式の中にさらに式がある」という木の形で表したものです。
  構文解析（parser.ts）がこの形を作り、型の推測（infer.ts）と書き出し（emitter.ts）がこの形を読みます。

  ここにあるのは、訳せる範囲の Python（代入・if・while・for・def・class など）の形だけです。
  訳せない書き方（import・try など）は、構文解析の段階でエラーにするので、木の形を用意していません。
  どの形にも line（Python の行番号）を持たせて、エラーや lineMap（行の対応表）に使います。

  ■ 「読んだ直後にだけある形」
    内包表記（listcomp）・条件式（ifexp）・in（contains）の3つは、擬似言語に「式」としては書けません。
    そこで、構文解析のすぐあとの書き直し（desugar.ts）で、for 文や if 文に開いてしまいます。
    型の推測（infer.ts）と書き出し（emitter.ts）には、この3つの形は届きません。
*/

/** 二項演算子（値2つから値を作る演算子） */
export type PyBinOp = "+" | "-" | "*" | "/" | "//" | "%" | "**";

/** 比較の演算子 */
export type PyCmpOp = "==" | "!=" | "<" | "<=" | ">" | ">=";

/** 式（値を表すもの） */
export type PyExpr =
  /** 数。isFloat は 2.5 のように小数点が付いているか */
  | { kind: "num"; value: number; isFloat: boolean; line: number }
  | { kind: "str"; value: string; line: number }
  /**
   * f 文字列 f"x={x}, y={y}"。parts は、文字の部分（string）と { } の中の式（PyExpr）を、書いた順に並べたもの。
   * 例：f"x={x}さん" → ["x=", 名前 x, "さん"]。となり合う文字の部分は1つにまとめ、空の文字の部分は入れない。
   */
  | { kind: "fstring"; parts: (string | PyExpr)[]; line: number }
  | { kind: "bool"; value: boolean; line: number }
  | { kind: "none"; line: number }
  | { kind: "name"; id: string; line: number }
  /** リスト [1, 2, 3] */
  | { kind: "list"; elements: PyExpr[]; line: number }
  /**
   * 二次元のリスト [[value] * cols for _ in range(rows)]。
   * この形の内包表記だけは、for 文に開かずに、擬似言語の {rows行cols列の value} にそのまま訳す（ほかの内包表記は listcomp）
   */
  | { kind: "grid"; value: PyExpr; cols: PyExpr; rows: PyExpr; line: number }
  | { kind: "binop"; op: PyBinOp; left: PyExpr; right: PyExpr; line: number }
  | { kind: "unary"; op: "-" | "+" | "not"; operand: PyExpr; line: number }
  | { kind: "boolop"; op: "and" | "or"; left: PyExpr; right: PyExpr; line: number }
  /** 比較。a < b < c のような続けた比較は、ops と rights に並べる（a < b and b < c と同じ意味） */
  | { kind: "compare"; left: PyExpr; ops: PyCmpOp[]; rights: PyExpr[]; line: number }
  /** 関数の呼出し f(x)。keywords は print(x, end="") の end のような「名前=値」の引数 */
  | { kind: "call"; func: string; args: PyExpr[]; keywords: { name: string; value: PyExpr }[]; line: number }
  /** メソッドの呼出し a.append(x)、a.pop() */
  | { kind: "method"; target: PyExpr; name: string; args: PyExpr[]; line: number }
  /** 添字 a[i]（リストの要素、文字列の文字） */
  | { kind: "index"; target: PyExpr; index: PyExpr; line: number }
  /** 属性 p.name、self.count（クラスのインスタンスのメンバ変数。かっこの付かない「.名前」） */
  | { kind: "attr"; target: PyExpr; name: string; line: number }
  /**
   * リスト内包表記 [element for variable in iter if cond]（cond は、if がなければ null）。
   * desugar.ts で for 文に開く（ファイルの先頭の「読んだ直後にだけある形」）。
   */
  | { kind: "listcomp"; element: PyExpr; variable: string; iter: PyExpr; cond: PyExpr | null; line: number }
  /** 条件式（三項演算子）then if cond else otherwise。desugar.ts で if 文に開く */
  | { kind: "ifexp"; cond: PyExpr; then: PyExpr; otherwise: PyExpr; line: number }
  /** item in list（negated が true なら item not in list）。desugar.ts で「for で1つずつ調べる」形に開く */
  | { kind: "contains"; item: PyExpr; list: PyExpr; negated: boolean; line: number };

/** if 文の枝1つ（if か elif） */
export type PyIfBranch = { cond: PyExpr; body: PyStmt[]; line: number };

/** 文 */
export type PyStmt =
  /** 代入。a = 1 は targets・values が1つずつ。a, b = b, a は2つずつ */
  | { kind: "assign"; targets: PyExpr[]; values: PyExpr[]; line: number }
  /** 複合代入 x += 1 など */
  | { kind: "augassign"; target: PyExpr; op: PyBinOp; value: PyExpr; line: number }
  /** 式だけの文（print(x)、f(x)、a.append(x)、関数の説明の文字列） */
  | { kind: "expr"; expr: PyExpr; line: number }
  | { kind: "if"; branches: PyIfBranch[]; elseBody: PyStmt[] | null; line: number }
  | { kind: "while"; cond: PyExpr; body: PyStmt[]; line: number }
  /**
   * for target in iter:
   * search … desugar.ts が「x in a」を開いて作った for なら true（a が文字列のときにエラーにするための目印。
   *          1文字ずつ比べる形では、"ab" in "cab" のような「文字列の中の文字列」を正しく調べられないため）
   */
  | { kind: "for"; target: string; iter: PyExpr; body: PyStmt[]; line: number; search?: boolean }
  /**
   * 関数の定義。クラスの中のメソッドなら、cls にクラスの名前が入る
   * （params には、最初の引数 self を入れない。擬似言語のメソッドには self にあたる引数がないため）。
   */
  | { kind: "def"; name: string; params: string[]; body: PyStmt[]; line: number; cls?: string }
  /**
   * クラスの定義 class 名前: の中に、メソッド（def）が並ぶ。__init__ はコンストラクタ。
   * parent は、継承するとき（class Dog(Animal):）の親クラスの名前。継承しなければ null
   */
  | { kind: "class"; name: string; parent: string | null; methods: PyDef[]; line: number }
  /**
   * 訳すときに補ったことの知らせ（Python の文ではない）。desugar.ts が、書き直した文の前に入れる。
   * 書き出し（emitter.ts）は、これを notes に1回だけ足して、擬似言語の行は書かない。
   */
  | { kind: "note"; key: string; text: string; line: number }
  | { kind: "return"; value: PyExpr | null; line: number }
  | { kind: "break"; line: number }
  | { kind: "pass"; line: number }
  | { kind: "global"; names: string[]; line: number };

/** for 文の形だけを取り出した型（関数の引数の型に使う） */
export type PyFor = Extract<PyStmt, { kind: "for" }>;

/** def 文の形だけを取り出した型 */
export type PyDef = Extract<PyStmt, { kind: "def" }>;
