/*
  ================================================================
  TraceStepper：ステップ実行（1行ずつ進めて、その時点の変数を見る）
  ================================================================
  擬似言語を動かす画面（PlaygroundScreen.tsx）で、プログラムの欄のすぐ下に出す部品です。2026-11-21 に追加しました。

  ■ なぜ作ったか
    科目B でいちばん大事なのは「トレースする力」（プログラムを1行ずつ追って、変数の値がどう変わるかを書き出す力）です。
    今までは、実行すると結果がまとめて出るだけで、トレース表の「行」の番号を見て、プログラムの欄のその行を
    目で探す必要がありました。スマホ幅では、プログラムの欄とトレース表が上下に離れていて、何度もスクロールします。
    そこで、
      ・「1つ進む」「1つ戻る」で、実行した順に1手順ずつ動かす
      ・プログラムの欄のその行に ▶ を付ける（PlaygroundScreen.tsx が ProgramEditor の highlightLine に渡す）
      ・その手順の時点の変数の値を、この部品の中に一覧で出す
    ようにして、プログラムの行と変数の値を、同じ画面で見比べられるようにしました。

  ■ 実行し直すわけではない
    実行エンジン（shared/pseudo/）は、実行した行ごとの変数の値（trace）をすでに記録しています。
    この部品は、その記録を前から順に見せているだけです。「1つ戻る」も、記録の1つ前を見せるだけなので、
    プログラムをもう一度動かす必要はありません（エンジンには手を入れていません）。

  ■ 位置（いま何番目の手順を見ているか）は、親の PlaygroundScreen が持つ
    ▶ の印を付けるプログラムの欄も、「順番」を押すと移るトレース表も、親の中にあるためです。
    この部品は「いまの位置」と「位置を変える関数」を受け取って、表示とボタンの操作だけを受け持ちます。

  ■ キーボード
    ボタンはふつうの <button> なので、Tab キーで選んで Enter・スペースで押せます。
    加えて、この部品の中にフォーカスがあるときだけ、← → キーで1つ戻る・進むができます。
    ページ全体で ← → を受け付けると、プログラムの欄で文字を書いているときの、カーソルを動かす ← → と
    ぶつかってしまうためです（部品の外のキーは、この部品の onKeyDown には届きません）。

  "use client" は書いていません。この部品は "use client" の付いた PlaygroundScreen.tsx の中から使われるので、
  そこから先はすべてブラウザで動く部品として扱われるためです（TraceTable.tsx と同じ）。

  ■ セキュリティ
    変数の名前・値・出力には、利用者が書いた文字がそのまま入ります。React の文字（{…}）として表示し、
    HTML として差し込む dangerouslySetInnerHTML は使いません（文字がそのまま文字として出るだけになるため）。
*/

import { useMemo, useRef, type KeyboardEvent } from "react";

import type { TraceStep } from "../../../shared/pseudo";
import { Button } from "@/components/ui/Button";
import { comparisonRows, stepVariables, whereLabel } from "@/lib/playground-trace";

/**
 * 「この手順までの出力」に出す行数の上限。
 * 出力が何千行もあるプログラムで、一覧が画面を埋めてしまわないように、最後の何行かだけを出します
 * （全部は、下の「実行の結果」の出力の欄で見られます）。
 */
const MAX_OUTPUT_LINES = 10;

/**
 * 操作のボタンの共通のクラス（スマホ幅でも4つが1列に並ぶよう、左右の余白と文字を小さめにする）。
 * 4つを1列に並べるのは、親指で「1つ進む」を続けて押しやすく、押したあとも同じ場所にボタンがあるようにするためです。
 * px-1! の「!」＝ ほかの指定より優先させる印（Tailwind の書き方）。Button の大きさ md が付ける px-4 のほうが
 * 後から効いてしまい、スマホ幅で「1つ／戻る」と2行に折り返すので、ここで上書きします。
 * whitespace-nowrap ＝ ボタンの文字を折り返さない。
 */
const STEP_BUTTON_CLASS = "w-full whitespace-nowrap px-1! text-sm sm:px-4! sm:text-base";

/**
 * ステップ実行の部品。
 *
 * @param props.id この部品の枠の id（親が、トレース表から移ったときに、ここまでスクロールするのに使う）
 * @param props.trace 実行エンジンが記録した、実行した行ごとの変数の値（1件以上あるときだけ使う）
 * @param props.output 実行で出力された文字列の並び
 * @param props.truncated 実行エンジンが記録を打ち切ったら true
 * @param props.position いま見ている手順の番号（0 から数える）
 * @param props.onMove 位置を変える関数（新しい番号を渡す）
 */
export function TraceStepper({
  id,
  trace,
  output,
  truncated,
  position,
  onMove,
}: {
  id: string;
  trace: TraceStep[];
  output: string[];
  truncated: boolean;
  position: number;
  onMove: (next: number) => void;
}) {
  const last = trace.length - 1;
  // 念のため、範囲の外の位置を渡されても、端に寄せて表示する（記録より先を読もうとして止まらないように）
  const pos = Math.min(Math.max(position, 0), last);
  const step = trace[pos];

  /*
    各手順を、どの手順と比べて「変わった」を決めるか。トレース表と同じ決まり（同じ呼出しの中で1つ前の手順）にして、
    表と一覧で印の付き方がずれないようにします（src/lib/playground-trace.ts の comparisonRows）。
    useMemo ＝ trace が変わったときだけ計算し直す（1つ進むたびに、長いトレースを数え直さないように）。
  */
  const baseRows = useMemo(() => comparisonRows(trace), [trace]);
  const baseIndex = baseRows[pos];
  const variables = stepVariables(step, baseIndex === undefined ? undefined : trace[baseIndex]);

  /*
    ボタンを覚えておく入れ物（useRef）。端まで進んでボタンが押せなく（disabled に）なるとき、
    そのボタンにあったフォーカスを、反対向きのボタンに移すのに使います。
    押せなくなったボタンにフォーカスが残ると、ブラウザはフォーカスをページの先頭に戻してしまい、
    キーボードで操作している人が、どこにいるか分からなくなるためです。
  */
  const firstRef = useRef<HTMLButtonElement>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const lastRef = useRef<HTMLButtonElement>(null);

  /**
   * 位置を変える（範囲の外なら端に寄せる。同じ位置なら何もしない）。
   *
   * @param next 移りたい手順の番号
   */
  function move(next: number) {
    const target = Math.min(Math.max(next, 0), last);
    if (target === pos) return;
    onMove(target);

    // 端に着いて、いまフォーカスのあるボタンが押せなくなるなら、反対向きのボタン（押せるもの）へフォーカスを移す
    const active = document.activeElement;
    const atStartNow = target === 0 && (active === firstRef.current || active === prevRef.current);
    const atEndNow = target === last && (active === nextRef.current || active === lastRef.current);
    if (atStartNow) nextRef.current?.focus();
    if (atEndNow) prevRef.current?.focus();
  }

  /**
   * この部品の中でキーが押されたとき：← で1つ戻る、→ で1つ進む。
   *
   * @param e キーボードのできごと
   */
  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    // Shift や Ctrl などを一緒に押しているときは、ブラウザや読み上げソフトの操作かもしれないので、横取りしない
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault(); // ページが横にスクロールする、というブラウザの動きを止める
    move(pos + (e.key === "ArrowRight" ? 1 : -1));
  }

  const atStart = pos === 0;
  const atEnd = pos === last;
  // 「どこ」の情報（depth）は、traceDetail: true で実行したときだけ届く。なければ「どこ」は出さない
  const hasWhere = step.depth !== undefined;
  const outputCount = step.outputCount;
  const shownOutput = outputCount === undefined ? [] : output.slice(Math.max(0, outputCount - MAX_OUTPUT_LINES), outputCount);

  return (
    /*
      role="group" と aria-labelledby ＝ 読み上げソフトに「ここは『1行ずつ進める』のまとまり」と伝える。
      onKeyDown をこの枠に付けるので、← → キーは、この枠の中にフォーカスがあるときだけ効く。
      tabIndex={-1} ＝ Tab キーでは止まらないが、枠の中（ボタン以外の所）をクリックしたときにも、この枠にフォーカスが
      移るようにする指定。そうすると、変数の一覧を指でさわった・クリックしたあとでも、← → キーが効きます。
    */
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      onKeyDown={onKeyDown}
      tabIndex={-1}
      className="mt-4 rounded-md border-2 border-sel bg-bg p-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      data-testid="playground-stepper"
    >
      <h3 id={`${id}-heading`} className="mb-1 font-bold text-navy">
        1行ずつ進める（ステップ実行）
      </h3>
      <p className="mb-3 text-sm text-sub">
        実行した順に、1手順ずつ見られます。プログラムの欄の ▶ の行を実行した直後の、変数の値です。
        この枠の中のボタンを選んでいるときは、← → キーでも進められます。
      </p>

      <div className="grid grid-cols-4 gap-1 sm:gap-2">
        <Button ref={firstRef} variant="secondary" className={STEP_BUTTON_CLASS} onClick={() => move(0)} disabled={atStart}>
          最初へ
        </Button>
        <Button ref={prevRef} variant="secondary" className={STEP_BUTTON_CLASS} onClick={() => move(pos - 1)} disabled={atStart}>
          1つ戻る
        </Button>
        <Button ref={nextRef} className={STEP_BUTTON_CLASS} onClick={() => move(pos + 1)} disabled={atEnd}>
          1つ進む
        </Button>
        <Button ref={lastRef} variant="secondary" className={STEP_BUTTON_CLASS} onClick={() => move(last)} disabled={atEnd}>
          最後へ
        </Button>
      </div>

      {/*
        aria-live="polite" ＝ 中の文字が変わったら、読み上げソフトが、いま読んでいる文のあとに読む。
        ボタンを押しても画面の別の場所（プログラムの欄の ▶）が変わるだけだと、目の見えない人には伝わらないので、
        「何番目の手順の、何行目か」を、ここで読み上げてもらいます。
      */}
      <p aria-live="polite" className="mt-3 font-bold" data-testid="stepper-position">
        {pos + 1} / 全 {trace.length} 手順<span className="font-normal">（{step.line}行目）</span>
      </p>
      {truncated && (
        <p className="mt-1 text-sm text-sub">
          実行した行が多いので、記録した最初の {trace.length} 手順まで進めます。
        </p>
      )}
      {hasWhere && (
        <p className="mt-1 text-sm" data-testid="stepper-where">
          <span className="font-bold">どこ：</span>
          {whereLabel(step)}
        </p>
      )}

      <h4 className="mt-3 mb-1 text-sm font-bold">この時点の変数</h4>
      {variables.length === 0 ? (
        <p className="text-sm text-sub">（見えている変数はありません）</p>
      ) : (
        /*
          dl・dt・dd ＝ 「名前と値」の組を並べるための HTML。読み上げソフトが、名前と値の組として読みます。
          値が変わった変数は、太字にして「（変）」の文字も付けます。色だけに頼らないのは、色が見分けにくい人や、
          白黒で印刷した人にも伝わるようにするためです。
        */
        <dl
          className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-md border border-line bg-paper p-2 font-mono text-sm"
          data-testid="stepper-vars"
        >
          {variables.map((v) => (
            <div key={v.name} className="contents" data-changed={v.changed ? "true" : undefined}>
              <dt className={v.changed ? "font-bold" : ""}>{v.name}</dt>
              {/* break-all ＝ 長い配列や文字列も、枠の中で折り返す（スマホ幅で横にはみ出さないように） */}
              <dd className={`break-all ${v.changed ? "font-bold" : ""}`}>
                {v.value}
                {v.changed && <span className="ml-1 font-sans">（変）</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {outputCount !== undefined && (
        <>
          <h4 className="mt-3 mb-1 text-sm font-bold">
            この手順までの出力
            {outputCount > MAX_OUTPUT_LINES && (
              <span className="font-normal text-sub">（全 {outputCount} 個のうち、最後の {MAX_OUTPUT_LINES} 個）</span>
            )}
          </h4>
          {outputCount === 0 ? (
            <p className="text-sm text-sub">（まだ出力はありません）</p>
          ) : (
            <ol
              className="rounded-md border border-line bg-paper p-2 font-mono text-sm whitespace-pre-wrap break-all"
              data-testid="stepper-output"
            >
              {shownOutput.map((text, i) => (
                // min-h-5 ＝ 空の文字列を出力した行も、1行分の高さを取る
                <li key={i} className="min-h-5">
                  {text}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
