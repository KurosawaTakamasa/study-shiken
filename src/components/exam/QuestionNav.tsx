/*
  ================================================================
  QuestionNav：問題番号の一覧（解答状況）
  ================================================================
  問題ごとに「未解答・解答済み・見直しチェックつき・解答中」が分かるように表示し、
  番号を押すとその問題へ移動します（docs/spec/03-features.md 2-2）。

  本番の CBT の「解答状況」の一覧と同じく、番号のマスを並べ、凡例（記号の意味の説明）を添えます。
  状態は色だけでなく、文字と記号でも区別します（色が見分けにくい人や、白黒で見る人のため）。
    解答済み       … 選んだ記号（ア・イ…）と「✓」を表示し、背景を紺色で塗る
    未解答         … 「未」と表示し、背景は白
    見直しチェック … 「⚑」の記号を付け、枠をオレンジの太線にする
    解答中         … 今開いている問題。青い太い枠で囲み、左上の角に「▶」を付ける

  それぞれのマスは <button> なので、Tab キーで移動し、Enter キーで開けます。
*/

import type { Choice } from "../../../shared/types/question";

/**
 * 問題番号の一覧を表示する。
 *
 * @param props.answers 問題ごとの解答（未解答は null）
 * @param props.flags 問題ごとの見直しチェック
 * @param props.current 今開いている問題の番号（0から）
 * @param props.onSelect 番号を押したときに呼ぶ関数（押した問題の番号〈0から〉を渡す）
 */
export function QuestionNav({
  answers,
  flags,
  current,
  onSelect,
}: {
  answers: (Choice | null)[];
  flags: boolean[];
  current: number;
  onSelect: (index: number) => void;
}) {
  const answeredCount = answers.filter((a) => a !== null).length;
  const flaggedCount = flags.filter(Boolean).length;

  return (
    <nav aria-labelledby="question-nav-title">
      <h2 id="question-nav-title" className="mb-1 font-bold text-navy">
        解答状況
      </h2>
      {/* 数のまとめ。見直す問題がいくつ残っているかを、一覧を数えなくても分かるようにする */}
      <p className="mb-2 text-sm text-ink">
        解答済み <span className="font-bold tabular-nums">{answeredCount}</span> / {answers.length}
        {flaggedCount > 0 && (
          <span className="ml-2">
            ⚑ 見直し <span className="font-bold tabular-nums">{flaggedCount}</span>
          </span>
        )}
      </p>

      {/* 大きい画面の左の欄は幅が狭いので4列、スマホで開いたときは横に広いので5列にする（角の記号が重ならないように） */}
      <ol className="grid grid-cols-5 gap-2 lg:grid-cols-4">
        {answers.map((a, i) => {
          const flagged = flags[i];
          const isCurrent = i === current;
          // 読み上げ用の説明。見た目の記号（⚑ など）だけでは、読み上げで意味が伝わらないため
          const label = `問${i + 1}、${a ? `解答済み（${a}）` : "未解答"}${flagged ? "、見直しチェックあり" : ""}`;
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-label={label}
                // aria-current ＝ 「今ここを開いている」ことを読み上げソフトに伝える属性
                aria-current={isCurrent ? "step" : undefined}
                data-testid={`nav-${i + 1}`}
                className={[
                  "relative flex min-h-12 w-full flex-col items-center justify-center rounded-md text-sm leading-tight",
                  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel",
                  a ? "bg-navy text-white hover:bg-navy2" : "bg-white text-ink hover:bg-bg",
                  // 枠：見直しチェック（オレンジの太線）を一番目立たせる。次に解答済み、未解答の順
                  flagged ? "border-[3px] border-accent" : a ? "border-2 border-navy" : "border-2 border-line",
                  // 解答中：外側に青い太い線（ring）を重ねる。見直しの枠と同時に出ても見分けられるように
                  isCurrent ? "ring-3 ring-sel ring-offset-1" : "",
                ].join(" ")}
              >
                <span className="font-bold tabular-nums">{i + 1}</span>
                <span aria-hidden className="text-xs">
                  {a ? `✓${a}` : "未"}
                </span>
                {isCurrent && (
                  // 左上の角に「▶」を出す（枠の色だけでなく、記号でも「今ここ」と分かるように）
                  <span
                    aria-hidden
                    className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-sel text-[10px] text-white"
                  >
                    ▶
                  </span>
                )}
                {flagged && (
                  // 右上の角に付箋の記号を出す（本番の CBT も、チェックした問題は角に印が付く）
                  <span
                    aria-hidden
                    className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs text-white"
                  >
                    ⚑
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      {/* 凡例（記号の意味の説明）。本番の CBT の一覧にも凡例がある */}
      <ul className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs text-ink lg:grid-cols-1">
        <LegendItem sample="未" sampleClass="border-2 border-line bg-white" text="未解答" />
        <LegendItem sample="✓ア" sampleClass="border-2 border-navy bg-navy text-white" text="解答済み" />
        <LegendItem sample="⚑" sampleClass="border-[3px] border-accent bg-white" text="見直しチェック" />
        <LegendItem sample="▶" sampleClass="border-2 border-sel bg-sel text-white" text="解答中" />
      </ul>
    </nav>
  );
}

/**
 * 凡例の1行（小さな見本のマスと、その意味）。
 *
 * @param props.sample 見本のマスに出す文字
 * @param props.sampleClass 見本のマスの見た目（一覧のマスと同じ色・枠にする）
 * @param props.text 意味の説明
 */
function LegendItem({ sample, sampleClass, text }: { sample: string; sampleClass: string; text: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span
        aria-hidden
        className={`flex h-5 min-w-7 shrink-0 items-center justify-center rounded px-0.5 text-[10px] leading-none ${sampleClass}`}
      >
        {sample}
      </span>
      <span>{text}</span>
    </li>
  );
}
