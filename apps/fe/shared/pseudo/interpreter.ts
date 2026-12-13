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
    ・実数の「+ − × ÷」の結果と、for の変数に増分を足した結果は、有効数字 15 桁に丸めてから使います（roundReal）。
      コンピュータの小数には小さな誤差があり、0.1 + 0.2 が 0.30000000000000004 になります。
      そのままだと「for (x を 0 から 0.3 まで 0.1 ずつ増やす)」が 3 回で終わったり、「0.1 + 0.2 = 0.3」が
      false になったりして、表示（10 桁に丸めて 0.3）と食い違い、初学者には理由が分からないためです。
      15 桁は、double（JavaScript の数）が正確に表せる桁数（約 15〜17 桁）の範囲で、誤差だけを消せる桁数です。
    ・1つの配列には、配列の型の決まりがあります。「b ← a」で同じ配列を2つの変数が指すときは、
      その配列に入れる値は、両方の変数の型に合う必要があります（arrayTypes を参照）。

  ■ クラス（オブジェクト指向）の扱いの決まり
    ・クラスの定義は、プログラムの中の「クラス: 名前」の宣言（parser.ts）か、設定の classes（classes.ts）で
      与えます。どちらも同じ形（ast.ts の ClassDecl）になって、ここに届きます。
    ・「ListElement(5)」のように、クラスの名前を関数のように呼ぶと、インスタンスを新しく作ります
      （問題プールの書き方。alg-0023「ListElement(x) は，val が x で next が未定義の要素を生成する」）。
    ・インスタンスは「参照」で扱います。「b ← a」と代入しても複製はされず、a と b は同じインスタンスを指します。
      配列の要素やメンバ変数に入れたとき、手続に渡したときも同じです（alg-0044、alg-0141、alg-0145 がこの性質を問う）。
      「=」「≠」「と等しい」は、同じインスタンスを指しているかどうかを比べます（alg-0113「p が head と等しくない」）。
    ・メンバ変数は「p.next」、メソッドは「s.add(a)」のように「.」で使います。
      未定義の変数に「.」を付けると（p が未定義のときの p.next）、行番号つきのエラーにします。
      リストの終わりを越えてたどる誤りは、リストの問題でいちばん多い誤りだからです。
    ・メソッドとコンストラクタの中では、自分のメンバ変数を名前だけで読み書きできます。
      名前を探す順は「その中で宣言した変数・引数 → 自分のメンバ変数 → 大域変数」です。

  ■ クラスの継承の決まり（2026-12-13 に追加。書き方は parser.ts の先頭の「クラスの継承」）
    継承＝すでにあるクラス（親クラス）を引き継いで、新しいクラス（子クラス）を作ること。「クラス: Dog（Animal を継承）」。
    ・メンバ変数の引き継ぎ：子クラスのインスタンスは、親クラスのメンバ変数（先）と、子クラスで足したメンバ変数（後）を
      両方もちます。親と同じ名前のメンバ変数を、子クラスでもう一度宣言することはできません（どちらを指すか分からなくなるため）。
    ・メソッドの引き継ぎと上書き：メソッドは「インスタンスを作ったクラス → その親 → そのまた親 …」の順に探し、
      最初に見つかったものを実行します。子クラスに同じ名前のメソッドがあれば、そちらが動きます（上書き。オーバーライド）。
    ・多態（ポリモーフィズム）：どのメソッドが動くかは、変数の型ではなく、入っているインスタンスのクラスで決まります。
      「Animal: a ← Dog("ポチ")」の a.voice() は、Dog の voice です。メソッドの中から名前だけで呼ぶとき
      （親の show() の中の voice()）も同じで、自分（インスタンス）のクラスから探します。
    ・型：親クラスの型の変数・引数・配列の要素には、子クラスのインスタンスを入れられます（Dog は Animal の一種）。
      反対（Dog の変数に Animal のインスタンス）は入れられません。
    ・コンストラクタ：子クラスにコンストラクタがあれば、それを実行します。親のコンストラクタは自動では呼ばないので、
      必要なら、中で「super(引数)」と書いて呼びます。子クラスにコンストラクタがなければ、いちばん近い親の
      コンストラクタを、そのまま使います（Python と同じ決まり。Dog("ポチ") で Animal のコンストラクタが動く）。
    ・「super.名前(引数)」は、親クラス（から上）のメソッドを呼びます。上書きしたメソッドの中から、もとの処理を使うためです。
    ・親クラスは、プログラムの中のクラスでも、設定（classes）で渡したクラスでもかまいません。
      親が見つからない・たどると自分に戻る（輪になる）ときは、実行する前にエラーにします（checkInheritance）。

  ■ 止まらないプログラムへの備え
    文を1つ実行するたび・繰返しの条件を1回確かめるたびに数を数え、上限（maxSteps）を超えたら止めます。
    ブラウザの JavaScript は、計算が終わるまで画面が動かなくなるので、無限ループを必ず止める必要があります。

  ■ 1文が重いプログラムへの備え（セキュリティ：ブラウザを固まらせない）
    文の数を数えるだけでは足りません。「{1000000個の a}」（a が大きな配列）のように、1文で何億回もの
    コピーをする書き方や、文字列を「s ← s + s」で倍々にする書き方があるからです。
    利用者が書いたプログラムで、ブラウザのタブが固まったり落ちたりしないように、次の上限を設けています。
      ・作る配列の大きさ（入れ子の中まで合計した値の数）… MAX_ARRAY_SIZE
      ・文字列の長さ … MAX_STRING_LENGTH
      ・出力の合計の長さ … MAX_OUTPUT_LENGTH
      ・重い操作の「手間」の合計 … MAX_WORK（spend を参照）
    どれも、超えたら kind: "limit" の、行番号つきのエラーで止めます。
*/

import type { BinaryOp, ClassDecl, Expr, Procedure, Program, Stmt, TypeRef } from "./ast";
import { readClassDefs } from "./classes";
import { fail, PseudoFailure } from "./errors";
import type { PseudoInstance, PseudoValue, RunOptions, TraceStep } from "./types";
import {
  checkType,
  cloneValue,
  countLeaves,
  describeValue,
  elementType,
  formatNumber,
  formatOutput,
  formatValue,
  isInstance,
} from "./values";

/** 変数1つ：いまの値と、宣言された型 */
type Variable = { value: PseudoValue; type: TypeRef };

/**
 * 変数の一覧（変数名 → 変数）。
 * Map は「名前 → 値」の対応表で、入れた順番を覚えています（トレース表の列の順に使えます）。
 */
type Variables = Map<string, Variable>;

/**
 * 変数の入れ物。手続・関数・メソッドを1回呼ぶごとに1つ作ります。
 * 再帰で同じ関数を何回も呼んでも、呼出しごとに別の入れ物になるので、変数が混ざりません。
 *   vars … その中で宣言した変数と引数
 *   self … メソッド・コンストラクタの中なら、呼び出されたインスタンス（s.add(a) の s）。
 *          ふつうの手続・関数の中や、手続・関数の外では null。
 *          メソッドの中で、自分のメンバ変数を名前だけで読み書きするために覚えておきます
 *   proc … この入れ物が「どの手続・関数の呼出し」のものか（トレース表の「どこ」の列に使う）。
 *          ふつうの手続・関数なら名前（例："gcd"）、メソッド・コンストラクタなら "クラス名.メソッド名"
 *          （コンストラクタはクラスと同じ名前の手続なので "Pack.Pack"）、手続・関数の外（主プログラム）なら null。
 *          再帰では同じ名前の入れ物がいくつもできますが、呼出しの深さ（callDepth）と組にすれば見分けられます
 *   call … この入れ物が「何回目の呼出し」のものか（呼出しの通し番号。主プログラムは 0、最初の呼出しが 1 …）。
 *          同じ手続を同じ深さで続けて呼んだとき（fib(n − 1) + fib(n − 2) の2つの fib など）は、
 *          proc と深さが同じなので、この番号でしか見分けられません（トレース表の「値が変わった」印に使う）
 *   owner … メソッド・コンストラクタの中なら、そのメソッドが「書かれているクラス」の宣言（それ以外は null）。
 *          継承では、self のクラス（Dog）と、実行中のメソッドが書かれたクラス（Animal）が違うことがあります。
 *          「super」がどのクラスの親を指すかは、self ではなく owner で決まるので、分けて覚えておきます
 *   inCtor … コンストラクタの中なら true（「super(引数)」が使えるのは、コンストラクタの中だけなので、その確認用）
 */
type Frame = {
  vars: Variables;
  self: PseudoInstance | null;
  proc: string | null;
  call: number;
  owner: ClassDecl | null;
  inCtor: boolean;
};

/** メンバ変数の宣言1つ（ClassDecl の fields の要素） */
type FieldDecl = ClassDecl["fields"][number];

/**
 * クラス1つについて、継承をたどった結果をまとめたもの（実行の準備のときに1回だけ作る。checkInheritance）。
 *   chain  … 自分 → 親 → そのまた親 … の順に並べたクラスの宣言（継承しないクラスは、自分だけ）。
 *            メソッドを探す順であり、「このクラスは Animal の一種か」を調べる表でもあります
 *   fields … インスタンスがもつメンバ変数のすべて。いちばん上の親のものから順（トレース表・出力に並ぶ順）。
 *            owner は、そのメンバ変数が書かれているクラス（初期値のエラーの行番号を決めるのに使う）
 */
type ClassInfo = {
  chain: ClassDecl[];
  fields: { field: FieldDecl; owner: ClassDecl }[];
};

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

/**
 * 配列を作るときの要素数の上限（{n個の 0} で大きすぎる数を書いて、メモリを使い切らないようにする）。
 * {n個の 値} の値が配列のときは、できあがる配列の「入れ子の中まで合計した値の数」（n × 値の中の値の数）にも使います。
 * 100 万は、1000 行 × 1000 列の二次元配列が作れる大きさです。試験の問題の配列はずっと小さいので、
 * ふつうのプログラムが引っかかることはなく、1つの配列で使うメモリは数MB に収まります。
 */
const MAX_ARRAY_SIZE = 1000000;

/**
 * 文字列の長さ（文字数）の上限。「+」で文字列をつなげた結果が、これを超えたら止めます。
 * 「s ← s + s」を 30 回くり返すだけで約 5 億文字になり、トレース表や出力に出すときにメモリが足りなくなるためです。
 * 10 万文字は、試験の問題で扱う文字列（長くても数十文字）よりずっと長く、画面にも出せる長さです。
 */
const MAX_STRING_LENGTH = 100000;

/**
 * 出力（「〜を出力する」）の合計の文字数の上限。
 * 長い文字列を何万回も出力すると、画面に並べるだけでブラウザが固まるためです。
 * 100 万文字は、画面で読める量よりずっと多く、ふつうのプログラムが引っかかることはありません。
 */
const MAX_OUTPUT_LENGTH = 1000000;

/**
 * 重い操作の「手間」の合計の上限（spend を参照）。
 * 手間は、配列全体を作る・コピーする・型を確かめるときの要素の数、先頭の要素を削除するときに詰める要素の数、
 * 文字列を1文字ずつに分けたり比べたりするときの文字数を足したものです。
 * 2000 万は、100 万個の配列を丸ごと扱う操作を 20 回できる量です。JavaScript では 1 秒もかからずに終わり、
 * 作られる値もメモリ（およそ 160MB）に収まります。試験の問題のプログラムは、この 1000 分の 1 にも届きません。
 * 文の数の上限（maxSteps）とは別に数えるのは、1文で何百万もの手間がかかる書き方を止めるためです。
 */
const MAX_WORK = 20000000;

/**
 * 実数の計算結果を、有効数字 15 桁に丸める（ファイルの先頭の「値の扱いの決まり」を参照）。
 * 整数と、無限大などの特別な値は、そのまま返します（整数を丸めると、大きな整数の下の桁が変わってしまうため）。
 */
function roundReal(value: number): number {
  if (Number.isInteger(value) || !Number.isFinite(value)) return value;
  return Number(value.toPrecision(15));
}

/**
 * 名前 → 値 を入れる、空のオブジェクトを作る（インスタンスのメンバ変数と、トレースの1行分に使う）。
 *
 * ■ なぜ {} ではなく Object.create(null) なのか（セキュリティ：プロトタイプ汚染の防止）
 *   JavaScript のふつうのオブジェクト {} は、__proto__・constructor・toString などの名前を、はじめから
 *   持っています（「プロトタイプ」という、もとになるオブジェクトから引き継いだもの）。
 *   そのため、利用者が付けた名前をキーにすると、次のようなことが起きます。
 *     ・fields["__proto__"] = 値 と書くと、メンバ変数ではなく、オブジェクトのしくみ（プロトタイプ）が書き換わる
 *     ・"constructor" in vars が、何も入れていないのに true になる
 *   Object.create(null) は、プロトタイプを持たない、まっさらなオブジェクトを作ります。
 *   これなら、どんな名前も、ただの項目として入ります。
 */
function emptyFields<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}

/**
 * オブジェクトに、その名前の項目を自分で入れたか（引き継いだ名前は数えない）。
 * Object.hasOwn と同じ意味です（このプロジェクトの TypeScript の設定 ES2017 では、まだ使えないため）。
 */
function hasOwn(object: object, name: string): boolean {
  return Object.prototype.hasOwnProperty.call(object, name);
}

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
  /** トレースの各行に、手続の名前・呼出しの深さ・出力の数を足すか（RunOptions の traceDetail） */
  private readonly traceDetail: boolean;

  /** 大域変数の一覧 */
  private readonly globals: Variables = new Map();
  /** 手続・関数の外に書かれた文のための入れ物（「大域:」を付けずに外で宣言した変数が入る） */
  private readonly topFrame: Frame = { vars: new Map(), self: null, proc: null, call: 0, owner: null, inCtor: false };
  /** 手続・関数の名前 → 宣言 */
  private readonly procedures = new Map<string, Procedure>();
  /** クラスの名前 → 宣言（プログラムの中で宣言されたものと、設定で外から渡されたものの両方） */
  private readonly classes = new Map<string, ClassDecl>();
  /** クラスの名前 → 継承をたどった結果（親の並びと、引き継いだ分も含めたメンバ変数。checkInheritance で作る） */
  private readonly classInfo = new Map<string, ClassInfo>();
  /** いまの呼出しの深さ（手続・関数の中から、さらに呼んだ回数） */
  private callDepth = 0;
  /** これまでに作った呼出しの入れ物の数（Frame の call に付ける通し番号のもと。主プログラムの 0 の次から数える） */
  private callCount = 0;
  /**
   * いま実行しているのが、設定で外から渡されたクラスのメソッド・コンストラクタの中か。
   * その中の行番号は、利用者に見えているプログラムの行ではないので、トレースに記録しません（invoke を参照）
   */
  private inExternal = false;
  /** 行番号を付け替えなくてよいエラーの目印（invoke を参照）。WeakSet は「このオブジェクトは印つき」と覚えておく入れ物 */
  private readonly keepLine = new WeakSet<PseudoFailure>();
  /**
   * 画面側から受け取ったインスタンス → 実行用に作り直したインスタンス（importValue を参照）。
   * 同じインスタンスを2か所で受け取ったときに、実行中も同じ1つのインスタンスになるようにするための対応表
   */
  private readonly imported = new Map<object, PseudoInstance>();
  /** 重い操作の手間の合計（spend を参照） */
  private work = 0;
  /** 出力した文字数の合計（MAX_OUTPUT_LENGTH と比べる） */
  private outputLength = 0;
  /**
   * 行ごとに出力するプログラム（「改行を出力する」があるもの。Program の lineOutput）で、まだ改行していない行の中身。
   * ふつうのプログラムでは null のまま（今までどおり「〜を出力する」1回ごとに output に1行足す）。2026-12-13 に追加（alg-0252）
   */
  private pendingLine: string | null = null;
  /**
   * 最後に1文字ずつに分けた文字列と、その結果（「〜 文字目の文字」「〜の文字数」で使う）。
   * for で s の 1 文字目、2 文字目…と順に読むとき、毎回 s 全体を分け直すと、文字数 × 回数の手間になるので、
   * 同じ文字列なら前の結果を使い回します
   */
  private charsCache: { text: string; chars: string[] } | null = null;
  /**
   * 配列 → その配列が入っている変数の型（いくつでも）。
   * WeakMap は、オブジェクトをキーにした対応表で、配列が使われなくなれば、対応も自動で消えます。
   *
   * ■ 何のためにあるか
   *   配列は参照で扱うので、「整数型の配列: a ← {}」「文字列型の配列: b ← a」とすると、a と b は同じ配列を指します。
   *   b の型だけを見て "x" を追加させると、整数型の配列 a に文字列が入ってしまいます。
   *   そこで、配列ごとに「どの型の変数に入ったか」を覚えておき、要素を書き換える・追加するときに、
   *   覚えている全部の型に合うかを確かめます（checkTagged）。
   *
   * ■ 速さのため
   *   覚えている型と同じ型の変数に入れるとき（「b ← a」をくり返すときなど）は、要素を1つずつ確かめ直しません。
   *   この配列への書き換えは、すべて型を確かめてから行っているので、中身はいつもその型に合っているからです。
   */
  private readonly arrayTypes = new WeakMap<PseudoValue[], TypeRef[]>();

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
    this.traceDetail = options.traceDetail ?? false;
    if (program.lineOutput) this.pendingLine = "";
    for (const procedure of program.procedures) this.procedures.set(procedure.name, procedure);

    // クラス：プログラムの中の宣言と、設定で渡された定義を、1つの表にまとめる
    for (const declared of [...program.classes, ...readClassDefs(options.classes)]) {
      if (this.classes.has(declared.name)) {
        fail(
          "runtime",
          declared.line,
          `クラス ${declared.name} が2回定義されています（このクラスは、はじめから用意されているので、プログラムの中で宣言しなくても使えます）`,
        );
      }
      if (this.procedures.has(declared.name)) {
        // 「ListElement(5)」が、インスタンスを作るのか、手続を呼ぶのか、分からなくなるため
        fail("runtime", declared.line, `${declared.name} という名前が、クラスと手続・関数の両方に使われています`);
      }
      this.classes.set(declared.name, declared);
    }
    this.checkInheritance();
  }

  /**
   * クラスの継承を確かめて、クラスごとの「親の並び」と「メンバ変数のすべて」を作る（classInfo）。
   * 実行の準備のとき（まだ1文も実行していないとき）に1回だけ呼びます。ここで先にまとめておくと、
   * 実行中は表を引くだけで済み、メンバ変数を読むたびに親をたどり直さなくてよくなります。
   *
   * 確かめること（どれも、実行する前に分かる誤り）：
   *   ・親クラスが定義されているか
   *   ・親をたどると自分に戻ってこないか（A が B を継承し、B が A を継承する、など。たどり続けると終わらなくなる）
   *   ・親から引き継いだメンバ変数・メソッドと、名前がぶつかっていないか
   *   ・設定の constructorParams の入れ先（field）が、引き継いだ分も含めたメンバ変数にあるか
   */
  private checkInheritance(): void {
    for (const declared of this.classes.values()) {
      // 1. 親の並び：自分から、親がなくなるまでたどる
      const chain: ClassDecl[] = [declared];
      for (let current = declared; current.parent !== undefined; ) {
        const parent = this.classes.get(current.parent);
        if (!parent) {
          return fail(
            "runtime",
            current.line,
            `クラス ${current.name} の親クラス ${current.parent} が見つかりません。「クラス: ${current.parent}」の宣言があるか、名前の打ちまちがいがないか、確かめてください`,
          );
        }
        if (chain.includes(parent)) {
          return fail(
            "runtime",
            declared.line,
            `クラス ${declared.name} の継承をたどると、クラス ${parent.name} に戻ってきます（継承が輪になっています）。親クラスの指定を確かめてください`,
          );
        }
        chain.push(parent);
        current = parent;
      }

      // 2. メンバ変数のすべて：いちばん上の親から順に並べる（親の分が先、自分で足した分が後）
      const fields: ClassInfo["fields"] = [];
      for (const owner of [...chain].reverse()) {
        for (const field of owner.fields) {
          const same = fields.find((f) => f.field.name === field.name);
          if (same) {
            const at = owner.external ? declared.line : field.line;
            fail(
              "runtime",
              at,
              `クラス ${owner.name} のメンバ変数 ${field.name} は、親クラス ${same.owner.name} から引き継いでいます。同じ名前をもう一度宣言することはできません（宣言しなくても、そのまま使えます）`,
            );
          }
          fields.push({ field, owner });
        }
      }

      // 3. メンバ変数とメソッドの名前のぶつかり（p.x がどちらを指すか分からなくなる）。
      //    同じクラスの中のぶつかりは、読むとき（parser.ts・classes.ts）に確かめてあるので、ここで見つかるのは親との間のもの
      for (const owner of chain) {
        for (const method of owner.methods) {
          const clash = fields.find((f) => f.field.name === method.name);
          if (clash) {
            const at = declared.external ? declared.line : owner.external ? declared.line : method.line;
            fail(
              "runtime",
              at,
              `${method.name} という名前が、クラス ${clash.owner.name} のメンバ変数と、クラス ${owner.name} のメソッドの両方に使われています（継承したクラスの間でも、同じ名前は使えません）`,
            );
          }
        }
      }

      // 4. 設定の constructorParams の入れ先（親のあるクラスの分は、classes.ts では確かめられないので、ここで）
      for (const param of declared.autoCtor ?? []) {
        if (!fields.some((f) => f.field.name === param.field)) {
          fail(
            "runtime",
            declared.line,
            `設定で渡したクラスの定義（classes）に誤りがあります。クラス ${declared.name} のコンストラクタの引数 ${param.name} を入れる先（field）の ${JSON.stringify(param.field)} は、このクラスにも親クラスにも、メンバ変数としてありません`,
          );
        }
      }

      this.classInfo.set(declared.name, { chain, fields });
    }
  }

  /**
   * クラスの、継承をたどった結果を返す（classInfo の表を引く）。
   * 表は実行の準備のときに全部のクラスについて作ってあるので、必ず見つかります。
   */
  private infoOf(declared: ClassDecl): ClassInfo {
    const info = this.classInfo.get(declared.name);
    if (!info) return fail("runtime", this.currentLine, `クラス ${declared.name} の定義がありません`);
    return info;
  }

  /**
   * className のクラスが、base のクラスを継承しているか（子・孫…なら true。同じクラスのときも true）。
   * 型の確かめ（values.ts の checkType）に渡して、親クラスの型に子クラスのインスタンスを入れられるようにします。
   * アロー関数（= (…) => …）で書いているのは、関数だけを取り出して渡しても、this がこの Interpreter を指すようにするためです。
   */
  private readonly inherits = (className: string, base: string): boolean => {
    const info = this.classInfo.get(className);
    return info !== undefined && info.chain.some((c) => c.name === base);
  };

  /**
   * メソッドを、クラスの親の並びから探す（start → 親 → そのまた親 … の順。最初に見つかったもの）。
   * 子クラスに同じ名前のメソッドがあれば、そちらが先に見つかります（これが「上書き」のしくみです）。
   *
   * @param start 探し始めるクラス（ふつうはインスタンスのクラス。super のときは、親クラス）
   * @param name メソッドの名前
   * @returns method は見つかったメソッド、owner はそれが書かれているクラス。見つからなければ undefined
   */
  private findMethod(start: ClassDecl, name: string): { method: Procedure; owner: ClassDecl } | undefined {
    for (const owner of this.infoOf(start).chain) {
      const method = owner.methods.find((m) => m.name === name);
      if (method) return { method, owner };
    }
    return undefined;
  }

  /** クラスで使えるメソッドの名前を、引き継いだ分も含めて並べる（エラーの文に出す。同じ名前は1回だけ） */
  private methodNamesOf(start: ClassDecl): string[] {
    const names: string[] = [];
    for (const owner of this.infoOf(start).chain) {
      for (const method of owner.methods) {
        if (!names.includes(method.name)) names.push(method.name);
      }
    }
    return names;
  }

  /**
   * 行ごとに出力するプログラムで、改行しないまま終わった（または止まった）行を output に足す。
   * 実行が終わったあと、結果を返す前に1回だけ呼びます（index.ts の runPseudo）。
   * 中身のない行は足しません（最後が「改行を出力する」で終わったときに、空の行が1つ増えないように）。2026-12-13 に追加
   */
  flushOutput(): void {
    if (this.pendingLine !== null && this.pendingLine !== "") this.output.push(this.pendingLine);
    if (this.pendingLine !== null) this.pendingLine = "";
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
    // 画面側から受け取った配列・インスタンスを、実行中の書き換えで変えてしまわないように、複製してから渡す
    const args = this.entry.args.map((arg) => this.importValue(arg));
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

  /**
   * 画面側から受け取った値（entry の引数、globals の値）を、実行用に複製する。
   * 複製するのは、実行中の書き換えで、画面側の元の配列・インスタンスを変えてしまわないためです。
   *
   * インスタンスは、形を確かめながら作り直します。画面側の値は JSON で手書きされることがあり、
   * クラスの名前やメンバ変数の名前がまちがっていても、TypeScript の型の確認では見つからないためです。
   * 書かれていないメンバ変数は「未定義」にします。
   *
   * @param value 画面側から受け取った値
   */
  private importValue(value: PseudoValue): PseudoValue {
    if (Array.isArray(value)) return value.map((element) => this.importValue(element));
    if (!isInstance(value)) return value;

    // 前に作り直したことのあるインスタンスなら、それを返す（同じインスタンスは、実行中も同じ1つにする。循環していても止まる）
    const done = this.imported.get(value);
    if (done) return done;

    const declared = typeof value.className === "string" ? this.classes.get(value.className) : undefined;
    if (value.kind !== "instance" || !declared || typeof value.fields !== "object" || value.fields === null) {
      return fail(
        "runtime",
        1,
        `設定で渡した値に、クラスのインスタンスとして読めないものがあります。インスタンスは { kind: "instance", className: "クラスの名前", fields: { メンバ変数: 値 } } の形で、classes かプログラムで定義したクラスの名前を書きます`,
      );
    }
    const instance: PseudoInstance = { kind: "instance", className: declared.name, fields: emptyFields() };
    this.imported.set(value, instance); // 中身を作る前に登録しておく（メンバ変数が自分を指していても、ここで止まるように）
    // メンバ変数は、親クラスから引き継いだ分も含める（infoOf を参照）
    const allFields = this.infoOf(declared).fields.map((f) => f.field);
    for (const name of Object.keys(value.fields)) {
      if (!allFields.some((f) => f.name === name)) {
        fail("runtime", 1, `設定で渡したインスタンスの ${name} は、クラス ${declared.name} のメンバ変数にありません`);
      }
    }
    for (const field of allFields) {
      const given = Object.prototype.hasOwnProperty.call(value.fields, field.name) ? value.fields[field.name] : null;
      const fieldValue = this.importValue(given);
      const problem = this.admit(field.type, fieldValue, 1);
      if (problem) {
        fail("runtime", 1, `設定で渡したインスタンスの、クラス ${declared.name} のメンバ変数 ${field.name}（${field.type.text}）に、${problem}`);
      }
      instance.fields[field.name] = fieldValue;
    }
    return instance;
  }

  // ---------------------------------------------------------------
  // 数える・記録する
  // ---------------------------------------------------------------

  /** 実行した文を1つ数える。上限を超えたら、無限ループとみなして止める */
  private tick(line: number): void {
    // 外から渡されたクラスのメソッドの中の行番号は、利用者のプログラムの行ではないので、「いまの行」にしない
    if (!this.inExternal) this.currentLine = line;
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
   * 重い操作の手間を数える。合計が上限（MAX_WORK）を超えたら止める。
   * 配列全体のコピー・型の確かめ・先頭の要素の削除などは、1文でも要素の数だけ時間がかかります。
   * 文の数（tick）だけを数えていると、100 万個の配列を何万回もコピーするプログラムが止まらず、
   * ブラウザが何分も固まってしまうので、要素の数を「手間」として別に数えます。
   *
   * @param amount 手間（扱う要素の数・文字の数）
   * @param line いまの行（エラーの場所）
   */
  private spend(amount: number, line: number): void {
    this.work += amount;
    if (this.work > MAX_WORK) {
      fail(
        "limit",
        line,
        `大きな配列や長い文字列を扱う処理が多すぎるので、止めました（配列の作成・コピー・型の確かめ、先頭の要素の削除・先頭への追加、文字列の処理の合計が上限の ${MAX_WORK} を超えました）。繰返しの中で、大きな配列を何度も作ったり渡したりしていないか、確かめてください`,
      );
    }
  }

  /**
   * トレースを1行分、記録する：この行を実行した直後の、見えている変数の値。
   * 「見えている変数」は、いまの手続・関数の中の変数と、大域変数です（同じ名前なら、中の変数が優先）。
   * メソッドの中では、その間に、自分のメンバ変数が入ります（名前を探す順と同じ）。
   */
  private record(line: number, frame: Frame): void {
    // 外から渡されたクラスのメソッドの中は、記録しない（行番号が、利用者に見えているプログラムの行ではないため）
    if (this.inExternal) return;
    if (this.trace.length >= this.maxTraceSteps) {
      this.traceTruncated = true;
      return;
    }
    // 利用者が付けた変数の名前をキーにするので、プロトタイプを持たないオブジェクトにする（emptyFields を参照）。
    // 「name in vars」は引き継いだ名前（constructor など）にも true を返すので、自分で入れたかを hasOwn で調べる
    const vars = emptyFields<string>();
    for (const [name, variable] of frame.vars) vars[name] = formatValue(variable.value);
    if (frame.self) {
      for (const name of Object.keys(frame.self.fields)) {
        if (!hasOwn(vars, name)) vars[name] = formatValue(frame.self.fields[name]);
      }
    }
    for (const [name, variable] of this.globals) {
      if (!hasOwn(vars, name)) vars[name] = formatValue(variable.value);
    }
    // traceDetail のときだけ、「どの手続の何段目か」「何回目の呼出しか」と「ここまでの出力の数」を足す。
    // 選ばないときは、項目そのものを置かない（undefined も入れない）。トレースを丸ごと比べている既存のテストや、
    // traceDetail を知らない呼び出し側（記事・SNS の確認）から見て、今までとまったく同じ形のままにするためです
    if (this.traceDetail) {
      this.trace.push({
        line,
        vars,
        proc: frame.proc,
        depth: this.callDepth,
        call: frame.call,
        outputCount: this.output.length,
      });
    } else {
      this.trace.push({ line, vars });
    }
  }

  // ---------------------------------------------------------------
  // 変数
  // ---------------------------------------------------------------

  /**
   * 変数を探す（見つからなければ undefined）。
   * 探す順は、いまの手続・関数の中 → （メソッドの中なら）自分のメンバ変数 → 大域変数。
   * 内側にあるものほど先に見つかるようにしています（同じ名前なら、近いほうが優先）。
   */
  private findVariable(name: string, frame: Frame): Variable | undefined {
    const local = frame.vars.get(name);
    if (local) return local;
    if (frame.self) {
      const member = this.fieldVariable(frame.self, name);
      if (member) return member;
    }
    return this.globals.get(name);
  }

  /** 変数を探す。どこにもなければエラー */
  private lookup(name: string, frame: Frame, line: number): Variable {
    const found = this.findVariable(name, frame);
    if (found) return found;
    if (this.topFrame.vars.has(name)) {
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
    const problem = this.admit(variable.type, value, line);
    if (problem) fail("runtime", line, `${variable.type.text}の変数 ${name} に、${problem}`);
    variable.value = value;
  }

  /**
   * 値が型に合うかを確かめる（values.ts の checkType と同じ確かめ方に、配列の型の記録 arrayTypes を加えたもの）。
   * 変数・引数・メンバ変数・戻り値・配列の要素に値を入れるときは、すべてこの関数で確かめます。
   *
   * 配列のときは、次のようにします。
   *   ・その配列が、前に同じ型の変数に入ったことがあれば、確かめ直さない（すぐに「合う」と返す）
   *   ・そうでなければ、要素を1つずつ確かめ（その数を手間として数える）、合っていれば、この型を記録する
   *     二次元配列なら、各行（中の配列）にも「〜の配列」の型を記録します。
   *     行を取り出して別の変数に入れても、型の決まりがついていくようにするためです
   *
   * @param type 入れる先の型
   * @param value 入れようとしている値
   * @param line いまの行（手間が上限を超えたときのエラーの場所）
   * @returns 合っていれば null、合っていなければ理由
   */
  private admit(type: TypeRef, value: PseudoValue, line: number): string | null {
    // 配列でなければ、すぐに確かめられる（inherits を渡して、親クラスの型に子クラスのインスタンスを入れられるようにする）
    if (type.shape === "scalar" || !Array.isArray(value)) return checkType(type, value, this.inherits);
    const known = this.arrayTypes.get(value);
    // 「整数型の二次元配列」と「整数型配列の配列」は、書き方が違うだけで同じ型なので、text ではなく形と名前で比べる
    if (known && known.some((t) => t.shape === type.shape && t.base === type.base)) return null;
    this.spend(value.length, line);
    const inner = elementType(type, 1);
    if (inner) {
      for (const element of value) {
        const problem = this.admit(inner, element, line);
        if (problem) return problem;
      }
    }
    if (known) known.push(type);
    else this.arrayTypes.set(value, [type]);
    return null;
  }

  /**
   * 配列に要素を入れる前に、その配列が入っている変数の型（arrayTypes に記録したもの）すべてに合うかを確かめる。
   * 「b ← a」で同じ配列を指している、別の型の変数 a の決まりを、b からの書き換えで破らないようにするためです。
   *
   * @param array 要素を入れる配列
   * @param value 入れようとしている値
   * @param name エラーの文に出す名前（例：b）
   * @param line いまの行
   */
  private checkTagged(array: PseudoValue[], value: PseudoValue, name: string, line: number): void {
    const known = this.arrayTypes.get(array);
    if (!known) return;
    for (const type of [...known]) {
      const inner = elementType(type, 1);
      const problem = inner ? this.admit(inner, value, line) : null;
      if (problem) {
        fail(
          "runtime",
          line,
          `${name} は、${type.text}の変数とも同じ配列を指しているので（配列は「←」で代入しても複製されません）、その要素に、${problem}`,
        );
      }
    }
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
        const target = stmt.global ? this.globals : frame.vars;
        for (const item of stmt.items) {
          if (target.has(item.name)) {
            fail("runtime", stmt.line, `変数 ${item.name} は、もう宣言されています（同じ名前を2回宣言できません）`);
          }
          // 初期値がなければ「未定義」。大域変数で、設定に値があれば、それを優先する
          let value: PseudoValue = null;
          if (stmt.global && this.hasPreset(item.name)) value = this.importValue(this.presetGlobals[item.name]);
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
        // 手続・メソッドの呼出し：戻り値があっても使わない
        if (stmt.expr.kind === "call") {
          const args = stmt.expr.args.map((arg) => this.evaluate(arg, frame));
          this.callProcedure(stmt.expr.name, args, stmt.line, frame.self);
        } else if (stmt.expr.kind === "methodCall") {
          this.callMethod(stmt.expr, frame);
        } else if (stmt.expr.kind === "superCall") {
          this.callSuper(stmt.expr, frame);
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
        // 「tmp の全ての要素」（spread）は、配列の要素を1つずつ別々の値として並べる。それ以外は、式の値が1つ
        const values: PseudoValue[] = [];
        for (const item of stmt.items) {
          if (item.kind === "spread") values.push(...this.evaluateArray(item.target, frame, "「の全ての要素」で出力する"));
          else values.push(this.evaluate(item, frame));
        }
        const texts = values.map(formatOutput);
        // 出力の合計の長さを確かめる（MAX_OUTPUT_LENGTH を参照。画面に並べきれない量の出力で、ブラウザが固まらないように）
        for (const text of texts) this.outputLength += text.length;
        if (this.outputLength > MAX_OUTPUT_LENGTH) {
          fail("limit", stmt.line, `出力した文字の合計が上限（${MAX_OUTPUT_LENGTH} 文字）を超えたので、止めました`);
        }
        if (this.pendingLine !== null) {
          // 行ごとに出力するプログラムでは、改行するまで同じ行につなげる（"comma" だけは値のあいだにコンマを入れる）
          this.pendingLine += texts.join(stmt.mode === "comma" ? "," : "");
        } else if (stmt.mode === "each") this.output.push(...texts);
        else this.output.push(texts.join(stmt.mode === "comma" ? "," : ""));
        this.record(stmt.line, frame);
        return null;
      }

      case "outputSpecial": {
        // 「空白を出力する」「改行を出力する」（2026-12-13 に追加。alg-0252）
        this.outputLength += 1;
        if (this.outputLength > MAX_OUTPUT_LENGTH) {
          fail("limit", stmt.line, `出力した文字の合計が上限（${MAX_OUTPUT_LENGTH} 文字）を超えたので、止めました`);
        }
        if (stmt.what === "newline") {
          // 改行：ここまでの行を output に足して、新しい行を始める（「改行を出力する」があるので、pendingLine は null ではない）
          this.output.push(this.pendingLine ?? "");
          this.pendingLine = "";
        } else if (this.pendingLine !== null) this.pendingLine += " ";
        // 「改行を出力する」がないプログラムの空白は、ほかの「〜を出力する」と同じく1回で1行
        else this.output.push(" ");
        this.record(stmt.line, frame);
        return null;
      }

      case "append": {
        const array = this.evaluateArray(stmt.target, frame, "末尾に追加する先");
        const value = this.evaluate(stmt.value, frame);
        this.checkElement(stmt.target, 1, value, frame, stmt.line);
        this.checkTagged(array, value, this.nameOf(stmt.target), stmt.line);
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
        else {
          // 先頭を取り除く。後ろの要素は1つずつ前に詰まるので、要素の数だけ手間がかかる（spend を参照）
          this.spend(array.length, stmt.line);
          array.shift();
        }
        this.record(stmt.line, frame);
        return null;
      }

      case "prepend": {
        // 「dqの先頭に x を追加する」（配信専用の問題 sns-0114 の、両端キューの形）。
        // 確かめることは末尾に追加（append）と同じ。違うのは、もとの要素を1つずつ後ろにずらす点
        const array = this.evaluateArray(stmt.target, frame, "先頭に追加する先");
        const value = this.evaluate(stmt.value, frame);
        this.checkElement(stmt.target, 1, value, frame, stmt.line);
        this.checkTagged(array, value, this.nameOf(stmt.target), stmt.line);
        if (array.length >= MAX_ARRAY_SIZE) {
          fail("limit", stmt.line, `配列の要素数が上限（${MAX_ARRAY_SIZE}）を超えるので、追加できません`);
        }
        // 後ろの要素が1つずつずれるので、先頭の要素の削除と同じく、要素の数だけ手間がかかる（spend を参照）
        this.spend(array.length, stmt.line);
        array.unshift(value);
        this.record(stmt.line, frame);
        return null;
      }

      case "swap": {
        // 「a[1] と a[2] の値を入れ替える」（配信専用の問題 sns-0134 の、隣どうしを入れ替える整列の形）。
        // 手順は「① 2つの場所を決める → ② 両方の値を読む → ③ 両方の型を確かめる → ④ 両方に書く」です。
        //   ① 場所を先に決めるのは、「i と a[i] の値を入れ替える」のように、片方が他方の要素番号に
        //      使われているときのためです。i を先に書き換えてから a[i] の場所を求めると、
        //      入れ替える前とは別の要素（新しい i 番目）に書いてしまいます。
        //   ② 値を先に読んでおかないと、片方を書いた時点で、もう片方の値が消えてしまいます
        //      （作業用の変数 tmp を使って「tmp ← a、a ← b、b ← tmp」と書くのと同じ結果にするため）。
        //   ③ 型の確かめを書く前に両方とも済ませるのは、片方だけ書き換わった中途半端な状態で
        //      エラーにしないためです（実数型 r と整数型 n の入れ替えなど）。
        const left = this.resolvePlace(stmt.left, frame);
        const right = this.resolvePlace(stmt.right, frame);
        const leftValue = left.read();
        const rightValue = right.read();
        left.check(rightValue);
        right.check(leftValue);
        left.write(rightValue);
        right.write(leftValue);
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
      // 実数の増分の誤差で、終わりの判定がずれないように丸める（ファイルの先頭の「値の扱いの決まり」）
      this.store(variable, stmt.varName, roundReal(stmt.direction === "up" ? now + step : now - step), stmt.line);
      this.tick(stmt.line);
    }
  }

  /**
   * 代入する：代入先が変数か、配列の要素か、メンバ変数かで分ける。
   *
   * @param target 代入先の式（変数・配列の要素・メンバ変数）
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
      this.checkTagged(array, value, this.nameOf(target.target), target.line);
      array[position] = value;
      return;
    }
    if (target.kind === "member") {
      // p.next ← q：p が指しているインスタンスのメンバ変数を書き換える（同じインスタンスを指す、ほかの変数から見ても変わる）
      const instance = this.evaluateInstance(target.target, frame, `メンバ変数 ${target.name} `);
      this.store(this.requireField(instance, target.name, target.line), this.nameOf(target), value, target.line);
      return;
    }
    fail("runtime", target.line, "「←」の左には、変数・配列の要素・メンバ変数（例：x、data[i]、p.next）を書きます");
  }

  /**
   * 代入できる式（変数・配列の要素・メンバ変数）が指す「場所」を、いまの値で決めておく。
   * 入れ替えの文（swap）で使います。assign との違いは、場所を決めるのと、値を書くのを分けていることです。
   * 要素番号（data[i] の i）やたどる先（p.next の p）は、この関数を呼んだときに1回だけ計算されるので、
   * あとで i や p が書き換わっても、決めた場所はずれません。
   *
   * @param target 代入できる式
   * @returns read：いまの値を読む、check：値を入れてよいかを確かめる（だめならエラー）、
   *          write：値を書く（check で確かめたあとに呼ぶ）
   */
  private resolvePlace(
    target: Expr,
    frame: Frame,
  ): { read: () => PseudoValue; check: (value: PseudoValue) => void; write: (value: PseudoValue) => void } {
    if (target.kind === "index") {
      const { array, position } = this.locate(target, frame);
      return {
        read: () => array[position],
        check: (value) => {
          this.checkElement(target.target, target.indices.length, value, frame, target.line);
          this.checkTagged(array, value, this.nameOf(target.target), target.line);
        },
        write: (value) => {
          array[position] = value;
        },
      };
    }
    // 変数とメンバ変数は、どちらも Variable（型と値の組）として扱える（fieldVariable を参照）
    let variable: Variable;
    if (target.kind === "var") {
      variable = this.lookup(target.name, frame, target.line);
    } else if (target.kind === "member") {
      const instance = this.evaluateInstance(target.target, frame, `メンバ変数 ${target.name} `);
      variable = this.requireField(instance, target.name, target.line);
    } else {
      return fail("runtime", target.line, "入れ替えられるのは、変数・配列の要素・メンバ変数（例：x、data[i]、p.next）だけです");
    }
    const name = this.nameOf(target);
    return {
      read: () => variable.value,
      check: (value) => {
        const problem = this.admit(variable.type, value, target.line);
        if (problem) fail("runtime", target.line, `${variable.type.text}の変数 ${name} に、${problem}`);
      },
      write: (value) => {
        variable.value = value;
      },
    };
  }

  /**
   * 配列の要素に入れようとしている値が、配列の型に合うかを確かめる。
   * 式をさかのぼって、もとの変数（例：m[i, j] なら m）やメンバ変数（例：p.items[i] なら p.items）の型から、
   * 要素の型を求めます。
   *
   * @param arrayExpr 配列を表す式（data、graph[v]、p.items など）
   * @param extra この式に、さらにいくつ要素番号を付けた場所に入れるか
   */
  private checkElement(arrayExpr: Expr, extra: number, value: PseudoValue, frame: Frame, line: number): void {
    let count = extra;
    let root = arrayExpr;
    while (root.kind === "index") {
      count += root.indices.length;
      root = root.target;
    }
    const rootType = this.staticType(root, frame);
    if (!rootType) return;
    const type = elementType(rootType, count);
    if (!type) return;
    const problem = this.admit(type, value, line);
    if (problem) fail("runtime", line, `${rootType.text} ${this.nameOf(root)} の要素に、${problem}`);
  }

  /**
   * 式の型を、計算せずに、宣言から求める（分からなければ null）。
   *   変数 x        … 宣言された型
   *   メンバ変数 p.x … p の型（クラス）の、メンバ変数 x の型
   *   配列の要素 a[i] … a の型の、要素の型
   * 計算せずに求めるのは、式をもう一度計算すると、中に手続の呼出しがあったときに2回呼ばれてしまうためです。
   */
  private staticType(expr: Expr, frame: Frame): TypeRef | null {
    if (expr.kind === "var") return this.findVariable(expr.name, frame)?.type ?? null;
    if (expr.kind === "index") {
      const type = this.staticType(expr.target, frame);
      return type ? elementType(type, expr.indices.length) : null;
    }
    if (expr.kind === "member") {
      const type = this.staticType(expr.target, frame);
      if (!type || type.shape !== "scalar") return null;
      // メンバ変数は、親クラスから引き継いだ分も含めて探す
      const field = this.classInfo.get(type.base)?.fields.find((f) => f.field.name === expr.name);
      return field ? field.field.type : null;
    }
    return null;
  }

  // ---------------------------------------------------------------
  // 配列
  // ---------------------------------------------------------------

  /** 式を、メッセージに出す名前にする（例：data、graph[…]、p.next、q.peek(…).wait） */
  private nameOf(expr: Expr): string {
    if (expr.kind === "var") return expr.name;
    if (expr.kind === "index") return `${this.nameOf(expr.target)}[…]`;
    if (expr.kind === "member") {
      // 呼出しの戻り値のメンバ変数（q.peek().wait。2026-12-13 から代入できる）は、どの呼出しかが分かるように書く。
      // それ以外の式は、今までどおり「（式）」
      const target = expr.target;
      if (target.kind === "methodCall") return `${this.nameOf(target.target)}.${target.name}(…).${expr.name}`;
      if (target.kind === "call") return `${target.name}(…).${expr.name}`;
      return `${this.nameOf(target)}.${expr.name}`;
    }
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

      case "member": {
        // p.next：p が指しているインスタンスの、メンバ変数 next の値
        const instance = this.evaluateInstance(expr.target, frame, `メンバ変数 ${expr.name} `);
        return this.requireField(instance, expr.name, expr.line).value;
      }

      case "methodCall": {
        const value = this.callMethod(expr, frame);
        if (value === undefined) {
          return fail(
            "runtime",
            expr.line,
            `メソッド ${expr.name} は値を返さないので、式の中では使えません（「${this.nameOf(expr.target)}.${expr.name}(…)」だけを1行に書くと、呼び出せます）`,
          );
        }
        return value;
      }

      case "superCall": {
        const value = this.callSuper(expr, frame);
        if (value === undefined) {
          const written = expr.method === null ? "super(…)" : `super.${expr.method}(…)`;
          return fail(
            "runtime",
            expr.line,
            `${written} は値を返さないので、式の中では使えません（「${written}」だけを1行に書くと、呼び出せます）`,
          );
        }
        return value;
      }

      case "call": {
        const args = expr.args.map((arg) => this.evaluate(arg, frame));
        const value = this.callProcedure(expr.name, args, expr.line, frame.self);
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
        const chars = this.charsOf(text, expr.line);
        if (position < 1 || position > chars.length) {
          const range = chars.length === 0 ? "文字列は空です" : `1〜${chars.length} 文字目まであります`;
          fail("runtime", expr.line, `文字列 ${name} の ${position} 文字目はありません（${range}）`);
        }
        return chars[position - 1]; // 「1 文字目」は先頭の文字。配列の要素番号の設定（arrayBase）とは関係なく 1 から
      }

      case "spread":
        // 構文解析は、この節を出力の文の中にしか作らない（出力の文は、上の execute で先に要素を取り出す）。
        // ここに来るのはエンジンの外で木を組み立てたときだけなので、分かる文で止める
        return fail("runtime", expr.line, "「の全ての要素」は、「〜 の全ての要素を出力する」の形でだけ使えます");

      case "arrayLit":
        return expr.elements.map((element) => this.evaluate(element, frame));

      case "arrayFill": {
        const count = this.requireCount(this.evaluate(expr.count, frame), expr.count, "「〜個の」の数");
        const value = this.evaluate(expr.value, frame);
        this.checkFillSize(count, value, expr.line);
        return this.fill(count, value);
      }

      case "arrayFill2": {
        const rows = this.requireCount(this.evaluate(expr.rows, frame), expr.rows, "「〜行」の数");
        const cols = this.requireCount(this.evaluate(expr.cols, frame), expr.cols, "「〜列」の数");
        if (rows * cols > MAX_ARRAY_SIZE) {
          fail("limit", expr.line, `配列の要素数が上限（${MAX_ARRAY_SIZE}）を超えるので、作れません`);
        }
        const value = this.evaluate(expr.value, frame);
        this.checkFillSize(rows * cols, value, expr.line);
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
   * {n個の 値} で作る配列が、大きすぎないかを確かめる（作る前に）。
   * 値が配列のときは、できあがる配列の中の値の数は「n × 値の中の値の数」になります。
   * 例：a が 100 万個の配列なら、{100万個の a} は 1 兆個。個数 n だけを見ていると、これを作り始めてしまい、
   * ブラウザが固まります。そこで、合計を MAX_ARRAY_SIZE と比べ、作る手間（合計の数）も数えます。
   *
   * @param count 並べる個数（二次元配列なら 行 × 列）
   * @param value 並べる値
   * @param line いまの行
   */
  private checkFillSize(count: number, value: PseudoValue, line: number): void {
    const each = Math.max(1, countLeaves(value, MAX_ARRAY_SIZE));
    const total = count * each;
    if (total > MAX_ARRAY_SIZE) {
      fail(
        "limit",
        line,
        `配列の要素数（入れ子の中まで合わせた数）が上限（${MAX_ARRAY_SIZE}）を超えるので、作れません（並べる値が配列のときは、その中の要素もすべてコピーするため）`,
      );
    }
    this.spend(total, line);
  }

  /**
   * 文字列を1文字ずつに分ける（「〜 文字目の文字」「〜の文字数」で使う）。
   * Array.from は文字列を1文字ずつに分けます（絵文字などの特別な文字も、正しく1文字として数えるため）。
   * 分けるには文字数だけ手間がかかるので、手間として数え、同じ文字列なら前の結果を使い回します（charsCache）。
   *
   * @param text 分ける文字列
   * @param line いまの行
   */
  private charsOf(text: string, line: number): string[] {
    if (this.charsCache && this.charsCache.text === text) return this.charsCache.chars;
    this.spend(text.length, line);
    const chars = Array.from(text);
    this.charsCache = { text, chars };
    return chars;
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
      return this.charsOf(text, expr.line).length;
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

    // 等しい・等しくない：どんな値どうしでも比べられる
    // （未定義どうしは等しい。配列とインスタンスは、中身ではなく「同じものを指しているか」を比べる）
    // 文字列どうしの比べ合いは、文字数だけ時間がかかるので、手間として数える（spend を参照）
    if (typeof left === "string" && typeof right === "string") this.spend(Math.min(left.length, right.length), expr.line);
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
      const leftText = formatOutput(left);
      const rightText = formatOutput(right);
      // つなげる前に長さを確かめる（MAX_STRING_LENGTH を参照。倍々に長くする書き方で、メモリを使い切らないように）
      if (leftText.length + rightText.length > MAX_STRING_LENGTH) {
        fail(
          "limit",
          expr.line,
          `つなげた文字列が長くなりすぎる（${MAX_STRING_LENGTH} 文字を超える）ので、止めました。繰返しの中で、文字列をつなげ続けていないか、確かめてください`,
        );
      }
      return leftText + rightText;
    }

    const label = `「${this.symbolOf(op)}」の計算`;
    const a = this.requireNumber(left, expr.left, label);
    const b = this.requireNumber(right, expr.right, label);
    // 実数の計算の誤差は、roundReal で丸める（ファイルの先頭の「値の扱いの決まり」）
    switch (op) {
      case "+":
        return roundReal(a + b);
      case "-":
        return roundReal(a - b);
      case "×":
        return roundReal(a * b);
      case "÷":
        if (b === 0) fail("runtime", expr.line, "0 で割ることはできません（÷ の右が 0 になっています）");
        return roundReal(a / b); // 割り切れなければ小数になる
      case "quot": {
        if (b === 0) fail("runtime", expr.line, "0 で割ることはできません（÷ の右が 0 になっています）");
        // 商：小数点以下を切り捨てる。実数どうしのときは、誤差（0.3 ÷ 0.1 が 2.9999… になる）を丸めてから切り捨てる。
        // 整数どうしのときは丸めない（丸めると、とても大きな整数の商がずれることがあるため）
        const exact = a / b;
        return Math.trunc(Number.isInteger(a) && Number.isInteger(b) ? exact : roundReal(exact));
      }
      case "mod":
        if (b === 0) fail("runtime", expr.line, "0 で割った余りは求められません（mod や「÷ … の余り」の右が 0 になっています）");
        // 余り（「a mod b」と「a ÷ b の余り」の両方。parser.ts の parseMultiplicative を参照）。
        // a = b × 商 + 余り（商は 0 に近いほうへ切り捨て）が成り立つ値。JavaScript の % と同じで、符号は a に合わせる
        // （−7 ÷ 2 の余り は −1）
        return a % b;
      case "pow": {
        // 累乗「a の b 乗」。** は「a を b 回掛ける」演算子。b が負の数や小数なら、結果は実数になる（2 の −1 乗 → 0.5）
        const result = a ** b;
        // 結果が数として表せないとき（大きすぎる・0 の負の数乗・負の数の小数乗）は、無限大や NaN（数でない値）になるので、止める
        if (!Number.isFinite(result)) {
          fail(
            "runtime",
            expr.line,
            `${formatNumber(a)} の ${formatNumber(b)} 乗は、計算できないか、大きすぎます（0 の負の数乗や、負の数の小数乗になっていないか、確かめてください）`,
          );
        }
        return roundReal(result);
      }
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
    if (op === "pow") return "の … 乗";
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

  // ---------------------------------------------------------------
  // クラス（インスタンス・メンバ変数・メソッド）
  // ---------------------------------------------------------------

  /**
   * インスタンスのクラスの宣言を返す。
   * インスタンスは、この実行の中で作ったもの（instantiate・importValue）だけなので、クラスは必ず見つかります。
   */
  private classOf(instance: PseudoInstance): ClassDecl {
    const declared = this.classes.get(instance.className);
    if (!declared) return fail("runtime", this.currentLine, `クラス ${instance.className} の定義がありません`);
    return declared;
  }

  /**
   * 式を計算して、インスタンスであることを確かめる（「.」の左側に使う）。
   *
   * @param expr 「.」の左側の式（p.next の p）
   * @param what 何に使おうとしたか（エラーの文に出す。例：「メンバ変数 next 」）
   *
   * 未定義だったときのエラーは、特にていねいに書いています。
   * リストを最後までたどったあとに、もう一度 p.next と書いてしまう誤りが、とても多いためです。
   */
  private evaluateInstance(expr: Expr, frame: Frame, what: string): PseudoInstance {
    const value = this.evaluate(expr, frame);
    if (isInstance(value)) return value;
    const name = this.nameOf(expr);
    if (value === null) {
      return fail(
        "runtime",
        expr.line,
        `${name} は未定義なので、${what}は使えません（インスタンスが入っていません）。${name} に値を入れる前に使っていないか、リストの終わりを越えてたどっていないか、確かめてください`,
      );
    }
    if (Array.isArray(value)) {
      return fail(
        "runtime",
        expr.line,
        `${name} は配列なので、「.」で${what}は使えません。配列の要素のメンバは「${name}[i].名前」のように、要素番号を付けて書きます`,
      );
    }
    return fail("runtime", expr.line, `${name} はクラスのインスタンスではないので、「.」で${what}は使えません（${describeValue(value)} です）`);
  }

  /**
   * インスタンスのメンバ変数を、ふつうの変数と同じ形（Variable）で読み書きできるようにする。
   * その名前のメンバ変数がクラスになければ undefined。
   *
   * 「get value()」「set value(v)」は、JavaScript の getter・setter という書き方です。
   * variable.value と読むと get が、variable.value = 1 と書くと set が呼ばれます。
   * これで、値そのものはインスタンスの fields に置いたまま、変数に値を入れる処理（store）や
   * for の変数の処理を、メンバ変数にもそのまま使えます。
   */
  private fieldVariable(instance: PseudoInstance, name: string): Variable | undefined {
    // 親クラスから引き継いだメンバ変数も含めて探す（infoOf を参照）
    const field = this.infoOf(this.classOf(instance)).fields.find((f) => f.field.name === name)?.field;
    if (!field) return undefined;
    const fields = instance.fields;
    return {
      type: field.type,
      get value() {
        return fields[name];
      },
      set value(newValue: PseudoValue) {
        fields[name] = newValue;
      },
    };
  }

  /** インスタンスのメンバ変数を返す。その名前のメンバ変数がなければエラー（名前の打ちまちがいに気づけるように、あるものを並べる） */
  private requireField(instance: PseudoInstance, name: string, line: number): Variable {
    const found = this.fieldVariable(instance, name);
    if (found) return found;
    const declared = this.classOf(instance);
    if (this.findMethod(declared, name)) {
      return fail("runtime", line, `クラス ${declared.name} の ${name} はメソッドです。呼び出すときは「${name}(…)」のように、かっこを付けます`);
    }
    const names = this.infoOf(declared).fields.map((f) => f.field.name).join("、");
    return fail(
      "runtime",
      line,
      `クラス ${declared.name} に、メンバ変数 ${name} はありません（${names ? `あるのは ${names}` : "メンバ変数のないクラスです"}）`,
    );
  }

  /**
   * インスタンスを新しく作る：ListElement(5)。
   *   1. メンバ変数を、宣言に書かれた最初の値（なければ未定義）で用意する
   *   2. コンストラクタを実行する
   *        擬似言語で書かれたコンストラクタ（○ListElement(整数型: v)）があれば、それを呼ぶ。
   *        設定の constructorParams だけなら、引数の値を、決められたメンバ変数に入れる。
   *        どちらもなければ、引数なし（Counter()）で呼べる
   *        （継承したクラスでは、メンバ変数は親の分も用意し、コンストラクタは親までたどって探す。construct を参照）
   *
   * @param declared クラスの宣言
   * @param args コンストラクタの引数の値（計算済み）
   * @param line 呼び出した行
   */
  private instantiate(declared: ClassDecl, args: PseudoValue[], line: number): PseudoInstance {
    if (this.callDepth >= this.maxCallDepth) {
      // メンバ変数の初期値で、同じクラスのインスタンスを作ると、終わらなくなる（例：クラス A の「A: next ← A()」）
      fail("limit", line, `インスタンスを作る処理が ${this.maxCallDepth} 段より深くなったので、止めました`);
    }
    // メンバ変数の名前をキーにするので、プロトタイプを持たないオブジェクトにする（emptyFields を参照）
    const instance: PseudoInstance = { kind: "instance", className: declared.name, fields: emptyFields() };

    // 1. メンバ変数の最初の値。初期値の式からは、大域変数だけが見える（作っている途中のメンバ変数は見えない）
    this.callDepth += 1;
    // この入れ物の中では行を記録しない（式を求めるだけ）ので、call は通し番号を使わず 0 にしておく
    const emptyFrame: Frame = { vars: new Map(), self: null, proc: null, call: 0, owner: null, inCtor: false };
    // 親クラスから引き継いだメンバ変数（先）と、このクラスで足したメンバ変数（後）を、順に用意する。
    // owner は、そのメンバ変数が書かれているクラス（エラーの文と行番号に使う）
    for (const { field, owner } of this.infoOf(declared).fields) {
      const value = field.init ? this.evaluate(field.init, emptyFrame) : null;
      const problem = this.admit(field.type, value, line);
      if (problem) {
        const at = owner.external ? line : field.line;
        fail("runtime", at, `クラス ${owner.name} のメンバ変数 ${field.name}（${field.type.text}）の初期値に、${problem}`);
      }
      instance.fields[field.name] = value;
    }
    this.callDepth -= 1;

    // 2. コンストラクタ
    this.construct(declared, instance, args, line);
    return instance;
  }

  /**
   * コンストラクタを実行する（instantiate の 2。「super(引数)」で親クラスのコンストラクタを呼ぶときにも使う）。
   *
   * start のクラスにコンストラクタがなければ、親 → そのまた親 … とたどって、最初に見つかったものを使います
   * （子クラスにコンストラクタを書かなければ、親のコンストラクタをそのまま引き継ぐ、という決まり）。
   * どこにもなければ、引数なしで呼べます（何もしない）。
   *
   * @param start コンストラクタを探し始めるクラス（インスタンスを作るクラス。super のときは、親クラス）
   * @param instance 作っている途中のインスタンス（メンバ変数は、最初の値で用意済み）
   * @param args コンストラクタの引数の値（計算済み）
   * @param line 呼び出した行
   */
  private construct(start: ClassDecl, instance: PseudoInstance, args: PseudoValue[], line: number): void {
    // いちばん近い「コンストラクタのあるクラス」を探す（擬似言語で書いたもの ctor か、設定の constructorParams）
    const owner = this.infoOf(start).chain.find((c) => c.ctor !== null || c.autoCtor !== null);
    if (owner?.ctor) {
      this.invoke(owner.ctor, `${owner.name}（コンストラクタ）`, args, line, instance, owner.external, owner, true);
      return;
    }
    const params = owner?.autoCtor ?? [];
    if (args.length !== params.length) {
      fail("runtime", line, `${start.name}(…) の引数は ${params.length} 個ですが、${args.length} 個で呼び出しています`);
    }
    params.forEach((param, i) => {
      const problem = this.admit(param.type, args[i], line);
      if (problem) fail("runtime", line, `${start.name}(…) の引数 ${param.name}（${param.type.text}）に、${problem}`);
      this.store(this.requireField(instance, param.field, line), `${start.name} のメンバ変数 ${param.field}`, args[i], line);
    });
  }

  /**
   * 親クラスの呼出しを実行する：「super(引数)」（親のコンストラクタ）と「super.名前(引数)」（親のメソッド）。
   *
   * 「親」は、いま実行しているメソッドが書かれているクラス（frame.owner）の親です。インスタンスのクラスの親ではありません。
   * 3段の継承（Puppy → Dog → Animal）で、Dog に書かれたメソッドの中の super は、インスタンスが Puppy でも
   * Animal を指します（インスタンスのクラスの親 Dog を指すと、Dog のメソッドが自分自身を呼び続けて終わらなくなります）。
   *
   * @returns 戻り値。値を返さないメソッドや、コンストラクタなら undefined
   */
  private callSuper(expr: Extract<Expr, { kind: "superCall" }>, frame: Frame): PseudoValue | undefined {
    const owner = frame.owner;
    const self = frame.self;
    const parent = owner?.parent !== undefined ? this.classes.get(owner.parent) : undefined;
    if (!owner || !self || !parent) {
      // メンバ変数の初期値の式に書いたときなど（構文解析は、親のあるクラスの中ならどこでも super を読むため）
      return fail("runtime", expr.line, "super は、親のあるクラスの、メソッド・コンストラクタの中でだけ使えます");
    }
    if (expr.method === null) {
      if (!frame.inCtor) {
        fail(
          "runtime",
          expr.line,
          `「super(…)」（親クラスのコンストラクタの呼出し）は、コンストラクタ（○${owner.name}(…)）の中でだけ使えます。親クラスのメソッドは「super.名前(…)」で呼びます`,
        );
      }
      const args = expr.args.map((arg) => this.evaluate(arg, frame));
      this.construct(parent, self, args, expr.line);
      return undefined;
    }
    const found = this.findMethod(parent, expr.method);
    if (!found) {
      const names = this.methodNamesOf(parent).join("、");
      return fail(
        "runtime",
        expr.line,
        `親クラス ${parent.name} に、メソッド ${expr.method} はありません（${names ? `あるのは ${names}` : "メソッドのないクラスです"}）`,
      );
    }
    const args = expr.args.map((arg) => this.evaluate(arg, frame));
    return this.invoke(found.method, `${found.owner.name}.${expr.method}`, args, expr.line, self, found.owner.external, found.owner);
  }

  /**
   * メソッドを呼び出す：s.add(a)。
   * s を計算してインスタンスを求め、そのクラスから add を探して、「自分」を s にして実行します。
   *
   * @returns 戻り値。値を返さないメソッドなら undefined
   */
  private callMethod(expr: Extract<Expr, { kind: "methodCall" }>, frame: Frame): PseudoValue | undefined {
    const instance = this.evaluateInstance(expr.target, frame, `メソッド ${expr.name} `);
    const declared = this.classOf(instance);
    // インスタンスのクラスから、親をたどって探す（変数の型ではなく、入っているインスタンスのクラスで決まる＝多態）
    const found = this.findMethod(declared, expr.name);
    if (!found) {
      if (this.fieldVariable(instance, expr.name)) {
        return fail("runtime", expr.line, `クラス ${declared.name} の ${expr.name} はメンバ変数です。値を使うときは、かっこを付けずに書きます`);
      }
      const names = this.methodNamesOf(declared).join("、");
      return fail(
        "runtime",
        expr.line,
        `クラス ${declared.name} に、メソッド ${expr.name} はありません（${names ? `あるのは ${names}` : "メソッドのないクラスです"}）`,
      );
    }
    const args = expr.args.map((arg) => this.evaluate(arg, frame));
    // 名前（エラーの文・トレース表）は、メソッドが書かれているクラスで付ける。引き継いだメソッドなら、親クラスの名前になる
    const { method, owner } = found;
    return this.invoke(method, `${owner.name}.${method.name}`, args, expr.line, instance, owner.external, owner);
  }

  // ---------------------------------------------------------------
  // 手続・関数の呼出し
  // ---------------------------------------------------------------

  /**
   * 名前で、手続・関数を呼び出す。名前を探す順は次のとおり。
   *   1. メソッドの中なら、同じクラスのメソッド（add の中で、名前だけで別のメソッドを呼べる）
   *   2. プログラムに ○ で書かれた手続・関数
   *   3. クラスの名前（ListElement(5)）→ インスタンスを新しく作る
   *   4. はじめから用意してある関数（max・min など）
   *
   * @param name 手続・関数の名前
   * @param args 引数の値（計算済み）
   * @param line 呼び出した行（エラーの場所に使う）
   * @param self メソッドの中から呼んだときは、そのインスタンス。それ以外は null
   * @returns 戻り値。値を返さない手続なら undefined
   */
  private callProcedure(
    name: string,
    args: PseudoValue[],
    line: number,
    self: PseudoInstance | null = null,
  ): PseudoValue | undefined {
    if (self) {
      // 自分（インスタンス）のクラスから、親をたどって探す。親クラスに書かれたメソッドの中からでも、
      // 子クラスで上書きしたメソッドが呼ばれる（多態。ファイルの先頭の「クラスの継承の決まり」）
      const found = this.findMethod(this.classOf(self), name);
      if (found) return this.invoke(found.method, `${found.owner.name}.${name}`, args, line, self, found.owner.external, found.owner);
    }
    const procedure = this.procedures.get(name);
    if (procedure) return this.invoke(procedure, name, args, line, null, false);
    const declared = this.classes.get(name);
    if (declared) return this.instantiate(declared, args, line);
    return this.callBuiltin(name, args, line);
  }

  /**
   * 手続・関数・メソッド・コンストラクタの中身を実行する。
   *   1. 新しい変数の入れ物を作り、引数の値を入れる
   *   2. 中身を実行する
   *   3. return の値を返す
   *
   * ■ 設定で外から渡されたクラスのメソッド（external が true）のとき
   *   メソッドの中の行番号は、設定の methods の文字列の中の行で、利用者に見えているプログラムの行ではありません。
   *   そこで、その中ではトレースを記録せず（inExternal）、その中で起きたエラーは、
   *   「呼び出した行」のエラーに付け替えて知らせます（利用者が直せるのは、呼び出した側だけだからです）。
   *   反対に、外のメソッドの中から、利用者のプログラムの手続を呼んだときは、ふつうに記録し、
   *   そこで起きたエラーには「付け替えなくてよい」の目印（keepLine）を付けます。
   *
   * @param procedure 実行する手続・関数の宣言
   * @param label エラーの文に出す名前（例：gcd、Counter.add）
   * @param args 引数の値（計算済み）
   * @param line 呼び出した行（エラーの場所に使う）
   * @param self メソッド・コンストラクタなら、そのインスタンス。ふつうの手続・関数なら null
   * @param external 設定で外から渡されたクラスのメソッド・コンストラクタなら true
   * @param owner メソッド・コンストラクタなら、それが書かれているクラス（引き継いだメソッドでは、self のクラスではなく親クラス）。
   *              ふつうの手続・関数なら null
   * @param inCtor コンストラクタとして呼ぶなら true
   * @returns 戻り値。値を返さない手続なら undefined
   */
  private invoke(
    procedure: Procedure,
    label: string,
    args: PseudoValue[],
    line: number,
    self: PseudoInstance | null,
    external: boolean,
    owner: ClassDecl | null = null,
    inCtor = false,
  ): PseudoValue | undefined {
    const name = label;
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

    // proc：トレース表で「どの手続の中か」を見せるための名前。メソッドなら、どのクラスのものかも分かるように
    // 「クラス名.メソッド名」にする（label はエラーの文用で、コンストラクタは「Pack（コンストラクタ）」と書くので別に作る）
    // クラス名は、メソッドが書かれているクラス（owner）にする。親から引き継いだメソッドを子のインスタンスで呼んだとき、
    // 「Animal.show」と出れば、どのクラスに書かれた行を実行しているのかが分かる（継承しないクラスでは self のクラスと同じ）
    const proc = self ? `${owner ? owner.name : self.className}.${procedure.name}` : procedure.name;
    // call：呼出しごとに新しい通し番号を付ける（同じ手続を同じ深さで続けて呼んでも、別の呼出しだと分かるように）
    this.callCount += 1;
    const frame: Frame = { vars: new Map(), self, proc, call: this.callCount, owner, inCtor };
    procedure.params.forEach((param, i) => {
      const problem = this.admit(param.type, args[i], line);
      if (problem) fail("runtime", line, `${name} の引数 ${param.name}（${param.type.text}）に、${problem}`);
      frame.vars.set(param.name, { value: args[i], type: param.type });
    });

    const callerInExternal = this.inExternal;
    this.inExternal = external;
    this.callDepth += 1;
    try {
      const value = this.runBody(procedure, name, frame);
      this.callDepth -= 1;
      if (!callerInExternal) this.currentLine = line;
      return value;
    } catch (e) {
      if (e instanceof PseudoFailure) {
        if (!external && callerInExternal) {
          // 外のメソッドの中から呼ばれた、利用者のプログラムの手続で起きたエラー：行番号は正しいので、付け替えない
          this.keepLine.add(e);
        } else if (external && !callerInExternal && !this.keepLine.has(e)) {
          // 外のメソッドの中で起きたエラー：呼び出した行のエラーに付け替える。
          // もとの文の先頭の「3行目：」（設定の methods の中の行）は、利用者には意味がないので取り除く
          const text = e.detail.message.replace(/^\d+行目：/, "");
          fail(e.detail.kind, line, `${name} の中で、エラーになりました：${text}`);
        }
      }
      throw e;
    } finally {
      // finally は、ふつうに終わったときも、エラーで抜けるときも、必ず実行される部分。呼び出した側の状態に戻す
      this.inExternal = callerInExternal;
    }
  }

  /**
   * 手続・関数の中身を実行して、戻り値を確かめる（invoke の 2 と 3）。
   *
   * @param procedure 実行する手続・関数の宣言
   * @param name エラーの文に出す名前
   * @param frame 引数を入れた、変数の入れ物
   */
  private runBody(procedure: Procedure, name: string, frame: Frame): PseudoValue | undefined {
    const signal = this.executeBlock(procedure.body, frame);
    const value = signal !== null && signal !== "break" ? signal.value : undefined;
    if (!procedure.returnType) {
      if (value !== undefined) {
        fail(
          "runtime",
          procedure.line,
          `手続 ${name} には戻り値の型が書かれていないので、return で値を返せません。値を返すには「○整数型: ${procedure.name}(…)」のように型を書きます`,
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
    const problem = this.admit(procedure.returnType, value, procedure.line);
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
   * 2026-12-13 に、文字列を扱う関数を3つ足しました（どれも、問題プールで同じ意味で説明されているもの）。
   *   toInt(s)             … int と同じ（alg-0133・alg-0148・alg-0180「数字1文字を対応する整数に変換して返す」）
   *   isDigit(c)           … 文字が数字（"0"〜"9"）なら true（alg-0047・alg-0166・alg-0180）
   *   substr(s, i, k)      … 文字列 s の i 文字目から k 文字を取り出した文字列（alg-0214。i は 1 から数える）
   * 問題ごとに意味が違う関数（code・kind など）は、用意していません。使うときは ○ で宣言します。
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
      case "int":
      case "toInt": {
        needArgs(1);
        const text = args[0];
        // 数字だけ（先頭に − が付いてもよい）の文字列かを、1文字ずつ確かめる
        const digits = typeof text === "string" ? text.replace(/^[-−]/, "") : "";
        const allDigits = digits.length > 0 && Array.from(digits).every((ch) => ch >= "0" && ch <= "9");
        if (typeof text !== "string" || !allDigits) {
          return fail("runtime", line, `${name} には数字だけの文字列（例："12"）を渡します（${describeValue(text)} を渡しています）`);
        }
        return Number(text.replace("−", "-"));
      }
      case "str":
        needArgs(1);
        return formatNumber(this.requireNumber(args[0], dummy, "str の引数"));
      case "isDigit": {
        needArgs(1);
        const text = args[0];
        if (typeof text !== "string") {
          return fail("runtime", line, `isDigit には文字（例："7"）を渡します（${describeValue(text)} を渡しています）`);
        }
        // 1文字ずつ確かめる（2文字以上を渡されたときは、全部が数字のときだけ true。空の文字列は false）
        const chars = this.charsOf(text, line);
        return chars.length > 0 && chars.every((ch) => ch >= "0" && ch <= "9");
      }
      case "substr": {
        needArgs(3);
        const text = args[0];
        if (typeof text !== "string") {
          return fail("runtime", line, `substr の1つ目の引数には文字列を渡します（${describeValue(text)} を渡しています）`);
        }
        const start = this.requireInteger(args[1], dummy, "substr の2つ目の引数（何文字目から）");
        const count = this.requireInteger(args[2], dummy, "substr の3つ目の引数（何文字）");
        const chars = this.charsOf(text, line);
        // 範囲の外を黙って切り詰めると、誤りに気づけないので、配列の要素番号と同じくエラーにする
        if (start < 1 || count < 0 || start + count - 1 > chars.length) {
          return fail(
            "runtime",
            line,
            `substr で、${chars.length} 文字の文字列の ${start} 文字目から ${count} 文字は取り出せません（1 文字目から数えて、文字列の中に収まる範囲を指定します）`,
          );
        }
        return chars.slice(start - 1, start - 1 + count).join("");
      }
      default:
        break;
    }
    // 大文字で始まる名前は、クラスのインスタンスを作る書き方（例：ListElement(x)）のことが多い
    if (name[0] >= "A" && name[0] <= "Z") {
      return fail(
        "runtime",
        line,
        `${name}(…) が見つかりません。クラス ${name} のインスタンスを作るには、先にクラスの定義が必要です（プログラムに「クラス: ${name}」と宣言を書きます）`,
      );
    }
    return fail(
      "runtime",
      line,
      `手続・関数 ${name} が見つかりません。「○${name}(…)」の宣言があるか、名前の打ちまちがいがないか、確かめてください`,
    );
  }
}
