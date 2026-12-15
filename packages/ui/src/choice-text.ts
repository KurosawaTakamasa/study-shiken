/*
  ================================================================
  選択肢の文の見た目（ふつうの文と、コードの選択肢）。2026-12-15（Python 3 実践試験の PY-4）
  ================================================================
  Python 3 実践試験には、選択肢そのものがコードの問題があります（問題の body の codeChoices: true。
  例：「print(x)」「case (0, x):」の4つから選ぶ）。この選択肢を、ほかの試験と同じ「ふつうの文」の見た目で出すと、
    - 文字の幅がそろわず、括弧・記号・空白の違いが見比べにくい
    - 言葉の途中で折り返すので、1行のコードが2行に割れて、別のコードのように見える
  ため、コードの選択肢だけ次の見た目にします（問題文のコードのかたまり CodeBlockView と同じ考え）。
    - font-mono … 等幅の文字（1文字の幅がそろう）
    - whitespace-pre … 折り返さない・空白をそのまま出す（字下げや空白の数もコードの一部なので）
    - overflow-x-auto … 長いコードは、その選択肢の中だけを横にスクロールする（スマホでページ全体が横にはみ出さない）
    - block max-w-full … 横の幅を親（選択肢の枠）に合わせる。これがないと、長い1行が枠を押し広げてしまう

  解答画面（packages/cert-ui の ExamRunner と、ここの cbt/CbtTools.tsx の AnnotatedChoice）・結果（ResultView）・1問ずつ（SingleView）の
  すべての「選択肢を出すところ」で、このファイルの値を使います（見た目が場所ごとにずれないように）。
*/

/** ふつうの選択肢の文（日本語の文。言葉の区切りで折り返し、長い英字は途中でも折る） */
export const CHOICE_TEXT_CLASS = "jp-text min-w-0 break-words";

/**
 * コードの選択肢の文（上の説明の4つ）。文字の大きさは問題文のコードのかたまり（CodeBlockView の 13px）とそろえる。
 * data-code-choice の印は、E2E のテストが「等幅で出ているか」を確かめるのに使う。
 */
export const CODE_CHOICE_TEXT_CLASS = "block max-w-full overflow-x-auto font-mono text-[13px] leading-relaxed whitespace-pre";

/**
 * 選択肢の文を包む外側の箱の class（記号の右に並ぶ部分）。
 * min-w-0 flex-1 ＝ 横に並べる箱（flex）の中で、中身が長くても箱の幅を超えて広がらないようにする（横のスクロールを中だけで起こすため）。
 *
 * @param code 選択肢がコードか（問題の codeChoices）
 * @returns class の文字
 */
export function choiceBoxClass(code: boolean | undefined): string {
  return code ? "min-w-0 flex-1" : CHOICE_TEXT_CLASS;
}
