/*
  ================================================================
  TraceTable：トレース表（実行した行ごとの、変数の値の表）
  ================================================================
  擬似言語を動かす画面（PlaygroundScreen.tsx）の、実行の結果の下に出す表です。
  2026-11-21 に PlaygroundScreen.tsx から切り出しました（あとで作るステップ実行でも使うため）。

  ■ 紙のトレース表と同じ見方ができるようにする（2026-11-21 に追加）
    科目B のトレースは「どの手続の、どの変数が、いつ変わったか」を追う作業です。そこで次の2つを足しました。
    1. 「どこ」の列：その行を、どの手続・関数の、何段目の呼出しの中で実行したか（主プログラムは「主」）。
       再帰（自分自身を呼ぶ関数）では、同じ名前の変数 n が呼出しごとに別の値になります。
       段数が分からないと、n が急に別の値に飛んだように見えたり、呼び出し元に戻ったときに変数が消えたように
       見えたりして、混乱しやすいためです。段数が深いほど右に字下げして、入れ子の形でも分かるようにします。
    2. 値が変わったセルの印：前の行から値が変わった（または新しく現れた）セルを、太字と背景色で目立たせます。
       今までは、全部の行に全部の変数を出していたので、どこで値が変わったかを目で探すしかなかったためです。
       色が見分けにくい人や、読み上げソフトを使う人にも伝わるように、色だけに頼らず太字にし、
       画面には見えない「（変わった）」の文字（sr-only）も付けます。

  ■ ステップ実行とつなぐ（2026-11-21 に追加）
    onSelectStep を渡すと、各行の「順番」がボタンになり、押すとステップ実行（TraceStepper.tsx）が
    その手順に移ります。表で気になった行から、プログラムの欄の ▶ と変数の一覧で、その時点を見直せるようにするためです。

  「どこ」の列の情報は、実行エンジンに traceDetail: true を渡したときだけ届きます（shared/pseudo/types.ts の TraceStep）。
  届いていないとき（depth がない）は、「どこ」の列を出さず、値の変化だけを、どの行も前の行と比べて印を付けます。

  "use client" は書いていません。この部品は "use client" の付いた PlaygroundScreen.tsx の中から使われるので、
  そこから先はすべてブラウザで動く部品として扱われるためです。

  ■ セキュリティ
    変数の名前や値には、利用者が書いた文字がそのまま入ります。React の文字（{…}）として表示し、
    HTML として差し込む dangerouslySetInnerHTML は使いません（文字がそのまま文字として出るだけになるため）。
*/

import { useMemo, useState } from "react";

import type { TraceStep } from "../../../shared/pseudo";
// whereLabel・varChanged は、ステップ実行（TraceStepper.tsx）と同じ決まりで印を付けるために、共通の関数にしてある
import { comparisonRows, varChanged, whereLabel } from "@/lib/playground-trace";
import { PAGE_SIZE, ShowMore } from "./ShowMore";

/**
 * 「どこ」の列の字下げの、段数の上限。
 * 再帰が何十段にもなると、字下げだけで表の幅を使い切ってしまうので、これより深い段は同じ字下げにします
 * （段数そのものは、文字の「（12段目）」で分かります）。
 */
const MAX_INDENT_DEPTH = 6;

/**
 * 左に固定する列（順番・行・どこ）の共通のクラス。
 * sticky ＝ 表を横にスクロールしても、その列だけは左に残る指定です（left-○ の位置に貼り付く）。
 * 背景色を付けないと、下を流れていく右の列の文字が透けて重なって見えるので、必ず背景色も付けます。
 * z-10 ＝ 重なったときに、流れていく列より手前に出す指定です。
 */
const STICKY = "sticky z-10";

/**
 * トレース表：実行した行ごとに、変数の値を表にする（変数が列）。
 *
 * @param props.trace 実行した行ごとの変数の値（実行エンジンの trace。traceDetail: true で実行したものなら「どこ」の列も出す）
 * @param props.truncated 実行エンジンが記録を打ち切ったら true
 * @param props.onSelectStep 行の「順番」を押したときに呼ぶ関数（その手順の番号〈0 から数える〉を渡す）。
 *        渡されたときだけ「順番」をボタンにして、ステップ実行（TraceStepper.tsx）をその手順に移せるようにする。
 *        省略できる（渡さなければ、今までどおりのただの表）
 * @param props.currentStep ステップ実行で、いま見ている手順の番号（0 から数える）。その行の「順番」に ▶ を付ける。
 *        省略できる（ステップ実行を開いていないとき）
 */
export function TraceTable({
  trace,
  truncated,
  onSelectStep,
  currentStep,
}: {
  trace: TraceStep[];
  truncated: boolean;
  onSelectStep?: (index: number) => void;
  currentStep?: number;
}) {
  // useState ＝ 画面に覚えさせておく値。いま何行まで表示しているかを覚え、「続きを表示」で増やす
  const [shown, setShown] = useState(PAGE_SIZE);

  /*
    列にする変数の名前を、出てきた順に集める。
    Set ＝ 同じ値を1つしか持たない集まり。入れた順番を覚えているので、「出てきた順」に並ぶ。
    useMemo ＝ trace が変わったときだけ計算し直し、それ以外は前の結果を使い回す（長い表で毎回数えないように）。
  */
  const columns = useMemo(() => {
    const names = new Set<string>();
    for (const step of trace) for (const name of Object.keys(step.vars)) names.add(name);
    return [...names];
  }, [trace]);

  /*
    各行を、どの行と比べて「変わった」を決めるか（src/lib/playground-trace.ts の comparisonRows）。
    すぐ上の行ではなく「同じ呼出しの中で、1つ前に記録した行」と比べます。すぐ上の行と比べると、
    手続を呼んだ直後・戻った直後の行で印が多すぎたり、「y ← gcd(84, 36)」の y のように
    戻ってきた値を代入したセルに印が付かなかったりするためです。
  */
  const baseRows = useMemo(() => comparisonRows(trace), [trace]);

  // 実行エンジンが「どこ」の情報（depth）を付けてくれたか。付いていなければ、「どこ」の列は出さない
  const hasWhere = trace.some((step) => step.depth !== undefined);

  if (trace.length === 0) return <p className="text-sm text-sub">（記録はありません）</p>;

  return (
    <div>
      {/*
        変数が多いと、表が横に長くなるので、この枠の中だけ横にスクロールします。
        tabIndex={0} ＝ キーボードでもこの枠を選べるようにする指定です。選んでから矢印キーで横にスクロールできます
        （マウスや指を使わない人が、表の右のほうを読めなくならないように）。
        role="group" と aria-label は、読み上げソフトに「ここはトレース表のまとまり」と伝えるためのものです
        （src/components/question/BlockView.tsx の code の説明と同じ理由）。
      */}
      <div
        className="overflow-x-auto rounded-md border border-line focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
        tabIndex={0}
        role="group"
        aria-label="トレース表"
        data-testid="playground-trace"
      >
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-bg text-left">
              {/*
                scope="col" ＝ この見出しが「列」の見出しであることを、読み上げソフトに伝える。
                左に固定する3列は、幅を決めておき（w-○）、2列目・3列目はその幅の分だけ右（left-○）に貼り付ける。
                幅が決まっていないと、どこに貼り付ければ重ならないかが決められないためです。
              */}
              <th scope="col" className={`${STICKY} left-0 w-14 min-w-14 border-b border-line bg-bg px-2 py-1 whitespace-nowrap`}>
                順番
              </th>
              <th scope="col" className={`${STICKY} left-14 w-12 min-w-12 border-b border-line bg-bg px-2 py-1 whitespace-nowrap`}>
                行
              </th>
              {hasWhere && (
                <th
                  scope="col"
                  className={`${STICKY} left-26 border-b border-line bg-bg px-2 py-1 whitespace-nowrap shadow-[1px_0_0_var(--color-line)]`}
                >
                  どこ
                </th>
              )}
              {columns.map((name) => (
                <th key={name} scope="col" className="border-b border-line px-2 py-1 font-mono whitespace-nowrap">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trace.slice(0, shown).map((step, i) => {
              // 比べる相手の行。手続に入った最初の行などは相手がない（undefined）ので、どのセルにも印を付けない
              const baseIndex = baseRows[i];
              const prev = baseIndex === undefined ? undefined : trace[baseIndex];
              const depth = step.depth ?? 0;
              const isCurrent = i === currentStep;
              return (
                <tr
                  key={i}
                  className="border-b border-line last:border-b-0"
                  // aria-current ＝ 「いま見ている手順はこの行」と、読み上げソフトに伝える属性
                  aria-current={isCurrent ? "step" : undefined}
                  data-testid="trace-row"
                >
                  <td className={`${STICKY} left-0 w-14 min-w-14 bg-paper text-sub ${onSelectStep ? "p-0" : "px-2 py-1"}`}>
                    {onSelectStep ? (
                      /*
                        「順番」を押すと、ステップ実行がその手順に移る（プログラムの欄のその行に ▶ が付く）。
                        表の行（<tr>）そのものを押せるようにするのではなく、中にふつうの <button> を置きます。
                        <tr> に onClick を付けても、キーボード（Tab・Enter）では選べず、読み上げソフトにも
                        「押せるもの」と伝わらないためです。
                        aria-label は「12番目の手順へ移る」のように、画面に見える数字（12）を含めます
                        （見えている文字と読み上げの名前がずれると、音声で操作する人が押せなくなるため）。
                      */
                      <button
                        type="button"
                        onClick={() => onSelectStep(i)}
                        aria-label={`${i + 1}番目の手順へ移る`}
                        className={`min-h-8 w-full px-2 py-1 text-left underline underline-offset-2 hover:text-navy focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-sel ${
                          isCurrent ? "bg-sel font-bold text-white no-underline hover:text-white" : ""
                        }`}
                      >
                        {/* いま見ている手順には ▶ を付ける（色だけでなく、記号でも分かるように） */}
                        {isCurrent ? `▶${i + 1}` : i + 1}
                      </button>
                    ) : (
                      i + 1
                    )}
                  </td>
                  <td className={`${STICKY} left-14 w-12 min-w-12 bg-paper px-2 py-1 font-bold`}>{step.line}</td>
                  {hasWhere && (
                    <td
                      className={`${STICKY} left-26 bg-paper py-1 pr-2 whitespace-nowrap shadow-[1px_0_0_var(--color-line)]`}
                      // 段が深いほど右に字下げする（0.5rem ＋ 1段ごとに 0.75rem）。入れ子の形が、色ではなく位置で分かるように
                      style={{ paddingLeft: `${0.5 + Math.min(depth, MAX_INDENT_DEPTH) * 0.75}rem` }}
                      data-testid="trace-where"
                    >
                      {whereLabel(step)}
                    </td>
                  )}
                  {columns.map((name) => {
                    const changed = prev !== undefined && varChanged(prev, step, name);
                    return (
                      // その行の時点で見えていない変数（別の手続の中の変数など）は、空欄にする。
                      // 値が変わったセルは、太字＋背景色（付箋と同じ accent の色を薄くしたもの）で目立たせる。
                      // relative は、中の sr-only の文字（画面の外に置く、position: absolute の要素）の基準を、このセルにするため。
                      // 基準がないと、その文字が横スクロールの枠の外（ページ全体）を基準に置かれ、スマホ幅でページが横にはみ出す
                      <td
                        key={name}
                        className={`px-2 py-1 font-mono whitespace-nowrap ${changed ? "relative bg-accent/15 font-bold" : ""}`}
                        data-changed={changed ? "true" : undefined}
                      >
                        {step.vars[name] ?? ""}
                        {/* sr-only ＝ 画面には出さず、読み上げソフトにだけ読ませる（目で見る人には、太字と背景色で伝わっている） */}
                        {changed && <span className="sr-only">（変わった）</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ShowMore total={trace.length} shown={shown} onMore={() => setShown(shown + PAGE_SIZE)} />
      {truncated && (
        <p className="mt-2 text-sm text-sub">
          実行した行が多いので、記録は最初の {trace.length} 行までにしています（実行そのものは、最後まで行っています）。
        </p>
      )}
    </div>
  );
}
