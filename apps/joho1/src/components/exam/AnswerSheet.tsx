"use client";
/*
  ================================================================
  AnswerSheet：マークの解答欄（1問分）
  ================================================================
  本番の共通テストは紙のマークシートで、空欄（ア・イ…）ごとに、解答群の番号（⓪①②…）か数字（0〜9）を
  1つ塗ります（docs/spec/12-joho1.md 6-2）。この部品は、その形を画面で再現します。

    - 1行が空欄1つ。左に空欄の記号、右に塗る丸（解答群なら ⓪〜、数値なら 0〜9）
    - 丸を押すと塗る。同じ丸をもう一度押すと消す（本番の消しゴムのかわり）
    - 塗った丸は、色だけでなく、白い文字で反転させて示す（色の見分けにくい人にも分かるように）

  "use client" ＝ ブラウザで動く部品の印。押したときの動き（onChange）を持つため。
  解答（どの丸を塗ったか）は、親の部品（ExamRunner）が持ちます。ここは表示と、押したことを知らせるだけです。
*/

import { CHOICE_LABELS, type BlankAnswers, type Block, type PublicQuestion } from "@study-shiken/joho1-core/types";

/** 数値の空欄で選べる数字 */
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * 解答群の id → 選択肢の数（丸をいくつ並べるか）を作る。
 *
 * @param blocks 問題文の部品
 */
function groupSizes(blocks: Block[]): Map<string, number> {
  return new Map(blocks.flatMap((b) => (b.t === "group" ? [[b.id, b.choices.length] as const] : [])));
}

/**
 * 解答欄。
 *
 * @param props.question 今の問題
 * @param props.answers この問題の空欄への解答
 * @param props.onChange 丸を押したとき（次の解答を渡す）
 * @param props.disabled 押せなくするか（採点中など）
 */
export function AnswerSheet({
  question,
  answers,
  onChange,
  disabled = false,
}: {
  question: PublicQuestion;
  answers: BlankAnswers;
  onChange: (next: BlankAnswers) => void;
  disabled?: boolean;
}) {
  const sizes = groupSizes(question.blocks);

  /** 丸を押したとき：塗っていなければ塗り、塗っていれば消す */
  function toggle(blankId: string, value: string) {
    const next = { ...answers };
    if (next[blankId] === value) delete next[blankId];
    else next[blankId] = value;
    onChange(next);
  }

  return (
    <div className="rounded-lg border-2 border-navy/50 bg-paper p-3" data-testid="answer-sheet">
      <p className="mb-2 text-sm font-bold text-navy">解答欄</p>
      <ol className="space-y-2">
        {question.blanks.map((blank) => {
          const values = blank.type === "digit" ? DIGITS : Array.from({ length: sizes.get(blank.group) ?? 0 }, (_, i) => String(i));
          const picked = answers[blank.id];
          return (
            <li key={blank.id} className="flex items-start gap-2" data-testid={`sheet-row-${blank.id}`}>
              <span
                className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center border-2 border-ink font-bold"
                aria-hidden="true"
              >
                {blank.id}
              </span>
              {/* role="group" ＝ この丸の集まりが1つの空欄の解答だと、読み上げソフトに伝える */}
              <div role="group" aria-label={`空欄 ${blank.id}`} className="flex flex-wrap gap-1">
                {values.map((v) => {
                  const on = picked === v;
                  const label = blank.type === "digit" ? v : CHOICE_LABELS[Number(v)];
                  return (
                    <button
                      key={v}
                      type="button"
                      disabled={disabled}
                      aria-pressed={on}
                      aria-label={`${blank.id} に ${label} をマーク`}
                      onClick={() => toggle(blank.id, v)}
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-full border-2 text-base font-bold tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                        on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-navy"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
