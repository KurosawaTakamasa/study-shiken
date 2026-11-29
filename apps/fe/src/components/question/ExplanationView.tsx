/*
  ================================================================
  ExplanationView：正解と解説を表示する部品
  ================================================================
  正解・出題のねらい・解説・選択肢ごとの解説（正解の行を強調）を表示します。
  学校用アプリ（2026_ymg_fe/index.html の explHtml 関数）と同じ並びです。
  M11 から、トレース表（traceTable）がある問題は、解説と選択肢ごとの解説の間に表で表示します。

  正解・解説（QuestionKey）は、採点が終わって「見てよい」と分かってから
  サーバーが渡すものです（CLAUDE.md の「絶対に守るルール」1）。
  この部品を、提出前の解答画面で使ってはいけません。
  今は開発用のプレビュー画面（/preview）で使い、M1 で結果画面でも使います。
*/

import { traceTableToBlock } from "@/lib/trace-table";
import type { QuestionKey } from "@/types/question";

import { BlockView } from "./BlockView";
import { InlineText } from "./InlineText";
import styles from "./question.module.css";

/**
 * 正解と解説を表示する。
 *
 * @param props.questionKey 正解・解説のデータ
 *   （名前を key にしないのは、key が React で特別な意味を持つ名前で、部品に渡せないため）
 * @param props.fontScale 文字の大きさの倍率（%）。100 が標準
 * @param props.headingLevel 「出題のねらい」などの見出しを h3 と h4 のどちらで出すか。省略したら h4
 *
 * ■ headingLevel を選べるようにした理由（2026-11-29 SEO の点検）
 *   見出し（h1〜h6）は、本の章・節のように、1段ずつ下がるのが正しい形です（h2 の次にいきなり h4 にしない）。
 *   検索エンジンや読み上げソフトは、この段の並びでページの組み立てを読み取ります。
 *   結果の画面のように、解説が h3 の下に入るところは h4 のまま、
 *   今日の1問のページ（/q/<問題ID>）のように h2 のすぐ下に入るところは h3 にします。見た目は同じです（question.module.css）。
 */
export function ExplanationView({
  questionKey,
  fontScale = 100,
  headingLevel = 4,
}: {
  questionKey: QuestionKey;
  fontScale?: number;
  headingLevel?: 3 | 4;
}) {
  const { answer, aim, expl, choiceNotes, traceTable } = questionKey; // 分割代入＝オブジェクトの項目を、同じ名前の変数に取り出す書き方
  // Heading は "h3" か "h4" という文字。<Heading> と書くと、そのタグになる（BlockView と同じ）
  const Heading = `h${headingLevel}` as const;

  return (
    <div className={styles.expl} style={{ fontSize: `${fontScale}%` }}>
      <p>
        正解：<b>{answer}</b>
      </p>

      <Heading>出題のねらい</Heading>
      <p>
        <InlineText text={aim} />
      </p>

      {expl.map((block, i) => (
        <BlockView key={i} block={block} headingLevel={headingLevel} />
      ))}

      {/*
        トレース表（M11）。アルゴリズムの問題の多くに付いています。
        解説の文を読んだあとに、変数の値の移り変わりを表で確かめられるよう、
        解説の後ろ・選択肢ごとの解説の前に置きます。
        traceTable がない問題（セキュリティの問題など）では、見出しごと出しません。
      */}
      {traceTable && (
        <section aria-label="トレース表" data-trace-table>
          <Heading>トレース表</Heading>
          <BlockView block={traceTableToBlock(traceTable)} />
        </section>
      )}

      <Heading>選択肢ごとの解説</Heading>
      <table className={styles.notes}>
        <tbody>
          {choiceNotes.map(([choice, note]) => (
            // 正解の行は、背景色に加えて「（正解）」の文字でも区別する（色が見分けにくい人のため）
            <tr key={choice} className={choice === answer ? styles.right : undefined}>
              <td>
                {choice}
                {choice === answer && "（正解）"}
              </td>
              <td>
                <InlineText text={note} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
