/*
  ================================================================
  ProgramView：問題文・解説の中のプログラムを、読みやすく表示する部品（docs/spec/12-joho1.md 6-3 の前半）
  ================================================================
  共通テスト用プログラム表記のプログラムを、次の形で出します。

    - 行番号（本番の問題冊子と同じ「(01)」の形）を左の列に
    - 等幅のフォント（どの文字も同じ幅）。字下げの「｜」「⎿」の縦の位置がそろい、繰り返しや条件分岐の範囲が読みやすくなる
    - 字下げの印（｜・⎿）は薄い色、命令は濃い色（行を2つに分けるのは packages/joho1-core/src/inline.ts の splitGuide）
    - 空欄 {{ア}} は四角い枠（InlineText）
    - mark に入れた行には印（解説で「空欄に正解を入れた行」などを示す。色だけでなく「▶」の記号でも示す）

  ■ スマホの幅
    プログラムの行は折り返すと字下げの形が崩れるので、折り返さず、プログラムの枠の中だけを横に動かせるようにします
    （ページ全体は横にはみ出さない）。

  ■ プログラムを動かす機能
    1行ずつ動かす実行エンジン（トレース表つき）は、別の段階（J1-2）で作ります。ここは表示だけです。
    解答の前に動かせると答えが分かってしまうので、動かすのは解説の中だけにする予定です（12-joho1.md 6-3）。
*/

import { lineLabel, splitGuide } from "@study-shiken/joho1-core/inline";

import { InlineText } from "@/components/question/InlineText";

/**
 * プログラムの表示。
 *
 * @param props.lines プログラムの行（行番号は付けない形で持つ）
 * @param props.caption 下に付ける説明（「図1　…」など）
 * @param props.mark 印を付ける行の番号（1 から）
 */
export function ProgramView({ lines, caption, mark = [] }: { lines: string[]; caption?: string; mark?: number[] }) {
  return (
    <figure data-testid="program">
      {/* overflow-x-auto ＝ 横に長い行は、この枠の中だけ横に動かせる */}
      <div className="overflow-x-auto rounded-md border border-line bg-[#f8f9fb]">
        <ol className="min-w-max py-2 font-code text-[15px] leading-7" aria-label="プログラム">
          {lines.map((line, i) => {
            const n = i + 1;
            const { guide, code } = splitGuide(line);
            const marked = mark.includes(n);
            return (
              <li key={i} className={`flex pr-4 ${marked ? "bg-accent/15" : ""}`}>
                {/* 行番号。select-none ＝ プログラムを選んで写すときに、行番号が混ざらないようにする */}
                <span className="w-16 shrink-0 select-none pr-2 text-right text-sub tabular-nums">
                  {marked && (
                    <span className="mr-0.5 text-accent" aria-label="印の付いた行">
                      ▶
                    </span>
                  )}
                  {lineLabel(n, lines.length)}
                </span>
                {/* whitespace-pre ＝ 行の中の空白をそのまま出し、折り返さない */}
                <span className="whitespace-pre">
                  <span className="text-sub">{guide}</span>
                  <InlineText text={code} />
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      {caption && <figcaption className="mt-1 text-center text-sm text-sub">{caption}</figcaption>}
    </figure>
  );
}
