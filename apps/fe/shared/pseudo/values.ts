/*
  ================================================================
  擬似言語の実行エンジン：値についての小さな関数
  ================================================================
  値（PseudoValue）を「表示用の文字列にする」「複製する」「型に合うか確かめる」関数をまとめています。
  実行の本体（interpreter.ts）から、値そのものについての細かい処理を分けて、読みやすくするためです。
*/

import type { TypeRef } from "./ast";
import type { PseudoInstance, PseudoValue } from "./types";

/**
 * インスタンスを表示するとき、入れ子を何段まで書くか。
 * リストは「要素 → 次の要素 → その次 …」とどこまでも続くので、全部を書くとトレース表が読めなくなります。
 * 3段あれば「いまの要素・次・その次」が見え、リストをたどる問題を追うのに足ります。
 */
const MAX_INSTANCE_DEPTH = 3;

/**
 * 値がクラスのインスタンスかどうか。
 * PseudoValue のうち「null でも配列でもないオブジェクト」はインスタンスだけなので、それで見分けます。
 * 戻り値の型「value is PseudoInstance」は、true を返したら、呼んだ側で value をインスタンスとして扱ってよい、
 * と TypeScript に伝える書き方です（型ガードといいます）。
 */
export function isInstance(value: PseudoValue): value is PseudoInstance {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 数を表示用の文字列にする。
 * 整数はそのまま（"3"）。小数は有効数字 10 桁に丸めます。
 * コンピュータの小数の計算には小さな誤差があり、0.1 + 0.2 が 0.30000000000000004 になるので、
 * そのまま見せると初学者が混乱するためです（丸めると "0.3"）。
 */
export function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toPrecision(10)));
}

/**
 * 表示を省くときの決まり（トレース表・出力・エラーの文で使う）。
 *
 * ■ なぜ省くのか（ブラウザを固まらせないため）
 *   トレースは、実行した行ごと（最大 2000 行）に、見えている変数をすべて文字列にします。
 *   要素が 100 万個の配列をそのまま文字列にすると、1回で数MB、2000 行で数GB になり、
 *   ブラウザのタブが固まったり落ちたりします。そこで、長い配列・文字列は途中で「…」と省きます。
 *   省いても、全体の個数・文字数は書き添えるので、「どれだけ大きいか」は分かります。
 *
 *   MAX_SHOWN_ELEMENTS … 配列の要素を、先頭から何個まで書くか。
 *                        試験の問題の配列は多くても十数個なので、20 個あれば、ふつうは全部見えます
 *   MAX_SHOWN_CHARS    … 文字列を、何文字まで書くか。トレース表の1つのマスに収まる長さの目安です
 *   MAX_VALUE_TEXT     … 1つの値を書くときの、文字数のおよその上限。
 *                        二次元配列（20 行 × 20 個）や、配列を持つインスタンスでも、表が読める長さに収めるためです
 */
const MAX_SHOWN_ELEMENTS = 20;
const MAX_SHOWN_CHARS = 200;
const MAX_VALUE_TEXT = 500;

/**
 * 長い文字列を、MAX_SHOWN_CHARS 文字までに短くする（短ければ、そのまま返す）。
 * 例："aaaa…（全部で100000文字）"
 */
function shorten(text: string): string {
  if (text.length <= MAX_SHOWN_CHARS) return text;
  let head = text.slice(0, MAX_SHOWN_CHARS);
  // 絵文字などは2つの部品（サロゲートペア）でできているので、その途中で切ったときは、半端な部品を落とす
  const last = head.charCodeAt(head.length - 1);
  if (last >= 0xd800 && last <= 0xdbff) head = head.slice(0, -1);
  return `${head}…（全部で${text.length}文字）`;
}

/**
 * 値を、トレース表（変数の値の一覧）に出す文字列にする。
 * 文字列は "abc" のように " で囲み、配列は擬似言語と同じ {1, 2, 3} の形、未定義は「未定義」と書きます。
 * 文字列を " で囲むのは、数の 1 と文字の "1" を見分けられるようにするためです。
 * 長い配列・文字列は、途中を省きます（例：{0, 0, …（全部で1000000個）}。上の MAX_SHOWN_ELEMENTS を参照）。
 */
export function formatValue(value: PseudoValue): string {
  return formatNested(value, [], { left: MAX_VALUE_TEXT });
}

/**
 * formatValue の本体。配列やインスタンスの中身を、自分自身を呼び出しながら（再帰）文字列にします。
 *
 * インスタンスは「クラス名{メンバ変数: 値, …}」の形にします（例：ListElement{val: 5, next: 未定義}）。
 * 擬似言語にはインスタンスを書き表す決まりがないので、配列の { } に合わせ、どのクラスかが分かるように
 * 前にクラス名を付けた形に決めました。
 *
 * ■ 止まらなくなるのを防ぐ（循環と深さ）
 *   インスタンスは、メンバ変数をたどると自分に戻ってくることがあります（循環。例：双方向リストの
 *   「次の要素の prev」は自分、末尾が途中の要素を指すリスト：alg-0115）。そのまま中身を書き続けると終わりません。
 *   そこで、次の2つのときは中身を「…」と省きます。
 *     ・いま書いている途中のインスタンス・配列に、もう一度出会ったとき（＝循環）
 *     ・インスタンスの入れ子が MAX_INSTANCE_DEPTH 段を超えたとき
 *
 * ■ 長くなりすぎるのを防ぐ（budget）
 *   budget.left は「あと何文字くらい書いてよいか」の残りです。数や文字列を書くたびに減らし、
 *   0 以下になったら、残りの要素・メンバ変数は書かずに「…」とします。
 *   budget はオブジェクトにして、入れ子の中で減らした分が、外側にも伝わるようにしています。
 *
 * @param value 文字列にする値
 * @param path いま書いている途中の配列・インスタンス（外側から順）。循環と深さの判定に使う
 * @param budget あと何文字くらい書いてよいか
 */
function formatNested(value: PseudoValue, path: object[], budget: { left: number }): string {
  let text: string;
  if (value === null) text = "未定義";
  else if (typeof value === "number") text = formatNumber(value);
  else if (typeof value === "boolean") text = value ? "true" : "false";
  else if (typeof value === "string") text = `"${shorten(value)}"`;
  else if (Array.isArray(value)) {
    if (path.includes(value)) return "{…}";
    const parts: string[] = [];
    for (let i = 0; i < value.length; i += 1) {
      if (i >= MAX_SHOWN_ELEMENTS || budget.left <= 0) {
        parts.push(`…（全部で${value.length}個）`);
        break;
      }
      parts.push(formatNested(value[i], [...path, value], budget));
    }
    return `{${parts.join(", ")}}`;
  } else {
    // インスタンス。path のうち配列でないものが、外側にあるインスタンス（＝いまの入れ子の深さ）
    const depth = path.filter((outer) => !Array.isArray(outer)).length;
    if (path.includes(value) || depth >= MAX_INSTANCE_DEPTH) return `${value.className}{…}`;
    const members: string[] = [];
    for (const name of Object.keys(value.fields)) {
      if (budget.left <= 0) {
        members.push("…");
        break;
      }
      budget.left -= name.length + 2;
      members.push(`${name}: ${formatNested(value.fields[name], [...path, value], budget)}`);
    }
    return `${value.className}{${members.join(", ")}}`;
  }
  // 数・文字列などの「1つの値」を書いたぶん、残りを減らす（区切りの「, 」の 2 文字も数える）
  budget.left -= text.length + 2;
  return text;
}

/**
 * 値を、出力（「〜を出力する」）の文字列にする。
 * トレース表との違いは、いちばん外側の文字列を " で囲まないことです（"abc" を出力すると abc と出る）。
 * いちばん外側の文字列は省きません（出力の内容そのものなので）。長さの上限は、文字列を作るとき
 * （interpreter.ts の MAX_STRING_LENGTH）と、出力の合計（MAX_OUTPUT_LENGTH）で決めています。
 * 配列の中の文字列は、区切りが分かるように " で囲んだままにします。
 * 配列とインスタンスは、トレース表と同じ形で出します（長い配列は、途中を省きます）。
 */
export function formatOutput(value: PseudoValue): string {
  if (typeof value === "string") return value;
  return formatValue(value);
}

/**
 * 値を複製する（配列は中身まで新しく作る。これを「深いコピー」といいます）。
 * {n個の 0} のような配列を作るときに、要素ごとに別の配列にするために使います。
 * インスタンスは複製しません（配列の中のインスタンスは、複製した配列からも同じインスタンスを指します）。
 * インスタンスは「参照」で扱う決まりだからです（types.ts の PseudoInstance）。
 */
export function cloneValue(value: PseudoValue): PseudoValue {
  return Array.isArray(value) ? value.map(cloneValue) : value;
}

/**
 * 配列の中の「値の数」を、入れ子の中まで合計して数える（配列でない値は 1 個）。
 * 例：{1, 2} → 2、{{1, 2}, {3}} → 3、5 → 1。
 * {n個の 値} で配列を作る前に、できあがる要素の合計（n × この数）を見積もるのに使います（interpreter.ts の fill）。
 *
 * 合計が limit を超えたら、そこで数えるのをやめて limit + 1 を返します。
 * 巨大な配列を最後まで数えること自体に時間がかかって、ブラウザが固まるのを防ぐためです。
 *
 * @param value 数える値
 * @param limit これを超えたら数えるのをやめる数
 */
export function countLeaves(value: PseudoValue, limit: number): number {
  if (!Array.isArray(value)) return 1;
  let total = 0;
  for (const element of value) {
    total += Array.isArray(element) ? countLeaves(element, limit - total) : 1;
    if (total > limit) return limit + 1;
  }
  return total;
}

/** 値の種類を、メッセージ用の日本語にする（例：2.5 →「実数 2.5」） */
export function describeValue(value: PseudoValue): string {
  if (value === null) return "未定義";
  if (typeof value === "number") return `${Number.isInteger(value) ? "整数" : "実数"} ${formatNumber(value)}`;
  if (typeof value === "boolean") return `論理型の値 ${value}`;
  // 長い文字列・配列は、エラーの文が長くなりすぎないように、トレース表と同じく途中を省く
  if (typeof value === "string") return `文字列 "${shorten(value)}"`;
  if (isInstance(value)) return `クラス ${value.className} のインスタンス`;
  return `配列 ${formatValue(value)}`;
}

/**
 * クラスの継承を調べる関数の型：className のクラスが、base のクラスを継承しているか（子・孫…なら true）。
 * このファイルはクラスの宣言を知らないので、知っている側（interpreter.ts の inherits）から関数で受け取ります。
 */
export type IsA = (className: string, base: string) => boolean;

/**
 * 値が、型（1つの値の型。配列ではないもの）に合うかを確かめる。
 *
 * @param base 型の名前（"整数型" など。それ以外はクラスの名前で、そのクラスのインスタンスだけが合う）
 * @param value 確かめる値
 * @param isA クラスの継承を調べる関数（checkType の説明を参照）。省略時は、クラスの名前が同じときだけ合う
 * @returns 合っていれば null、合っていなければ理由（例：「整数でない値 2.5 は入れられません…」）
 *
 * 未定義は、どの型にも入れられます（IPA の記述形式：「未定義の値」を代入すると未定義になる）。
 */
function checkScalar(base: string, value: PseudoValue, isA?: IsA): string | null {
  if (value === null) return null;
  switch (base) {
    case "整数型":
      if (typeof value !== "number") return `${describeValue(value)} は入れられません（整数だけです）`;
      if (!Number.isInteger(value)) {
        return `整数でない値 ${formatNumber(value)} は入れられません。整数の商がほしいときは「a ÷ b の商」と書きます`;
      }
      return null;
    case "実数型":
      return typeof value === "number" ? null : `${describeValue(value)} は入れられません（数だけです）`;
    case "論理型":
      return typeof value === "boolean" ? null : `${describeValue(value)} は入れられません（true か false だけです）`;
    case "文字型":
    case "文字列型":
      return typeof value === "string" ? null : `${describeValue(value)} は入れられません（文字だけです）`;
    default:
      // クラスの型：そのクラスのインスタンスと、そのクラスを継承したクラス（子クラス・孫クラス…）のインスタンスを入れられる。
      // 「Animal: a ← Dog("ポチ")」のように、親クラスの型の変数に子クラスのインスタンスを入れられるのが、継承の決まり
      // （Dog は Animal の一種だから）。反対に、Dog の変数に Animal のインスタンスは入れられない
      if (!isInstance(value)) return `${describeValue(value)} は入れられません（クラス ${base} のインスタンスだけです）`;
      if (value.className !== base && !(isA && isA(value.className, base))) {
        return `${describeValue(value)} は入れられません（クラス ${base} の変数です）`;
      }
      return null;
  }
}

/**
 * 値が、宣言された型に合うかを確かめる（配列なら、中の要素まで確かめる）。
 *
 * @param type 宣言された型（例：整数型の配列）
 * @param value 入れようとしている値
 * @param isA クラスの継承を調べる関数（2026-12-13 に追加）。渡すと、親クラスの型に子クラスのインスタンスも合うとみなす。
 *            省略時は、今までどおり、クラスの名前が同じときだけ合う
 * @returns 合っていれば null、合っていなければ理由
 *
 * 型を確かめるのは、「整数型の変数に 2.5 が入っていた」のような、試験の擬似言語では起こらない状態を
 * 早めに知らせるためです（特に「÷」と「÷ … の商」の取り違えに気づけます）。
 */
export function checkType(type: TypeRef, value: PseudoValue, isA?: IsA): string | null {
  if (value === null) return null;
  if (type.shape === "scalar") {
    if (Array.isArray(value)) return `配列は入れられません（${type.text}の変数です）`;
    return checkScalar(type.base, value, isA);
  }
  if (!Array.isArray(value)) return `${describeValue(value)} は入れられません（配列だけです）`;
  for (const element of value) {
    const inner: TypeRef =
      type.shape === "array2"
        ? { base: type.base, shape: "array", text: `${type.base}の配列` }
        : { base: type.base, shape: "scalar", text: type.base };
    const problem = checkType(inner, element, isA);
    if (problem) return problem;
  }
  return null;
}

/**
 * 配列の要素1つに入れる値の型を求める。
 *
 * @param type 配列の変数の型
 * @param indexCount 要素番号をいくつ指定したか（data[i] なら 1、m[i, j] や g[v][k] なら 2）
 * @returns 要素の型。分からないとき（クラスの配列など）は null
 */
export function elementType(type: TypeRef, indexCount: number): TypeRef | null {
  const depth = type.shape === "array2" ? 2 : type.shape === "array" ? 1 : 0;
  if (indexCount > depth) return null;
  if (depth - indexCount === 0) return { base: type.base, shape: "scalar", text: type.base };
  return { base: type.base, shape: "array", text: `${type.base}の配列` };
}
