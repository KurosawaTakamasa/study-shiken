/*
  ================================================================
  QuestionNav：問題番号の一覧
  ================================================================
  問題ごとに「未解答・解答済み・見直しチェックつき」が分かるように表示し、
  番号を押すとその問題へ移動します（docs/spec/03-features.md 2-2）。

  状態は色だけでなく、文字と記号でも区別します（色が見分けにくい人のため）。
    解答済み … 選んだ記号（ア・イ…）を表示し、背景を塗る
    未解答   … 「未」と表示する
    見直しチェック … 「⚑」の記号を付け、枠をオレンジにする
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
  return (
    <nav aria-label="問題の一覧">
      <ol className="grid grid-cols-5 gap-1.5">
        {answers.map((a, i) => {
          const flagged = flags[i];
          // 読み上げ用の説明。見た目の記号（⚑ など）だけでは、読み上げで意味が伝わらないため
          const label = `問${i + 1}、${a ? `解答済み（${a}）` : "未解答"}${flagged ? "、見直しチェックあり" : ""}`;
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-label={label}
                // aria-current ＝ 「今ここを開いている」ことを読み上げソフトに伝える属性
                aria-current={i === current ? "step" : undefined}
                data-testid={`nav-${i + 1}`}
                className={[
                  "flex h-12 w-full flex-col items-center justify-center rounded border-2 text-xs leading-tight",
                  a ? "bg-navy text-white" : "bg-white text-ink",
                  flagged ? "border-accent" : a ? "border-navy" : "border-line",
                  i === current ? "outline-2 outline-offset-1 outline-sel" : "",
                ].join(" ")}
              >
                <span className="font-bold">
                  {i + 1}
                  {flagged && <span className="ml-0.5 text-accent">⚑</span>}
                </span>
                <span aria-hidden>{a ?? "未"}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {/* 凡例（記号の意味の説明） */}
      <p className="mt-2 text-xs text-sub">ア〜：解答済み　未：未解答　⚑：見直しチェック</p>
    </nav>
  );
}
