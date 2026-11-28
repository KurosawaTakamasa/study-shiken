/*
  ================================================================
  問題文の中の「書き方の約束」を、表示用の部品に分ける関数
  ================================================================
  問題文の文字列には、次の書き方が混ざっています。
    {{a}}    … 「a」と書かれた空欄の枠（{{}} は文字のない空欄）
    **語句** … 太字

  学校用アプリでは、文字列を HTML に置き換えて innerHTML で表示していました。
  この方法は、文字列に <script> などが混ざると、そのまま実行されてしまう危険があります。
  そこで新しいアプリでは、文字列を「ふつうの文字・空欄・太字」の部品の配列に分け、
  React の部品（InlineText）で組み立てます。React は文字を必ず「文字として」表示する
  （< や > を HTML として解釈しない）ので、安全に表示できます。

  画面の部品から切り離した純粋な関数なので、inline-text.test.ts で単体テストしています。
*/

/** 分けたあとの1つ分 */
export type InlineSegment =
  | { kind: "text"; text: string } //                  ふつうの文字
  | { kind: "blank"; label: string } //                空欄（label は枠の中の文字。名前がなければ ""）
  | { kind: "bold"; children: InlineSegment[] }; //   太字（中に空欄を含むこともあるので、さらに分けたものを持つ）

/*
  空欄か太字のどちらかに一致する正規表現です。
    \{\{([^{}\s,]{0,4})\}\} … 空欄。( ) の中が空欄の名前（shared/question-blocks.ts と同じ決まり）
    \*\*(.+?)\*\*           … 太字。「.+?」は「1文字以上、できるだけ短く」の意味で、
                               「**A** と **B**」を1つの太字にまとめてしまわないようにしている
    g                       … 文字列の中のすべての一致を順に探す
*/
const INLINE_PATTERN = /\{\{([^{}\s,]{0,4})\}\}|\*\*(.+?)\*\*/g;

/**
 * 文字列を、ふつうの文字・空欄・太字の部品の配列に分ける。
 * 例："x ← {{a}} と **大事**" → [文字"x ← ", 空欄"a", 文字" と ", 太字[文字"大事"]]
 *
 * @param text 問題文などの文字列
 * @returns 部品の配列
 */
export function parseInline(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let last = 0; // まだ部品にしていない文字の、始まりの位置

  for (const m of text.matchAll(INLINE_PATTERN)) {
    const start = m.index; // 一致した場所の始まりの位置
    // 一致した場所より前の、ふつうの文字
    if (start > last) segments.push({ kind: "text", text: text.slice(last, start) });

    if (m[1] !== undefined) {
      // 1つ目の ( ) に一致した → 空欄
      segments.push({ kind: "blank", label: m[1] });
    } else {
      // 2つ目の ( ) に一致した → 太字。中に空欄があるかもしれないので、もう一度分ける
      segments.push({ kind: "bold", children: parseInline(m[2]) });
    }
    last = start + m[0].length;
  }

  // 最後の一致より後ろの、ふつうの文字
  if (last < text.length) segments.push({ kind: "text", text: text.slice(last) });
  return segments;
}
