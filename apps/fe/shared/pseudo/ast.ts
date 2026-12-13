/*
  ================================================================
  擬似言語の実行エンジン：プログラムの構造（AST）の型
  ================================================================
  AST（abstract syntax tree＝抽象構文木）とは、プログラムを「木の形」で表したデータです。
  例：  s ← s + data[i]  は、次のような入れ子になります。

      代入（assign）
       ├─ 代入先：変数 s
       └─ 値：足し算（binary "+"）
                ├─ 左：変数 s
                └─ 右：配列の要素（index）… 配列：変数 data、要素番号：変数 i

  構文解析（parser.ts）がこの木を作り、実行（interpreter.ts）がこの木をたどります。
  木にしておくと、「掛け算は足し算より先」のような順序や、if の中の while のような入れ子が、
  そのまま木の形に表れるので、実行する側は上から順にたどるだけで済みます。

  どの節（木の1つ1つの点）にも line（行番号）を持たせています。
  エラーの「何行目」と、トレース表の「何行目を実行したか」に使うためです。

  ■ 型の書き方について
    type Expr = { kind: "num"; … } | { kind: "str"; … } | …  のように、kind という共通の項目で
    種類を見分ける書き方を「判別共用体（discriminated union）」といいます。
    switch (expr.kind) と書くと、TypeScript が「この枝では expr はこの形」と分かってくれます。
*/

/**
 * 変数・引数・戻り値の型。
 *   base  … もとになる型の名前。"整数型" "実数型" "文字型" "文字列型" "論理型" か、クラスの名前（例："ListElement"）
 *   shape … "scalar"＝1つの値、"array"＝配列、"array2"＝二次元配列（「〜の二次元配列」「〜配列の配列」）
 *   text  … プログラムに書かれた形（例："整数型の配列"）。メッセージの表示に使う
 * クラスの名前に「型」を付けた書き方（「Visitor型の配列」。2026-12-13 に追加）では、base は "Visitor"（「型」なし）、
 * text は "Visitor型の配列"（書かれたまま）になります。
 */
export type TypeRef = {
  base: string;
  shape: "scalar" | "array" | "array2";
  text: string;
};

/** 二項演算子（左と右の2つの値から1つの値を作る演算子）の種類 */
export type BinaryOp =
  | "+"
  | "-"
  | "×"
  | "÷" // 割り算（割り切れなければ小数になる）
  | "quot" // 「a ÷ b の商」＝整数の商（小数点以下は切り捨て）
  | "mod" // 余り
  | "pow" // 累乗「a の b 乗」（2026-12-13 に追加）
  | "∧" // ビットごとの論理積
  | "∨" // ビットごとの論理和
  | "<<" // 左シフト
  | ">>" // 右シフト
  | "="
  | "≠"
  | "<"
  | "≦"
  | ">"
  | "≧"
  | "and"
  | "or";

/** 式（値を計算するもの） */
export type Expr =
  /** 数（例：10、2.5） */
  | { kind: "num"; value: number; line: number }
  /** 文字列（例："abc"） */
  | { kind: "str"; value: string; line: number }
  /** 論理型の定数 true / false */
  | { kind: "bool"; value: boolean; line: number }
  /** 未定義（「未定義」「未定義の値」） */
  | { kind: "undef"; line: number }
  /** 変数（例：cnt） */
  | { kind: "var"; name: string; line: number }
  /** 配列の要素（例：data[i]、m[i, j]）。indices は要素番号の式（二次元なら2つ） */
  | { kind: "index"; target: Expr; indices: Expr[]; line: number }
  /** メンバ変数（例：p.next、p.next.val）。target はインスタンスを表す式、name はメンバ変数の名前 */
  | { kind: "member"; target: Expr; name: string; line: number }
  /** 手続・関数の呼出し（例：gcd(a, b)） */
  | { kind: "call"; name: string; args: Expr[]; line: number }
  /** メソッドの呼出し（例：s.add(a)）。target はインスタンスを表す式、name はメソッドの名前 */
  | { kind: "methodCall"; target: Expr; name: string; args: Expr[]; line: number }
  /**
   * 親クラスのコンストラクタ・メソッドの呼出し（2026-12-13 に追加。クラスの継承）。
   *   super(a, b)      … 親クラスのコンストラクタを呼ぶ。method は null
   *   super.name(a, b) … 親クラスのメソッド name を呼ぶ（子クラスで上書きしていても、親のほうが動く）。method は "name"
   * 構文解析がこの節を作るのは、親のあるクラス（「クラス: Dog（Animal を継承）」）の、メソッド・コンストラクタの中だけです。
   * それ以外の場所の super は、今までどおり、ふつうの名前（変数・手続の名前）として読みます。
   */
  | { kind: "superCall"; method: string | null; args: Expr[]; line: number }
  /** 単項演算（値1つに付ける演算）：not、＋、－ */
  | { kind: "unary"; op: "not" | "+" | "-"; operand: Expr; line: number }
  /** 二項演算（例：a + b、a ≦ b、a and b） */
  | { kind: "binary"; op: BinaryOp; left: Expr; right: Expr; line: number }
  /** 「x が 未定義」（negate が true なら「x が 未定義でない」） */
  | { kind: "isUndef"; operand: Expr; negate: boolean; line: number }
  /** 「dataの要素数」「mの行数」「mの列数」「sの文字数」 */
  | { kind: "length"; target: Expr; what: "要素数" | "行数" | "列数" | "文字数"; line: number }
  /** 「s の i 文字目の文字」 */
  | { kind: "charAt"; target: Expr; position: Expr; line: number }
  /** 配列の中身を並べた形（例：{1, 2, 3}、{}、{{1, 2}, {3, 4}}） */
  | { kind: "arrayLit"; elements: Expr[]; line: number }
  /** 同じ値を並べた配列（例：{n個の 0}） */
  | { kind: "arrayFill"; count: Expr; value: Expr; line: number }
  /**
   * 「tmp の全ての要素」（2026-12-13 に追加）。配列の要素を、1つずつ別々の値として並べたもの。
   * 出力の文（Stmt の output）の items の中にだけ現れます（「tmp の全ての要素と moves をこの順に出力する」）。
   * target は配列を表す式
   */
  | { kind: "spread"; target: Expr; line: number }
  /** 同じ値を並べた二次元配列（例：{n行m列の 0}） */
  | { kind: "arrayFill2"; rows: Expr; cols: Expr; value: Expr; line: number };

/** if 文の「条件と、そのときの処理」1組（if と elseif の分） */
export type IfBranch = { cond: Expr; body: Stmt[]; line: number };

/** 文（実行する1つの命令） */
export type Stmt =
  /** 変数の宣言（例：整数型: i, j ／ 大域: 整数型の配列: data ← {1, 2}）。items は宣言する変数（複数のことがある） */
  | {
      kind: "decl";
      global: boolean;
      type: TypeRef;
      items: { name: string; init: Expr | null }[];
      line: number;
    }
  /** 代入（例：cnt ← cnt + 1、data[i] ← 0） */
  | { kind: "assign"; target: Expr; value: Expr; line: number }
  /** 手続の呼出しだけの文（例：push(1)） */
  | { kind: "call"; expr: Expr; line: number }
  /** if 〜 elseif 〜 else 〜 endif。branches の1つ目が if、2つ目以降が elseif */
  | { kind: "if"; branches: IfBranch[]; elseBody: Stmt[] | null; line: number }
  /** while 〜 endwhile（前判定の繰返し） */
  | { kind: "while"; cond: Expr; body: Stmt[]; line: number }
  /** do 〜 while（後判定の繰返し）。condLine は最後の while の行 */
  | { kind: "doWhile"; body: Stmt[]; cond: Expr; condLine: number; line: number }
  /** for (i を A から B まで C ずつ増やす／減らす) 〜 endfor */
  | {
      kind: "for";
      varName: string;
      from: Expr;
      to: Expr;
      step: Expr;
      direction: "up" | "down";
      body: Stmt[];
      line: number;
    }
  /** return（value が null なら、値を返さずに戻る） */
  | { kind: "return"; value: Expr | null; line: number }
  /** 「繰返し処理を終了する」（いちばん内側の繰返しを抜ける） */
  | { kind: "break"; line: number }
  /**
   * 出力。mode は並べ方：
   *   "each"   … 値を1つずつ出力（「x を出力する」「a と b をこの順に出力する」）
   *   "comma"  … コンマで区切って1つにまとめて出力（「〜をこの順にコンマ区切りで出力する」）
   *   "concat" … すき間なくつなげて1つにまとめて出力（「〜をこの順に続けて出力する」「〜連結して出力する」）
   */
  | { kind: "output"; items: Expr[]; mode: "each" | "comma" | "concat"; line: number }
  /**
   * 「空白を出力する」（what: "space"）と「改行を出力する」（what: "newline"）。2026-12-13 に追加（alg-0252）。
   * 「改行を出力する」があるプログラムは、行ごとに出力する決まりになる（Program の lineOutput を参照）
   */
  | { kind: "outputSpecial"; what: "space" | "newline"; line: number }
  /** 「stの末尾 に x を追加する」 */
  | { kind: "append"; target: Expr; value: Expr; line: number }
  /** 「stの末尾の要素を削除する」 */
  | { kind: "removeLast"; target: Expr; line: number }
  /** 「queueの先頭の要素を削除する」（後ろの要素は1つずつ前に詰まる） */
  | { kind: "removeFirst"; target: Expr; line: number }
  /** 「dqの先頭に x を追加する」（もとの要素は1つずつ後ろにずれる。2026-11-21 に追加） */
  | { kind: "prepend"; target: Expr; value: Expr; line: number }
  /**
   * 「a[1] と a[2] の値を入れ替える」（2026-11-21 に追加）。
   * left・right は、どちらも代入できる式（変数・配列の要素・メンバ変数）
   */
  | { kind: "swap"; left: Expr; right: Expr; line: number };

/** 手続・関数の宣言（○ で始まる行と、その中身） */
export type Procedure = {
  name: string;
  /** 引数（名前と型） */
  params: { name: string; type: TypeRef }[];
  /** 戻り値の型。値を返さない「手続」なら null */
  returnType: TypeRef | null;
  body: Stmt[];
  line: number;
};

/**
 * クラスの宣言。
 * プログラムの中の「クラス: 名前」（parser.ts の parseClass）からも、設定で外から渡された定義
 * （classes.ts）からも、この同じ形を作ります。実行する側（interpreter.ts）が、出どころを気にせずに済むようにするためです。
 */
export type ClassDecl = {
  /** クラスの名前（例："ListElement"） */
  name: string;
  /**
   * 親クラスの名前（2026-12-13 に追加。「クラス: Dog（Animal を継承）」の Animal）。
   * 継承していないクラスでは、この項目そのものがありません（今までの ClassDecl と同じ形のまま）。
   * 親クラスは、プログラムの中のクラスでも、設定で外から渡されたクラスでもかまいません。
   * fields・methods・ctor に入るのは「このクラスに書かれたもの」だけで、親から引き継いだものは入りません
   * （引き継いだ分は、実行する側が親をたどって探します。interpreter.ts の「クラスの継承」）。
   */
  parent?: string;
  /** メンバ変数。書かれた順。init は最初の値の式（なければ null＝未定義）。インスタンスを作るたびに計算する */
  fields: { name: string; type: TypeRef; init: Expr | null; line: number }[];
  /**
   * コンストラクタ（インスタンスを作るときに呼ぶ手続）を、擬似言語で書いたもの。
   * クラスと同じ名前の ○ の手続（例：○ListElement(整数型: v)）。書かれていなければ null
   */
  ctor: Procedure | null;
  /**
   * 「引数の値を、決まったメンバ変数に入れるだけ」のコンストラクタ（設定で外から渡すときの constructorParams）。
   * field は、その引数を入れるメンバ変数の名前。使わないときは null
   */
  autoCtor: { name: string; type: TypeRef; field: string }[] | null;
  /** メソッド（コンストラクタ以外の手続・関数）。書かれた順 */
  methods: Procedure[];
  /**
   * 設定で外から渡された定義なら true。
   * このとき、メソッドの中の行番号は「利用者に見えているプログラム」の行ではないので、
   * トレースに記録せず、エラーは呼び出した行に付け替えます（interpreter.ts の invoke）
   */
  external: boolean;
  /** 宣言の行（「クラス:」の行。外から渡された定義では 1） */
  line: number;
};

/** プログラム全体 */
export type Program = {
  /** 手続・関数の外に書かれた文（「大域:」の宣言を含む）。書かれた順 */
  topLevel: Stmt[];
  /** 手続・関数の一覧。書かれた順 */
  procedures: Procedure[];
  /** プログラムの中で宣言されたクラスの一覧。書かれた順 */
  classes: ClassDecl[];
  /**
   * 「改行を出力する」が1つでもあるか（2026-12-13 に追加。alg-0252）。
   * true のときは、「〜を出力する」「空白を出力する」の値を同じ行につなげていき、「改行を出力する」で行を区切る。
   * false（ふつうのプログラム）のときは、今までどおり「〜を出力する」1回ごとに1行。
   * 「改行を出力する」を使わないプログラムの結果を変えないために、プログラムごとに切り替えている
   */
  lineOutput?: boolean;
};
