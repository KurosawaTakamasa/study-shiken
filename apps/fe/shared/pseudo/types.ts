/*
  ================================================================
  擬似言語の実行エンジン：外に見せる型（実行の設定・結果・エラー）
  ================================================================
  基本情報技術者試験の科目B で使われる「擬似言語」を、ブラウザの中だけで動かすしくみ（shared/pseudo/）のうち、
  画面側（呼び出す側）が使う型をまとめたファイルです。

  全体の流れ（ファイルの分け方）は次のとおりです。
    1. lexer.ts       字句解析 … 文字の並びを「単語（トークン）」の並びに分ける
    2. parser.ts      構文解析 … トークンの並びを、プログラムの構造（木の形。ast.ts）に組み立てる
    3. interpreter.ts 実行     … その木を上からたどって、1文ずつ実行する
    4. index.ts       入口     … 1〜3 をつないだ runPseudo() を外に見せる

  ここには処理は書かず、型だけを書きます。型だけを別のファイルにしておくと、
  画面側は「どんな形のデータが返ってくるか」をこのファイルだけ読めば分かります。
*/

/**
 * 擬似言語の値を、TypeScript（JavaScript）の値で表したもの。
 *   整数型・実数型 … number（例：3、2.5）
 *   文字型・文字列型 … string（例："A"、"abc"）。文字型は「1文字の文字列」として扱います
 *   論理型 … boolean（true / false）
 *   配列 … JavaScript の配列。二次元配列は「配列の配列」（例：[[1, 2], [3, 4]]）
 *   未定義 … null（擬似言語の「未定義」＝変数に値が入っていない状態）
 *   クラスのインスタンス … PseudoInstance（すぐ下の型）
 *
 * 配列の中身は、JavaScript の配列なので内部ではいつも 0 番目から始まります。
 * 擬似言語のプログラムから見た要素番号（1 から、または 0 から）との変換は、実行のとき（interpreter.ts）に行います。
 */
export type PseudoValue = number | string | boolean | null | PseudoValue[] | PseudoInstance;

/**
 * クラスのインスタンス（クラスをもとに作った「実体」。例：ListElement(5) で作った、リストの要素1つ）。
 *   kind      … いつも "instance"。ふつうの JavaScript のオブジェクトと見分けるための目印です
 *   className … クラスの名前（例："ListElement"）
 *   fields    … メンバ変数の名前 → 値（例：{ val: 5, next: null }）
 *
 * ■ 継承したクラスのインスタンス
 *   className は、インスタンスを作ったクラス（子クラス）の名前です。fields には、親クラスから引き継いだ
 *   メンバ変数（先）と、子クラスで足したメンバ変数（後）の両方が入ります。
 *
 * ■ インスタンスは「参照」で扱います
 *   「b ← a」と代入しても複製はされず、a と b は同じインスタンスを指します（b のメンバ変数を書き換えると、
 *   a から見ても変わります）。問題プールに、この性質を問う問題があります（alg-0044、alg-0139、alg-0145）。
 *
 * ■ 画面側での注意
 *   ・entry の引数や globals に、この形の値を渡せます（例：要素が2つのリスト
 *     { kind: "instance", className: "ListElement",
 *       fields: { val: 1, next: { kind: "instance", className: "ListElement", fields: { val: 2, next: null } } } }）。
 *     書かなかったメンバ変数は「未定義」になります。
 *   ・戻り値（returnValue）のインスタンスは、自分自身をたどって指していること（循環）があります。
 *     JSON.stringify に渡すとエラーになるので、画面に出すときは formatPseudoValue()（index.ts）で文字列にしてください。
 */
export type PseudoInstance = {
  kind: "instance";
  className: string;
  fields: Record<string, PseudoValue>;
};

/**
 * クラスの定義を、プログラムの外から渡すときの形（RunOptions の classes）。JSON でそのまま書けます。
 *
 * 問題プールでは、クラスの宣言はプログラムの中に書かれず、問題文の表や文章で説明されます
 * （例：alg-0023「クラス ListElement のメンバ変数 val・next」「ListElement(x) は，val が x で next が未定義の要素を生成する」）。
 * その説明を、この形に書き写して渡します。
 *
 *   {
 *     name: "ListElement",
 *     fields: [
 *       { name: "val", type: "整数型" },
 *       { name: "next", type: "ListElement" },
 *     ],
 *     constructorParams: [{ name: "x", type: "整数型", field: "val" }],
 *   }
 *
 *   name   … クラスの名前（半角の英字で始まる名前）
 *   parent … 親クラスの名前（2026-12-13 に追加。省略時は、継承しないクラス）。
 *            同じ classes の中のクラスでも、プログラムの中の「クラス:」で宣言したクラスでもかまいません。
 *            親のメンバ変数・メソッド・コンストラクタを引き継ぎます。fields・methods には、このクラスで足す分だけを書きます。
 *            methods の中では、「super(…)」で親のコンストラクタを、「super.名前(…)」で親のメソッドを呼べます
 *            （プログラムの中の「クラス: Dog（Animal を継承）」と同じ。くわしくは interpreter.ts の「クラスの継承」）。
 *            constructorParams の field には、親から引き継いだメンバ変数の名前も書けます
 *   fields … メンバ変数。上から順に、トレース表や出力に並びます
 *     name … メンバ変数の名前
 *     type … 型を、擬似言語の宣言と同じ書き方で（"整数型"、"文字列型"、"ListElement"、"Alarmの配列" など）
 *     init … インスタンスを作ったときの最初の値。省略時は「未定義」（null）。
 *            数・文字列・true/false・配列を書けます（例：0、"閉"、[]）。インスタンスごとに複製して入れます
 *   constructorParams … コンストラクタ（インスタンスを作るときに呼ぶ、クラスと同じ名前の手続）の引数。
 *                       ListElement(5) のように呼ぶと、引数の値を field のメンバ変数に入れます。
 *                       省略時は、引数なし（Counter() のように呼ぶ）
 *     name  … 引数の名前（エラーの文に出すだけ）
 *     type  … 引数の型
 *     field … その引数の値を入れるメンバ変数の名前
 *   methods … メソッド（インスタンスに対して呼ぶ手続・関数。s.add(a) の add）を、擬似言語で書いた文字列。省略できます。
 *             「○add(整数型: n)」のように、ふつうの手続・関数と同じ書き方で、いくつでも並べられます。
 *             中では、自分のメンバ変数を名前だけで読み書きできます（例：「value ← value + n」）。
 *             クラスと同じ名前の手続（○Pack(整数型: n)）を書くと、それがコンストラクタになります。
 *             「引数をメンバ変数に入れるだけ」では足りないときに使います（constructorParams とは同時に書けません）。
 *             プログラムの中の「クラス:」の宣言（parser.ts の parseClass）の、メソッドの部分と同じ文法です。
 *
 * ■ methods の中の行番号について
 *   methods の文字列は、利用者に見えているプログラムとは別の文章です。そこで、
 *   ・methods の中の文は、トレースには記録しません（呼び出した行の「実行した直後の値」には反映されます）
 *   ・methods の中で起きたエラーは、「呼び出した行」のエラーとして返します
 */
export type PseudoClassDef = {
  name: string;
  parent?: string;
  fields: { name: string; type: string; init?: PseudoValue }[];
  constructorParams?: { name: string; type: string; field: string }[];
  methods?: string;
};

/** 実行の設定 */
export type RunOptions = {
  /**
   * 配列の要素番号の始まり。省略時は 1。
   * IPA の「擬似言語の記述形式」には始まりの番号の決まりがなく、問題ごとに「配列の要素番号は1から始まる」と
   * 注記されます（問題プールでは 96 問がこの注記。0 から始まる注記の問題はありません）。
   * 0 から始まる問題にも使えるように、選べるようにしています。
   */
  arrayBase?: 0 | 1;
  /**
   * 実行する文の数の上限。省略時は 100000。
   * 終わらない繰返し（無限ループ）を書いてしまっても、ブラウザが固まらないようにするためです。
   */
  maxSteps?: number;
  /**
   * 最初に呼ぶ手続・関数と引数。
   * 省略時は、手続・関数の外に書かれた文を上から実行します。
   * 指定したときは、「大域:」の宣言だけを先に実行してから、その手続・関数を呼びます。
   */
  entry?: { name: string; args: PseudoValue[] };
  /**
   * 「大域:」で宣言された変数に、最初に入れておく値（変数名 → 値）。省略できます。
   * 問題文では「大域変数 data には {3, 1, 2} が格納されている」のように、プログラムの外で値が決まることが
   * 多いので、その値を渡せるようにしています。宣言の行に書かれた初期値よりも、こちらを優先します。
   */
  globals?: Record<string, PseudoValue>;
  /**
   * トレース（変数の値の記録）を残す行数の上限。省略時は 2000。
   * 繰返しが多いプログラムでは記録が何万行にもなり、メモリを使いすぎるので、上限を超えた分は記録しません
   * （実行そのものは続けます）。記録を打ち切ったときは、結果の traceTruncated が true になります。
   */
  maxTraceSteps?: number;
  /**
   * 手続・関数の呼出しの深さの上限。省略時は 300。
   * 終わらない再帰（自分自身を呼び続ける）を書いてしまったときに、早めに止めて知らせるためです。
   */
  maxCallDepth?: number;
  /**
   * クラスの定義（プログラムの外から渡す分）。省略できます。
   * 問題文の表や文章で説明されているクラスを、ここで渡します（形は上の PseudoClassDef）。
   * プログラムの中に「クラス: 名前」と書いて宣言することもできます（同じ名前を両方で定義するとエラー）。
   */
  classes?: PseudoClassDef[];
  /**
   * トレースの各行（TraceStep）に、くわしい情報（proc・depth・call・outputCount）を足すか。省略時は false。
   * 画面のトレース表で「どの手続の何段目か」を見せるために使います（/playground だけが true にします）。
   * 省略したときは、TraceStep は今までどおり line と vars だけです（呼び出し側の作りを変えなくてよいように）。
   */
  traceDetail?: boolean;
};

/**
 * エラー。
 *   syntax  … 実行する前に見つかる誤り。ほとんどは文法の誤り（例：endif がない）。
 *             設定（classes）の誤りや、式の入れ子が深すぎて読めないときも、何も実行していないので syntax にします
 *   runtime … 実行中の誤り（例：配列の範囲外、0 での割り算、未定義の変数）
 *   limit   … 上限を超えた（文の数・呼出しの深さ・配列の大きさ・文字列の長さ・出力の量・重い処理の量。
 *             無限ループや終わらない再帰、ブラウザを固まらせるほど大きな処理のことが多い）
 * message は利用者にそのまま見せる、やさしい日本語です（先頭に「3行目：」が付きます）。
 * line は 1 から数えた行番号、column は 1 から数えた桁（分かるときだけ）。
 */
export type PseudoError = {
  kind: "syntax" | "runtime" | "limit";
  message: string;
  line: number;
  column?: number;
};

/**
 * トレース表の1行分：その行を実行した直後の、見えている変数の値。
 * vars は「変数名 → 表示用の文字列」（例：{ i: "3", data: "{1, 2, 3}", s: "\"abc\"", p: "未定義" }）。
 * 「見えている変数」とは、いま実行中の手続・関数の中の変数と、大域変数のことです
 * （メソッドの中では、そのインスタンスのメンバ変数も含みます）。
 *
 * インスタンスは「クラス名{メンバ変数: 値, …}」の形になります（例："ListElement{val: 5, next: 未定義}"）。
 * メンバ変数がまたインスタンスを指しているときは、入れ子にして3段目まで書き、それより深いところと、
 * たどると自分に戻ってくるところ（循環）は "ListElement{…}" と省きます（values.ts の formatValue）。
 * 長い配列・文字列も途中を省きます（例："{0, 0, …（全部で1000000個）}"。配列は先頭の 20 個、文字列は 200 文字まで）。
 * vars はプロトタイプを持たないオブジェクト（Object.create(null)）です。constructor などの名前の変数も、
 * ふつうの項目として入ります。読むときは vars[name] で読めます（ない名前は undefined）。
 */
export type TraceStep = {
  line: number;
  vars: Record<string, string>;
  /**
   * その行を実行していた手続・関数の名前。主プログラム（手続・関数の外）は null、
   * メソッド・コンストラクタは "クラス名.メソッド名"（例："Counter.add"）。
   * RunOptions の traceDetail が true のときだけ入ります（false のときは、この項目そのものがありません。下の3つも同じ）。
   */
  proc?: string | null;
  /**
   * 呼出しの深さ。主プログラムは 0、主プログラムから呼んだ手続の中は 1、そこからさらに呼ぶと 2 …。
   * 再帰で、同じ名前の変数（n など）が呼出しごとに別の値になるのを、見分けるために使います。
   * traceDetail が true のときだけ入ります。
   */
  depth?: number;
  /**
   * 呼出しの通し番号。主プログラムは 0、プログラムの中で手続・関数・メソッドを呼ぶたびに 1, 2, 3 … と増えます。
   * 同じ番号の行は、同じ1回の呼出しの中の行です。fib(n − 1) + fib(n − 2) のように、同じ手続を同じ深さで
   * 続けて呼んだときは、proc と depth が同じになるので、この番号で「別の呼出し」だと見分けます
   * （トレース表で、別の呼出しの n どうしを比べて「変わった」と印を付けてしまわないように）。
   * traceDetail が true のときだけ入ります。
   */
  call?: number;
  /**
   * その行を実行した時点までに出力された数（output の長さ）。
   * 「どの行で出力したか」を、トレース表と出力の欄で対応させるために使います。
   * traceDetail が true のときだけ入ります。
   */
  outputCount?: number;
};

/**
 * 実行の結果。ok が true なら成功、false なら失敗（error に理由）。
 * 失敗したときも、そこまでの出力（output）とトレース（trace）は返します。
 * 「どこまで動いて、どこで止まったか」が分かるほうが、誤りを直しやすいためです。
 *
 *   output         … 出力された文字列（「〜を出力する」1回につき1つ。複数の値を「この順に出力する」ときは値ごとに1つ）
 *   trace          … 実行した行ごとの変数の値
 *   returnValue    … entry で呼んだ関数の戻り値（手続のように値を返さないときは、この項目はありません）
 *   steps          … 実行した文の数
 *   traceTruncated … トレースが上限（maxTraceSteps）で打ち切られたら true
 */
export type RunResult =
  | {
      ok: true;
      output: string[];
      trace: TraceStep[];
      returnValue?: PseudoValue;
      steps: number;
      traceTruncated: boolean;
    }
  | {
      ok: false;
      error: PseudoError;
      output: string[];
      trace: TraceStep[];
      steps: number;
      traceTruncated: boolean;
    };

/** 手続・関数の見出し（画面で「どの手続を呼ぶか」を選ぶときに使う） */
export type ProcedureInfo = {
  /** 名前（例："gcd"） */
  name: string;
  /** 引数の名前と型（例：[{ name: "a", type: "整数型" }]） */
  params: { name: string; type: string }[];
  /** 戻り値の型（例："整数型"）。値を返さない手続なら null */
  returnType: string | null;
  /** 宣言（○ の行）の行番号 */
  line: number;
};

/**
 * 文法だけを確かめた結果（実行はしない）。
 *   procedures  … 書かれている手続・関数の一覧
 *   hasTopLevel … 手続・関数の外に、実行する文（「大域:」の宣言以外）があるか
 */
export type ParseResult =
  | { ok: true; procedures: ProcedureInfo[]; hasTopLevel: boolean }
  | { ok: false; error: PseudoError };
