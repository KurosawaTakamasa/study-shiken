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
 * 値を、トレース表（変数の値の一覧）に出す文字列にする。
 * 文字列は "abc" のように " で囲み、配列は擬似言語と同じ {1, 2, 3} の形、未定義は「未定義」と書きます。
 * 文字列を " で囲むのは、数の 1 と文字の "1" を見分けられるようにするためです。
 */
export function formatValue(value: PseudoValue): string {
  return formatNested(value, []);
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
 * @param value 文字列にする値
 * @param path いま書いている途中の配列・インスタンス（外側から順）。循環と深さの判定に使う
 */
function formatNested(value: PseudoValue, path: object[]): string {
  if (value === null) return "未定義";
  if (typeof value === "number") return formatNumber(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") return `"${value}"`;
  if (Array.isArray(value)) {
    if (path.includes(value)) return "{…}";
    return `{${value.map((element) => formatNested(element, [...path, value])).join(", ")}}`;
  }
  // インスタンス。path のうち配列でないものが、外側にあるインスタンス（＝いまの入れ子の深さ）
  const depth = path.filter((outer) => !Array.isArray(outer)).length;
  if (path.includes(value) || depth >= MAX_INSTANCE_DEPTH) return `${value.className}{…}`;
  const members = Object.keys(value.fields).map(
    (name) => `${name}: ${formatNested(value.fields[name], [...path, value])}`,
  );
  return `${value.className}{${members.join(", ")}}`;
}

/**
 * 値を、出力（「〜を出力する」）の文字列にする。
 * トレース表との違いは、いちばん外側の文字列を " で囲まないことです（"abc" を出力すると abc と出る）。
 * 配列の中の文字列は、区切りが分かるように " で囲んだままにします。
 * インスタンスは、トレース表と同じ「クラス名{メンバ変数: 値, …}」の形で出します。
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

/** 値の種類を、メッセージ用の日本語にする（例：2.5 →「実数 2.5」） */
export function describeValue(value: PseudoValue): string {
  if (value === null) return "未定義";
  if (typeof value === "number") return `${Number.isInteger(value) ? "整数" : "実数"} ${formatNumber(value)}`;
  if (typeof value === "boolean") return `論理型の値 ${value}`;
  if (typeof value === "string") return `文字列 "${value}"`;
  if (isInstance(value)) return `クラス ${value.className} のインスタンス`;
  return `配列 ${formatValue(value)}`;
}

/**
 * 値が、型（1つの値の型。配列ではないもの）に合うかを確かめる。
 *
 * @param base 型の名前（"整数型" など。それ以外はクラスの名前で、そのクラスのインスタンスだけが合う）
 * @param value 確かめる値
 * @returns 合っていれば null、合っていなければ理由（例：「整数でない値 2.5 は入れられません…」）
 *
 * 未定義は、どの型にも入れられます（IPA の記述形式：「未定義の値」を代入すると未定義になる）。
 */
function checkScalar(base: string, value: PseudoValue): string | null {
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
      // クラスの型：そのクラスのインスタンスだけを入れられる（継承はないので、クラスの名前が同じかどうかで決まる）
      if (!isInstance(value)) return `${describeValue(value)} は入れられません（クラス ${base} のインスタンスだけです）`;
      if (value.className !== base) return `${describeValue(value)} は入れられません（クラス ${base} の変数です）`;
      return null;
  }
}

/**
 * 値が、宣言された型に合うかを確かめる（配列なら、中の要素まで確かめる）。
 *
 * @param type 宣言された型（例：整数型の配列）
 * @param value 入れようとしている値
 * @returns 合っていれば null、合っていなければ理由
 *
 * 型を確かめるのは、「整数型の変数に 2.5 が入っていた」のような、試験の擬似言語では起こらない状態を
 * 早めに知らせるためです（特に「÷」と「÷ … の商」の取り違えに気づけます）。
 */
export function checkType(type: TypeRef, value: PseudoValue): string | null {
  if (value === null) return null;
  if (type.shape === "scalar") {
    if (Array.isArray(value)) return `配列は入れられません（${type.text}の変数です）`;
    return checkScalar(type.base, value);
  }
  if (!Array.isArray(value)) return `${describeValue(value)} は入れられません（配列だけです）`;
  for (const element of value) {
    const inner: TypeRef =
      type.shape === "array2"
        ? { base: type.base, shape: "array", text: `${type.base}の配列` }
        : { base: type.base, shape: "scalar", text: type.base };
    const problem = checkType(inner, element);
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
