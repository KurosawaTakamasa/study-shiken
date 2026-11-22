/*
  ================================================================
  AnswerButtons：1問だけ解く画面の解答ボタン（「ア」「イ」…）
  ================================================================
  1問ずつモード（/single）と、今日のおすすめ問題（/daily）で使います。
  （もとは SingleScreen.tsx の中にあった部品を、2つの画面で使うために、ここへ移しました。2026-11-22）
  模擬試験・練習の解答画面のボタン（src/components/exam/）は、見直しチェックなど別の働きがあるので別の部品です。

  "use client" は付けていません。押したときの動き（onChoose）は、これを使う親の部品（"use client"）から渡すためです。
*/

import { CHOICES, type Choice } from "@/types/question";

/**
 * 解答ボタン（「ア」「イ」…を選択肢の数だけ並べる）。
 * 指でも押しやすいよう、1つを 56px 四方にしている（ガイドラインの最低 44px より大きめ）。
 *
 * @param props.optionCount 選択肢の数
 * @param props.chosen 選んでいる答え
 * @param props.disabled 押せないようにするか（採点のあと）
 * @param props.onChoose 押したときに呼ぶ関数
 * @param props.headingId 見出しの id（同じページに2つ置かないので、画面ごとに名前を分けるだけ）
 */
export function AnswerButtons({
  optionCount,
  chosen,
  disabled,
  onChoose,
  headingId = "single-answer-heading",
}: {
  optionCount: number;
  chosen: Choice | null;
  disabled: boolean;
  onChoose: (c: Choice) => void;
  headingId?: string;
}) {
  return (
    <section aria-labelledby={headingId} className="mb-4 rounded-lg border border-line bg-paper p-3 shadow-sm sm:p-4">
      <h2 id={headingId} className="mb-3 text-sm font-bold">
        解答
        <span className="ml-2 font-normal text-sub">（選択中：{chosen ?? "なし"}）</span>
      </h2>
      <div className="flex flex-wrap gap-2 sm:gap-3">
        {CHOICES.slice(0, optionCount).map((c) => (
          <button
            key={c}
            type="button"
            // aria-pressed ＝ 「押された状態か」を読み上げソフトに伝える属性
            aria-pressed={chosen === c}
            disabled={disabled}
            onClick={() => onChoose(c)}
            className={`h-14 min-w-14 rounded-md border-2 px-3 text-xl font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel disabled:cursor-default ${
              chosen === c
                ? "border-sel bg-sel text-white"
                : "border-line bg-white text-ink enabled:hover:border-sel enabled:hover:bg-[#f3f6fb]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
    </section>
  );
}
