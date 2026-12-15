/*
  ChoiceText：選択肢の文を1つ出す部品（2026-12-15。Python 3 実践試験の PY-4）
  ふつうの選択肢は今までどおりの文、コードの選択肢（問題の codeChoices）は等幅・折り返さず・その中だけ横にスクロールで出します。
  見た目の決まりと理由は packages/ui/src/choice-text.ts（解答画面のマーカーを引ける選択肢 AnnotatedChoice と同じ値を使う）。
  文字は React に書き出してもらうだけで、HTML として流し込みません（dangerouslySetInnerHTML は使わない）。
*/
import { choiceBoxClass, CODE_CHOICE_TEXT_CLASS } from "@study-shiken/ui/choice-text";
import type { ReactNode } from "react";

/**
 * 選択肢の文を出す。
 *
 * @param props.text 選択肢の文
 * @param props.code 選択肢がコードか（問題の codeChoices が true）
 * @param props.children 文の後ろに足すもの（「（正解）」の印など。コードの横スクロールの外に出す）
 */
export function ChoiceText({ text, code = false, children }: { text: string; code?: boolean; children?: ReactNode }) {
  return (
    <span className={choiceBoxClass(code)}>
      {code ? (
        // <code> ＝ 「これはコード」という意味の HTML の要素。data-code-choice は E2E のテストが探す印
        <code className={CODE_CHOICE_TEXT_CLASS} data-code-choice="">
          {text}
        </code>
      ) : (
        text
      )}
      {children}
    </span>
  );
}
