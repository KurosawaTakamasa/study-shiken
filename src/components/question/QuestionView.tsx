/*
  ================================================================
  QuestionView：問題1問分の本文を表示する部品
  ================================================================
  問題本文（QuestionBody）の部品を、上から順に BlockView で表示します。
  M1 の解答画面や、開発用のプレビュー画面（/preview）で使います。

  受け取るのは本文（QuestionBody）だけで、正解・解説（QuestionKey）は受け取りません。
  解答画面では、この部品にうっかり正解を渡してしまわないように、型の上でも分けています。
*/

import type { QuestionBody } from "@/types/question";

import { BlockView } from "./BlockView";
import styles from "./question.module.css";

/**
 * 問題1問分の本文を表示する。
 *
 * @param props.question 問題本文
 * @param props.number 問題番号（「問1」の 1）。省略したら番号を付けない
 * @param props.fontScale 文字の大きさの倍率（%）。100 が標準。解答画面の文字サイズのスライダーで変える
 */
export function QuestionView({
  question,
  number,
  fontScale = 100,
}: {
  question: QuestionBody;
  number?: number;
  fontScale?: number;
}) {
  return (
    /*
      一番外側の文字の大きさを fontScale（%）にします。
      中の部品は em（親の文字の大きさに対する倍率）で大きさを決めているので、
      ここを変えるだけで、問題文全体が同じ比率で大きく・小さくなります。
    */
    <div className={styles.content} style={{ fontSize: `${fontScale}%` }}>
      {question.blocks.map((block, i) => (
        <BlockView key={i} block={block} questionNo={number} />
      ))}
    </div>
  );
}
