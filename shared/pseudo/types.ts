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
 *
 * 配列の中身は、JavaScript の配列なので内部ではいつも 0 番目から始まります。
 * 擬似言語のプログラムから見た要素番号（1 から、または 0 から）との変換は、実行のとき（interpreter.ts）に行います。
 */
export type PseudoValue = number | string | boolean | null | PseudoValue[];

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
};

/**
 * エラー。
 *   syntax  … 文法の誤り（実行する前に見つかる。例：endif がない）
 *   runtime … 実行中の誤り（例：配列の範囲外、0 での割り算、未定義の変数）
 *   limit   … 上限を超えた（文の数・呼出しの深さ。無限ループや終わらない再帰のことが多い）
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
 * 「見えている変数」とは、いま実行中の手続・関数の中の変数と、大域変数のことです。
 */
export type TraceStep = { line: number; vars: Record<string, string> };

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
