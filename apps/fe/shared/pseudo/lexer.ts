/*
  ================================================================
  擬似言語の実行エンジン：字句解析（lexer）
  ================================================================
  字句解析とは、プログラムの文字の並びを、意味のある最小の単位「トークン（単語）」に分ける処理です。
  例：  cnt ← cnt + 1   →   [名前 cnt] [記号 ←] [名前 cnt] [記号 +] [数 1] [改行]

  先に単語に分けておくと、次の構文解析（parser.ts）は「文字」ではなく「単語」の並びだけを見ればよくなり、
  空白・注釈・全角と半角の違いを気にせずに済みます。

  ■ このファイルが吸収する「書き方の揺れ」（根拠は問題プール content/questions/body の実例）
    ・引き算の記号は「−」（U+2212。問題プールはすべてこれ）のほか、「－」（全角）と「-」（半角）も同じ扱い
    ・等号は「=」と「＝」（alg-0113 に全角の実例）、不等号は「≦ ≧ ≠」のほか「<= >= != ≤ ≥ ＜ ＞」も同じ扱い
    ・掛け算・割り算は「× ÷」のほか、キーボードで打ちやすい「* /」も同じ扱い
    ・区切りは「,」のほか「，」（全角。出力の文「p.x，p.y をこの順に出力する」に実例）
    ・かっこは「( )」のほか、全角の「（ ）」も同じ扱い（2026-12-13 に追加。日本語入力のまま打った「if （x > 0）」や、
      クラスの継承の「クラス: Dog（Animal を継承）」を読めるようにするため）
    ・注釈は2通り。「//」から行末までと、「/*」で始めて「*」「/」の2文字で閉じる形（IPA の記述形式。問題プールにも両方ある）
  記号は、ここで代表の1つ（例：「−」「－」「-」→ "-"）にそろえてからトークンにします。

  ■ 日本語の語句
    問題プールのプログラムには、「dataの要素数」「x が y と等しい」「stの末尾 に x を追加する」のように
    日本語で書く部分があります。使われる語句は決まっているので、表（JP_WORDS）に並べておき、
    いちばん長く一致するものを1つのトークンにします（「文字列型」を「文字」「列」「型」と切らないため）。
*/

import { fail } from "./errors";

/**
 * トークンの種類
 *   num     … 数（例：10、2.5）
 *   str     … 文字列（"〜" で囲んだもの）
 *   ident   … 名前（変数・手続・関数・クラスの名前。英字で始まる）
 *   kw      … 英語の予約語（if、while、and、true など。KEYWORDS の表にあるもの）
 *   jp      … 日本語の語句（整数型、の、要素数、を出力する の「出力する」など。JP_WORDS の表にあるもの）
 *   sym     … 記号（←、+、(、[ など）
 *   newline … 改行（文の終わりの目印）
 *   eof     … プログラムの終わり（end of file）
 */
export type TokenKind = "num" | "str" | "ident" | "kw" | "jp" | "sym" | "newline" | "eof";

/** トークン1つ */
export type Token = {
  kind: TokenKind;
  /** 中身。記号は代表の形にそろえたもの、文字列は " を除いた中身、数はもとの表記 */
  text: string;
  /** 行番号（1 から） */
  line: number;
  /** 桁（1 から）。行の先頭のトークンなら、字下げの深さ＋1 になる（手続の中身の範囲を決めるのに使う） */
  column: number;
};

/** 英語の予約語（変数名には使えない） */
const KEYWORDS = new Set([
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

/**
 * 日本語の語句の表。
 * 「長いものを先に」試すために、下で文字数の多い順に並べ替えて使います。
 * 根拠：問題プールの本文のプログラムに出てくる語句です（「より小さい」「以上」「以下」は、
 * 実例のある「より大きい」と対になる語として、「クラス」は、クラスを宣言する書き方のために足しています）。
 */
const JP_WORDS = [
  // 型
  "整数型",
  "実数型",
  "文字型",
  "文字列型",
  "論理型",
  // クラスの名前のあとに付ける「型」（alg-0226「Visitor型の配列」。「Visitorの配列」と同じ意味。2026-12-13 に追加）
  "型",
  "配列",
  "二次元配列",
  "大域",
  // クラスの宣言「クラス: 名前」（このアプリで決めた書き方。parser.ts の parseClass を参照）
  "クラス",
  // クラスの継承「クラス: Dog（Animal を継承）」（2026-12-13 に追加。「継承する」と書いてもよい。parser.ts の parseClass を参照）
  "継承する",
  "継承",
  // 値
  "未定義の値",
  "未定義でない",
  "未定義",
  // 配列・文字列についての問い合わせ
  "要素数",
  "行数",
  "列数",
  "文字数",
  "文字目",
  "文字",
  // 助詞など
  "の",
  "を",
  "が",
  "と",
  "に",
  "から",
  "まで",
  // for の制御記述
  "ずつ増やす",
  "ずつ減らす",
  // 比較
  "等しくない",
  "等しい",
  "より大きい",
  "より小さい",
  "以上",
  "以下",
  "同じ要素を参照している",
  "異なる要素を参照している",
  // 「要素」を「インスタンス」と書いた形（alg-0194「x.members[i] と s が同じインスタンスを参照している」。2026-12-13 に追加）
  "同じインスタンスを参照している",
  "異なるインスタンスを参照している",
  // 計算（「a ÷ b の商」と、対になる「a ÷ b の余り」。余りは 2026-11-21 に追加）
  "商",
  "余り",
  // 累乗「2 の n 乗」（alg-0232。2026-12-13 に追加。parser.ts の parsePostfix を参照）
  "乗",
  // 配列の初期値（{n個の 0}、{n行m列の 0}）
  "個",
  "行",
  "列",
  // 出力
  "値",
  "戻り値",
  "この順に",
  "コンマ区切りで",
  "続けて",
  "連結して",
  "出力する",
  // 「空白を出力する」「改行を出力する」（alg-0252 の山の形。2026-12-13 に追加。parser.ts の parseSimpleStatement を参照）
  "空白",
  "改行",
  // 配列の要素を1つずつ出力する「tmp の全ての要素を出力する」（alg-0187。「すべて」とひらがなで書いてもよい。2026-12-13 に追加）
  "全て",
  "すべて",
  // 文字列をつなげた値「r の末尾に w と " " をこの順に連結した文字列」（alg-0262。2026-12-13 に追加）
  "連結した",
  "文字列",
  // 2つの値の入れ替え「a[1] と a[2] の値を入れ替える」（2026-11-21 に追加。parser.ts の tryParseSwap を参照）
  "入れ替える",
  // 配列の末尾・先頭の操作
  "末尾",
  "先頭",
  "要素",
  "追加する",
  "削除する",
  // 繰返しの中断（「繰り返し」と送り仮名を付けた書き方も受け付ける）
  "繰返し処理を終了する",
  "繰り返し処理を終了する",
].sort((a, b) => b.length - a.length);

/**
 * 記号の表：[プログラムに書かれる形, そろえた後の代表の形]。
 * 2文字の記号（<=、<< など）を1文字の記号（<）より先に試すので、長いものを前に並べています。
 */
const SYMBOLS: [string, string][] = [
  ["<<", "<<"],
  [">>", ">>"],
  ["<=", "≦"],
  [">=", "≧"],
  ["!=", "≠"],
  ["←", "←"],
  ["(", "("],
  [")", ")"],
  // 全角のかっこ（2026-12-13 に追加）。代表の形は半角にそろえるので、構文解析から見ると半角のかっこと区別がない
  ["（", "("],
  ["）", ")"],
  ["[", "["],
  ["]", "]"],
  ["{", "{"],
  ["}", "}"],
  [",", ","],
  ["，", ","],
  [":", ":"],
  ["：", ":"],
  [".", "."],
  ["+", "+"],
  ["＋", "+"],
  ["−", "-"],
  ["－", "-"],
  ["-", "-"],
  ["×", "×"],
  ["*", "×"],
  ["÷", "÷"],
  ["/", "÷"],
  ["=", "="],
  ["＝", "="],
  ["≠", "≠"],
  ["≦", "≦"],
  ["≤", "≦"],
  ["≧", "≧"],
  ["≥", "≧"],
  ["<", "<"],
  ["＜", "<"],
  [">", ">"],
  ["＞", ">"],
  ["∧", "∧"],
  ["∨", "∨"],
  ["○", "○"],
];

/** 英字か「_」か（名前の1文字目に使える文字か） */
function isIdentStart(ch: string): boolean {
  return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";
}

/** 半角の数字か */
function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

/**
 * プログラムの文字列をトークンの並びに分ける。
 *
 * @param source 擬似言語のプログラム（利用者が書いた文字列）
 * @returns トークンの並び。最後は必ず eof。文の終わりには newline が入る
 *          （かっこ ( [ { の中の改行は、文の途中とみなして newline にしない。
 *            問題プールに、配列の初期値 {…} を2行に分けて書く実例があるため：alg-0144）
 * 文字列が閉じていないなど、単語に分けられないときは PseudoFailure（kind: "syntax"）を投げます。
 */
export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0; // いま見ている文字の位置（0 から）
  let line = 1; // いまの行番号
  let lineStart = 0; // いまの行の先頭の位置（桁を計算するため）
  let depth = 0; // 開いたままのかっこ ( [ { の数。0 より大きい間は、改行を文の終わりにしない

  /** トークンを1つ追加する */
  const push = (kind: TokenKind, text: string, start: number, tokenLine: number, tokenLineStart: number) => {
    tokens.push({ kind, text, line: tokenLine, column: start - tokenLineStart + 1 });
  };

  /** 改行のトークンを追加する（同じ改行を続けて入れない。空行が続いても newline は1つで足りるため） */
  const pushNewline = () => {
    const last = tokens[tokens.length - 1];
    if (last && last.kind !== "newline") {
      tokens.push({ kind: "newline", text: "\n", line, column: pos - lineStart + 1 });
    }
  };

  while (pos < source.length) {
    const ch = source[pos];

    // 改行（Windows の改行 \r\n は、\r を空白として読み飛ばし、\n で数える）
    if (ch === "\n") {
      if (depth === 0) pushNewline();
      pos += 1;
      line += 1;
      lineStart = pos;
      continue;
    }

    // 空白（半角・タブ・全角の空白 U+3000・改行の前の \r）は読み飛ばす
    if (ch === " " || ch === "\t" || ch === "\r" || ch === "　") {
      pos += 1;
      continue;
    }

    // 注釈：// から行末まで
    if (source.startsWith("//", pos)) {
      while (pos < source.length && source[pos] !== "\n") pos += 1;
      continue;
    }

    // 注釈：/* から */ まで（複数行にまたがってもよい）
    if (source.startsWith("/*", pos)) {
      const startLine = line;
      const end = source.indexOf("*/", pos + 2);
      if (end < 0) fail("syntax", startLine, "注釈「/*」を閉じる「*/」がありません", pos - lineStart + 1);
      // 注釈の中の改行も、行番号として数える
      for (let i = pos; i < end; i += 1) {
        if (source[i] === "\n") {
          line += 1;
          lineStart = i + 1;
        }
      }
      pos = end + 2;
      continue;
    }

    // 文字列："〜"（同じ行の中で閉じる）
    if (ch === '"') {
      const end = source.indexOf('"', pos + 1);
      const lineEnd = source.indexOf("\n", pos);
      if (end < 0 || (lineEnd >= 0 && end > lineEnd)) {
        fail("syntax", line, '文字列を閉じる「"」がありません', pos - lineStart + 1);
      }
      push("str", source.slice(pos + 1, end), pos, line, lineStart);
      pos = end + 1;
      continue;
    }

    // 数：10、2.5（「.」の次が数字のときだけ小数とみなす。p.x のようなメンバの「.」と区別するため）
    if (isDigit(ch)) {
      let end = pos;
      while (end < source.length && isDigit(source[end])) end += 1;
      if (source[end] === "." && isDigit(source[end + 1] ?? "")) {
        end += 1;
        while (end < source.length && isDigit(source[end])) end += 1;
      }
      push("num", source.slice(pos, end), pos, line, lineStart);
      pos = end;
      continue;
    }

    // 名前・英語の予約語：英字か _ で始まり、英字・数字・_ が続く
    if (isIdentStart(ch)) {
      let end = pos;
      while (end < source.length && (isIdentStart(source[end]) || isDigit(source[end]))) end += 1;
      const word = source.slice(pos, end);
      push(KEYWORDS.has(word) ? "kw" : "ident", word, pos, line, lineStart);
      pos = end;
      continue;
    }

    // 記号（2文字のものを先に試す）
    const symbol = SYMBOLS.find(([written]) => source.startsWith(written, pos));
    if (symbol) {
      const [written, canonical] = symbol;
      if (canonical === "(" || canonical === "[" || canonical === "{") depth += 1;
      if ((canonical === ")" || canonical === "]" || canonical === "}") && depth > 0) depth -= 1;
      push("sym", canonical, pos, line, lineStart);
      pos += written.length;
      continue;
    }

    // 日本語の語句（長いものから順に試す）
    const word = JP_WORDS.find((w) => source.startsWith(w, pos));
    if (word) {
      push("jp", word, pos, line, lineStart);
      pos += word.length;
      continue;
    }

    // ここまでのどれでもない文字
    if (ch === "…") {
      fail(
        "syntax",
        line,
        "「…」で途中を省く書き方は実行できません。省かずに1つずつ書くか、for で繰り返してください",
        pos - lineStart + 1,
      );
    }
    // 分からない文字が続いているところを、まとめてメッセージに出す（空白か、分かる記号の手前まで）
    let end = pos + 1;
    while (
      end < source.length &&
      !" \t\r\n　".includes(source[end]) &&
      !isIdentStart(source[end]) &&
      !isDigit(source[end]) &&
      !SYMBOLS.some(([written]) => source.startsWith(written, end)) &&
      !JP_WORDS.some((w) => source.startsWith(w, end))
    ) {
      end += 1;
    }
    fail(
      "syntax",
      line,
      `「${source.slice(pos, end)}」という書き方は分かりません（変数や手続の名前は、半角の英字で始めてください）`,
      pos - lineStart + 1,
    );
  }

  if (depth === 0) pushNewline();
  tokens.push({ kind: "eof", text: "", line, column: pos - lineStart + 1 });
  return tokens;
}
