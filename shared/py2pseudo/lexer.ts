/*
  ================================================================
  Python → 擬似言語の翻訳：字句解析（lexer）
  ================================================================
  Python のプログラムの文字の並びを、意味のある最小の単位「トークン（単語）」に分けます。
  例：  s += a[i]   →   [名前 s] [記号 +=] [名前 a] [記号 [] [名前 i] [記号 ]] [改行]

  ■ Python ならではの「字下げ」の扱い
    Python は、if や for の中身を、行の先頭の字下げ（空白の数）で表します。
    そこで、字下げが深くなったところに indent（字下げが始まった）、浅く戻ったところに dedent（字下げが終わった）
    という目印のトークンを入れます。こうすると、次の構文解析（parser.ts）は、擬似言語の
    「if 〜 endif」と同じように、「indent 〜 dedent」の間を中身として読めばよくなります。
    （Python 自身も、同じやり方でプログラムを読んでいます）

  ■ ここで「訳せない」と決めるもの
    ・f 文字列（f"…"）、バイト列（b"…"）
    ・文字列の中の \n などの特別な文字（擬似言語の文字列には、改行などを書く決まりがないため）
    ・1e5 や 0x1F のような数の書き方
    ・英字以外で始まる名前（擬似言語の名前は、半角の英字で始める決まりのため）
*/

import { fail } from "./errors";

/**
 * トークンの種類
 *   name    … 名前（変数・関数の名前と、if・def などの予約語。予約語かどうかは構文解析で見分ける）
 *   num     … 数（例：10、2.5）
 *   str     … 文字列（text は、引用符を外して、\\ などを元の文字に直した中身）
 *   op      … 記号（+、==、(、: など）
 *   newline … 文の終わり
 *   indent  … 字下げが1段深くなった
 *   dedent  … 字下げが1段浅くなった
 *   eof     … プログラムの終わり（end of file）
 */
export type PyTokenKind = "name" | "num" | "str" | "op" | "newline" | "indent" | "dedent" | "eof";

/** トークン1つ */
export type PyToken = {
  kind: PyTokenKind;
  text: string;
  /** 行番号（1 から） */
  line: number;
};

/** 記号の表。長いものから順に試す（「**=」を「**」と「=」に切らないため） */
const OPERATORS = [
  "**=",
  "//=",
  ">>=",
  "<<=",
  "...",
  "**",
  "//",
  "==",
  "!=",
  "<=",
  ">=",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "&=",
  "|=",
  "^=",
  "->",
  ":=",
  "<<",
  ">>",
  "+",
  "-",
  "*",
  "/",
  "%",
  "<",
  ">",
  "=",
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  ",",
  ":",
  ".",
  ";",
  "@",
  "&",
  "|",
  "^",
  "~",
];

/** 半角の英字か「_」か（名前の1文字目に使える文字か） */
function isNameStart(ch: string): boolean {
  return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";
}

/** 半角の数字か */
function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

/**
 * Python のプログラムをトークンの並びに分ける。
 *
 * @param source Python のプログラム（利用者が書いた文字列）
 * @returns トークンの並び。最後は必ず eof
 * 分けられない書き方があれば TranslateFailure を投げます（入口の translatePython が受け止めます）。
 */
export function tokenizePython(source: string): PyToken[] {
  // Windows の改行（\r\n）や古い Mac の改行（\r）を、\n にそろえておく
  const src = source.replace(/\r\n?/g, "\n");
  const tokens: PyToken[] = [];
  const indents = [0]; // いま開いている字下げの深さ（外側から順）。スタック（後に入れたものから取り出す入れ物）として使う
  let pos = 0;
  let line = 1;
  let depth = 0; // 開いたままのかっこ ( [ { の数。かっこの中の改行は、文の終わりにしない（Python の決まり）
  let atLineStart = true;

  const push = (kind: PyTokenKind, text: string, tokenLine = line) => {
    tokens.push({ kind, text, line: tokenLine });
  };

  while (pos < src.length) {
    // --- 行の先頭：字下げを測って、indent・dedent を入れる ---
    if (atLineStart && depth === 0) {
      let width = 0;
      let p = pos;
      while (p < src.length && (src[p] === " " || src[p] === "\t")) {
        // タブは、次の 8 の倍数の桁まで進める（Python と同じ数え方）
        width = src[p] === "\t" ? width + 8 - (width % 8) : width + 1;
        p += 1;
      }
      // 空行と、注釈（#）だけの行は、字下げを数えない（Python の決まり）
      if (p >= src.length) {
        pos = p;
        break;
      }
      if (src[p] === "\n") {
        pos = p + 1;
        line += 1;
        continue;
      }
      if (src[p] === "#") {
        while (p < src.length && src[p] !== "\n") p += 1;
        pos = p;
        continue;
      }
      pos = p;
      atLineStart = false;
      const top = indents[indents.length - 1];
      if (width > top) {
        indents.push(width);
        push("indent", "");
      } else if (width < top) {
        while (width < indents[indents.length - 1]) {
          indents.pop();
          push("dedent", "");
        }
        if (width !== indents[indents.length - 1]) {
          fail(line, "字下げの深さが、前の行とそろっていません（同じ中身の行は、同じ深さに字下げします）");
        }
      }
      continue;
    }

    const ch = src[pos];

    // --- 改行 ---
    if (ch === "\n") {
      if (depth === 0) {
        const last = tokens[tokens.length - 1];
        if (last && last.kind !== "newline") push("newline", "");
        atLineStart = true;
      }
      pos += 1;
      line += 1;
      continue;
    }

    // --- 空白と注釈は読み飛ばす ---
    if (ch === " " || ch === "\t") {
      pos += 1;
      continue;
    }
    if (ch === "#") {
      while (pos < src.length && src[pos] !== "\n") pos += 1;
      continue;
    }

    // --- 行の終わりの「\」：次の行に続く（2行を1行として読む） ---
    if (ch === "\\" && src[pos + 1] === "\n") {
      pos += 2;
      line += 1;
      continue;
    }

    // --- 名前（と、文字列の前に付く r・f・b などの記号） ---
    if (isNameStart(ch)) {
      let end = pos;
      while (end < src.length && (isNameStart(src[end]) || isDigit(src[end]))) end += 1;
      const word = src.slice(pos, end);
      if ((src[end] === '"' || src[end] === "'") && /^[rRbBuUfF]{1,2}$/.test(word)) {
        const lower = word.toLowerCase();
        if (lower.includes("f")) {
          fail(line, "f 文字列（f\"…\"）は訳せません（文字列は + でつなぎ、数は str(x) で文字列にしてください）");
        }
        if (lower.includes("b")) fail(line, "バイト列（b\"…\"）は訳せません");
        pos = readString(end, lower.includes("r"));
        continue;
      }
      if (end < src.length && src.charCodeAt(end) > 127 && /\S/.test(src[end])) {
        fail(line, `名前「${word}${src[end]}…」は訳せません（擬似言語の名前は、半角の英字・数字・_ だけで書きます）`);
      }
      push("name", word);
      pos = end;
      continue;
    }

    // --- 数 ---
    if (isDigit(ch) || (ch === "." && isDigit(src[pos + 1] ?? ""))) {
      if (ch === ".") fail(line, "「.5」のような数の書き方は訳せません（「0.5」と書いてください）");
      let end = pos;
      while (end < src.length && isDigit(src[end])) end += 1;
      if (src[end] === "." && isDigit(src[end + 1] ?? "")) {
        end += 1;
        while (end < src.length && isDigit(src[end])) end += 1;
      } else if (src[end] === ".") {
        fail(line, `「${src.slice(pos, end + 1)}」のような数の書き方は訳せません（「${src.slice(pos, end)}.0」と書いてください）`);
      }
      if (end < src.length && (isNameStart(src[end]) || isDigit(src[end]))) {
        fail(line, "この数の書き方（1e5、0x1F、1_000 など）は訳せません（ふつうの10進数で書いてください）");
      }
      if (/^0\d/.test(src.slice(pos, end))) fail(line, "0 で始まる数（例：007）は訳せません");
      push("num", src.slice(pos, end));
      pos = end;
      continue;
    }

    // --- 文字列 ---
    if (ch === '"' || ch === "'") {
      pos = readString(pos, false);
      continue;
    }

    // --- 記号 ---
    const op = OPERATORS.find((o) => src.startsWith(o, pos));
    if (op) {
      if (op === "(" || op === "[" || op === "{") depth += 1;
      if ((op === ")" || op === "]" || op === "}") && depth > 0) depth -= 1;
      push("op", op);
      pos += op.length;
      continue;
    }

    fail(line, `「${ch}」という文字は、ここでは訳せません（名前は半角の英字で始め、記号は半角で書きます）`);
  }

  // 最後の行のあとに、文の終わりと、開いたままの字下げを閉じる目印を入れる
  const last = tokens[tokens.length - 1];
  if (last && last.kind !== "newline") push("newline", "");
  while (indents.length > 1) {
    indents.pop();
    push("dedent", "");
  }
  push("eof", "");
  return tokens;

  /**
   * 文字列を1つ読んで、トークンにする（tokenizePython の中だけで使う関数）。
   *
   * @param start 引用符（" か '）の位置
   * @param raw r"…"（\ を特別な文字として扱わない書き方）なら true
   * @returns 文字列の次の位置
   */
  function readString(start: number, raw: boolean): number {
    const quote = src[start];
    const triple = src.startsWith(quote.repeat(3), start);
    const startLine = line;
    let p = start + (triple ? 3 : 1);
    let text = "";
    for (;;) {
      if (p >= src.length) fail(startLine, "文字列を閉じる引用符がありません");
      const c = src[p];
      if (triple ? src.startsWith(quote.repeat(3), p) : c === quote) {
        p += triple ? 3 : 1;
        break;
      }
      if (c === "\n") {
        if (!triple) fail(startLine, "文字列を閉じる引用符がありません（文字列は1行の中で閉じます）");
        line += 1;
        text += c;
        p += 1;
        continue;
      }
      if (c === "\\" && !raw) {
        const e = src[p + 1] ?? "";
        // \\ と \' と \" だけは、ふつうの文字に直せる。\n（改行）や \t（タブ）は、擬似言語の文字列に書けない
        if (e === "\\" || e === "'" || e === '"') {
          text += e;
          p += 2;
          continue;
        }
        fail(line, `文字列の中の「\\${e}」は訳せません（擬似言語の文字列には、改行やタブなどの特別な文字を書けません）`);
      }
      text += c;
      p += 1;
    }
    // 三重引用符の文字列（"""…"""）は、関数の説明（docstring）によく使われるので、改行を含んでいても、ここでは読む。
    // 説明として置かれただけなら訳さずに飛ばし、値として使われたら、書き出すとき（emitter.ts）に改行を確かめる
    tokens.push({ kind: "str", text, line: startLine });
    return p;
  }
}
