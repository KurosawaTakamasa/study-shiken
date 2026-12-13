"use client";
/*
  ================================================================
  PythonTranslator：Python のプログラムを、擬似言語に訳す部品
  ================================================================
  /playground の「Python から訳す」のタブの中身です（2026-11-15 開発者の決定。docs/spec/03-features.md 10章）。
  "use client" ＝ ブラウザで動く部品（入力欄の文字に合わせて表示を変え、localStorage を読み書きするため）。

  ■ 画面の流れ
    1. 左の欄に Python を書く（または、見本を選ぶ）
    2. 「擬似言語に訳す」を押す → 訳す関数（shared/py2pseudo/ の translatePython）が、決まった規則で訳す
    3. 右（スマホ幅では下）に、訳した擬似言語と「訳すときに補ったこと」が出る。
       訳せない書き方があれば、行番号つきのエラーを出し、Python の欄のその行に印「×」を付ける
    4. 「この擬似言語を実行欄に入れる」を押すと、「擬似言語を書いて実行」のタブの欄に送り、そのまま実行・トレースできる

  ■ 行の対応
    訳した擬似言語の各行の左に「←Py 3」のように、もとの Python の行番号を小さく出します（lineMap を使う）。
    さらに、擬似言語の行にカーソルを置く（キーボードで上下に動かす）か、マウスを乗せると、
    対応する Python の行の行番号に印「▶」を付けます。

  ■ 回数
    訳すのも実行するのも、回数の制限はありません（何回でも無料）。訳す処理はブラウザの中で終わり、費用がかからないためです。
    （2026-11-16 までは、実行だけ「無料は1日5回まで」でした）

  ■ セキュリティ
    ・Python のプログラムは、サーバーに送りません。訳す関数はブラウザに届いた JavaScript で、この画面の中だけで動きます。
      保存も、このブラウザの localStorage だけです。
    ・Python のプログラムは「実行」しません。文字として読み、擬似言語の文字に置き換えるだけです。
      Python を動かすしくみ（インタプリタ）は、この画面には入っていません。
      そのため、どんな Python を書いても、このブラウザやサーバーの中で何かが動くことはありません。
    ・訳した擬似言語・エラーの文には、利用者が書いた文字（変数名など）がそのまま入ります。
      React の文字（{…}）や textarea の値として表示し、HTML として解釈させる dangerouslySetInnerHTML は使いません。
*/

import { useId, useMemo, useState, type MouseEvent, type SyntheticEvent } from "react";

import { translatePython, type TranslateResult } from "../../../shared/py2pseudo";
import { ProgramEditor } from "./ProgramEditor";
import { Button } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { PY_SAMPLES } from "@/lib/playground-py-samples";
import { loadPythonSource, savePythonSource } from "@/lib/playground-storage";
import { useMounted } from "@/lib/use-mounted";

/**
 * 選択欄の共通のクラス（高さ 44px 以上。フォーカスの枠は消さず、はっきり出す）。
 * text-base（16px）は、iPhone の Safari が欄を選んだときに画面を勝手に拡大しないようにするため（PlaygroundScreen と同じ）。
 */
const FIELD_CLASS =
  "min-h-11 w-full rounded-md border border-line bg-paper p-2 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** 入力欄・表示欄の1行の高さ（px）。Tailwind の leading-6 と同じ値。マウスの位置から行を求めるのに使う */
const LINE_HEIGHT_PX = 24;
/** 入力欄・表示欄の上の余白（px）。Tailwind の py-2 と同じ値 */
const PADDING_TOP_PX = 8;

/** 1回の「訳す」の記録 */
type Translation = {
  /** 何回目に訳したか（表示を作り直す目印に使う） */
  id: number;
  /** 訳したときの Python。あとで書き換えられたら、行の印を消すために覚えておく */
  python: string;
  /** 訳したときの「配列の要素番号の始まり」。実行の欄に送るときに、同じ設定にする */
  base: 0 | 1;
  /** 訳す関数が返した結果 */
  result: TranslateResult;
};

/**
 * 「Python から訳す」のタブの中身。
 *
 * @param props.arrayBase いまの「配列の要素番号の始まり」（実行のタブと同じ設定を使う）
 * @param props.onArrayBaseChange 「配列の要素番号の始まり」を変えたときに呼ぶ関数
 * @param props.onSend 「この擬似言語を実行欄に入れる」を押したときに呼ぶ関数（訳した擬似言語と、訳したときの設定を渡す）
 */
export function PythonTranslator({
  arrayBase,
  onArrayBaseChange,
  onSend,
}: {
  arrayBase: 0 | 1;
  onArrayBaseChange: (base: 0 | 1) => void;
  onSend: (pseudo: string, base: 0 | 1) => void;
}) {
  const mounted = useMounted();
  const id = useId();

  /*
    Python のプログラム。考え方は、擬似言語の欄（PlaygroundScreen の source）と同じです。
    edited は「この画面で書き換えた値」で、書き換えるまでは null。それまでは、保存してあったもの（なければ最初の見本）を出します。
    localStorage は、ブラウザで表示が始まってから（mounted が true になってから）読みます（ハイドレーションの食い違いを防ぐため）。
  */
  const [edited, setEdited] = useState<string | null>(null);
  const stored = useMemo(() => (mounted ? loadPythonSource() : null), [mounted]);
  const python = edited ?? stored ?? PY_SAMPLES[0].source;

  const [translation, setTranslation] = useState<Translation | null>(null); // 最後に訳した結果
  /*
    擬似言語のどの行を指しているか（1から。指していなければ null）。
    マウスを乗せている行（hoverLine）を、カーソルのある行（cursorLine）より優先します。
  */
  const [hoverLine, setHoverLine] = useState<number | null>(null);
  const [cursorLine, setCursorLine] = useState<number | null>(null);

  const currentSampleId = PY_SAMPLES.find((s) => s.source === python)?.id ?? "";
  const isBlank = python.trim() === "";
  // 訳したあとに Python を書き換えたら、結果は「古い」。行の印は、行がずれて別の行を指すので出さない
  const isStale = translation !== null && translation.python !== python;
  const result = translation?.result ?? null;

  const errorLines = result && !result.ok && !isStale ? result.errors.map((e) => e.line).filter((n) => n > 0) : [];

  // 指している擬似言語の行と、それに対応する Python の行（対応がなければ 0）
  const pointedLine = hoverLine ?? cursorLine;
  const pointedPyLine =
    result && result.ok && !isStale && pointedLine !== null ? (result.lineMap[pointedLine - 1] ?? 0) : 0;

  /**
   * Python を書き換える（入力欄の変更・見本の選択の両方から呼ぶ）。画面に反映し、このブラウザに保存する。
   *
   * @param next 新しい Python のプログラム
   */
  function updatePython(next: string) {
    setEdited(next);
    savePythonSource(next);
  }

  /**
   * 見本を選んだとき：Python を、見本のものに入れ替える。
   *
   * @param sampleId 選んだ見本の名前（「自分で書いたプログラム」を選んだときは空文字）
   */
  function chooseSample(sampleId: string) {
    const sample = PY_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) return;
    // 自分で書いた Python があるときは、消してよいかを確かめる（まちがえて選んで、書いたものを失わないように）
    const hasOwnProgram = !isBlank && currentSampleId === "";
    if (hasOwnProgram && !window.confirm("いま書いている Python は消えます。見本に入れ替えますか？")) return;
    updatePython(sample.source);
  }

  /** 「擬似言語に訳す」を押したとき。訳すだけなので、実行の回数は数えない */
  function translate() {
    if (isBlank) return;
    let next: TranslateResult;
    try {
      // Python はサーバーに送らず、ブラウザの中の関数に文字として渡すだけ（実行はしない）
      next = translatePython(python, { arrayBase });
    } catch {
      /*
        訳す関数は、訳せないときもエラーを「値」として返す決まりなので、ここには来ないはずです。
        それでも、思わぬ書き方で例外が起きたときに、画面ごと止まらないよう、受け止めて知らせます。
      */
      next = {
        ok: false,
        errors: [{ line: 0, message: "訳している途中で、思わぬ問題が起きました。書き方を少し変えて、もう一度試してください。" }],
      };
    }
    setHoverLine(null);
    setCursorLine(null);
    setTranslation((prev) => ({ id: (prev?.id ?? 0) + 1, python, base: arrayBase, result: next }));
  }

  return (
    <div className="space-y-6">
      <p className="text-sm">
        Python のプログラムを、擬似言語に訳します。何回でも無料で訳せます。訳した擬似言語は、実行の欄に入れて動かせます。
      </p>

      {/* md: 以上（タブレット・パソコンの幅）では、左に Python、右に擬似言語を並べる。スマホ幅では上下に並ぶ */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* ---- 左：Python を書く ---- */}
        <Card as="section" aria-labelledby={`${id}-py-heading`} className="min-w-0">
          <h2 id={`${id}-py-heading`} className="section-title mb-3">
            Python を書く
          </h2>

          <div className="mb-4 flex flex-col text-sm">
            <label htmlFor={`${id}-py-sample`} className="mb-1 font-bold">
              見本の Python
            </label>
            <select
              id={`${id}-py-sample`}
              value={currentSampleId}
              onChange={(e) => chooseSample(e.target.value)}
              className={FIELD_CLASS}
            >
              <option value="">（自分で書いたプログラム）</option>
              {PY_SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <ProgramEditor
            id={`${id}-python`}
            label="Python のプログラム"
            value={python}
            onChange={updatePython}
            errorLines={errorLines}
            highlightLine={pointedPyLine > 0 ? pointedPyLine : null}
            indentWidth={4}
            gutterTestId="py-line-numbers"
          />

          {/* 配列の要素番号の始まり。実行のタブと同じ設定（どちらで変えても、両方に反映される） */}
          <fieldset className="mt-4 text-sm">
            <legend className="mb-1 font-bold">配列の要素番号の始まり（訳すときに使います）</legend>
            <div className="flex flex-wrap gap-x-6">
              {([1, 0] as const).map((base) => (
                <label key={base} className="inline-flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name={`${id}-py-array-base`}
                    checked={arrayBase === base}
                    onChange={() => onArrayBaseChange(base)}
                    className="size-5"
                  />
                  {base === 1 ? "1 から（試験の問題に多い形）" : "0 から（Python と同じ）"}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-4">
            <Button size="lg" onClick={translate} disabled={isBlank}>
              擬似言語に訳す
            </Button>
          </div>
          <p className="mt-3 text-sm text-sub">
            書いた Python は、サーバーには送りません。このブラウザの中で、決まった規則で文字を置き換えて訳すだけで、
            Python として実行することもありません。次に開いたときに続きから書けるよう、このブラウザに保存します。
          </p>
        </Card>

        {/* ---- 右：訳した擬似言語 ---- */}
        <section aria-labelledby={`${id}-out-heading`} className="min-w-0">
          <h2 id={`${id}-out-heading`} className="section-title mb-3">
            訳した擬似言語
          </h2>
          {/* role="status" ＝ 訳し終わって中の文が変わったら、読み上げソフトが読む（枠は、訳す前から置いておく） */}
          <p role="status" className="mb-3 text-sm" data-testid="py-status">
            {translation === null
              ? "まだ訳していません。「擬似言語に訳す」を押すと、ここに出ます。"
              : `${translation.id}回目の翻訳：${translation.result.ok ? "訳せました。" : "訳せない書き方がありました。"}`}
          </p>
          {isStale && (
            <p className="mb-3 text-sm text-sub">
              <span aria-hidden="true">⚠︎ </span>
              訳したあとに Python を書き換えました。もう一度「擬似言語に訳す」を押すと、いまの Python で訳し直します。
            </p>
          )}

          {result && !result.ok && (
            // Notice の error は、記号「×」と role="alert"（読み上げソフトがすぐに読む）が自動で付く
            <Notice kind="error" title="訳せない書き方がありました" data-testid="py-errors">
              <ul className="list-disc space-y-1 pl-5">
                {result.errors.map((e, i) => (
                  // break-words ＝ 長い言葉でも枠の中で折り返す（スマホ幅で、はみ出さないように）。
                  // 訳す関数のエラーの文は「3行目：」で始まる決まりなので、ここでは行番号を足さずにそのまま出す
                  <li key={i} className="break-words">
                    {e.message}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm">Python の欄の、その行の番号に「×」の印を付けています。</p>
            </Notice>
          )}

          {result && result.ok && (
            <TranslatedView
              key={translation?.id}
              id={`${id}-pseudo`}
              pseudo={result.pseudo}
              lineMap={result.lineMap}
              notes={result.notes}
              base={translation?.base ?? 1}
              pointedLine={isStale ? null : pointedLine}
              pointedPyLine={pointedPyLine}
              onHoverLine={setHoverLine}
              onCursorLine={setCursorLine}
              onSend={() => onSend(result.pseudo, translation?.base ?? 1)}
            />
          )}
        </section>
      </div>

      <PythonSyntaxHelp />
    </div>
  );
}

/**
 * 訳した擬似言語を、行番号（もとの Python の行）つきで表示し、実行の欄へ送るボタンを出す。
 *
 * @param props.id 表示欄の id
 * @param props.pseudo 訳した擬似言語
 * @param props.lineMap 擬似言語の各行が、Python の何行目から来たか（0番目が1行目。対応がない行は 0）
 * @param props.notes 訳すときに補ったこと
 * @param props.base 訳したときの「配列の要素番号の始まり」
 * @param props.pointedLine いま指している擬似言語の行（印を付ける）。なければ null
 * @param props.pointedPyLine pointedLine に対応する Python の行（なければ 0）
 * @param props.onHoverLine マウスを乗せた行が変わったときに呼ぶ関数（外れたら null）
 * @param props.onCursorLine カーソルのある行が変わったときに呼ぶ関数（欄から出たら null）
 * @param props.onSend 「この擬似言語を実行欄に入れる」を押したときに呼ぶ関数
 *
 * ■ 表示のしかた
 *   書き換えのできない（readOnly の）textarea に入れています。ふつうの文字の並びより、
 *   キーボードでカーソルを上下に動かせる・まとめて選んでコピーできる、という良さがあるためです。
 *   行番号の列は、ProgramEditor と同じく、textarea の横に並べています。
 */
function TranslatedView({
  id,
  pseudo,
  lineMap,
  notes,
  base,
  pointedLine,
  pointedPyLine,
  onHoverLine,
  onCursorLine,
  onSend,
}: {
  id: string;
  pseudo: string;
  lineMap: number[];
  notes: string[];
  base: 0 | 1;
  pointedLine: number | null;
  pointedPyLine: number;
  onHoverLine: (line: number | null) => void;
  onCursorLine: (line: number | null) => void;
  onSend: () => void;
}) {
  const lines = pseudo.split("\n");

  /**
   * カーソルの位置が変わったとき（クリック・矢印キー・選択）：カーソルのある行を求めて知らせる。
   * selectionStart ＝ カーソルが、先頭から何文字目にあるか。そこまでの改行の数＋1 が、行番号になる。
   */
  function onSelect(e: SyntheticEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    onCursorLine(el.value.slice(0, el.selectionStart).split("\n").length);
  }

  /**
   * マウスが動いたとき：マウスのある行を求めて知らせる。
   * 欄の中では縦にスクロールしない（高さを行数に合わせている）ので、上からの位置を1行の高さで割れば、行が分かる。
   * offsetY ＝ 欄の上の端から、マウスまでの縦の距離（px）。
   */
  function onMouseMove(e: MouseEvent<HTMLTextAreaElement>) {
    const line = Math.floor((e.nativeEvent.offsetY - PADDING_TOP_PX) / LINE_HEIGHT_PX) + 1;
    onHoverLine(line >= 1 && line <= lines.length ? line : null);
  }

  // 読み上げソフト向けに、いま指している行の対応を文で知らせる（行番号の列は aria-hidden で読ませないため）
  const pointedText =
    pointedLine === null
      ? "擬似言語の行にカーソルを置くか、マウスを乗せると、もとの Python の行に印「▶」が付きます。"
      : pointedPyLine > 0
        ? `擬似言語の ${pointedLine} 行目は、Python の ${pointedPyLine} 行目から訳しました。`
        : `擬似言語の ${pointedLine} 行目は、訳すときに補った行です（対応する Python の行はありません）。`;

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={id} className="mb-1 block text-sm font-bold">
          訳した擬似言語（左の「←Py」は、もとの Python の行番号）
        </label>
        <div className="flex rounded-md border border-line bg-paper font-mono text-base leading-6">
          {/* もとの Python の行番号。aria-hidden（読み上げは、下の role="status" の文で伝える） */}
          <div
            aria-hidden="true"
            className="shrink-0 select-none rounded-l-md border-r border-line bg-bg py-2 text-right text-xs leading-6 text-sub"
            data-testid="py-line-map"
          >
            {lines.map((_, i) => {
              const from = lineMap[i] ?? 0;
              const isPointed = i + 1 === pointedLine;
              return (
                <div key={i} className={`h-6 px-2 whitespace-nowrap ${isPointed ? "bg-sel font-bold text-white" : ""}`}>
                  {/* 対応する Python の行がない（訳すときに補った）行は「補」と出す */}
                  {isPointed ? "▶" : ""}
                  {from > 0 ? `←Py ${from}` : "補"}
                </div>
              );
            })}
          </div>
          <textarea
            id={id}
            value={pseudo}
            readOnly
            rows={lines.length + 1}
            wrap="off"
            spellCheck={false}
            onSelect={onSelect}
            onBlur={() => onCursorLine(null)}
            onMouseMove={onMouseMove}
            onMouseLeave={() => onHoverLine(null)}
            aria-describedby={`${id}-pointed`}
            data-testid="py-pseudo"
            className="block min-w-0 flex-1 resize-none overflow-x-auto whitespace-pre rounded-r-md bg-paper px-2 py-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          />
        </div>
        <p id={`${id}-pointed`} role="status" className="mt-2 text-sm text-sub" data-testid="py-pointed">
          {pointedText}
        </p>
      </div>

      {notes.length > 0 && (
        <Card>
          <h3 className="mb-2 font-bold">訳すときに補ったこと</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm" data-testid="py-notes">
            {notes.map((note, i) => (
              <li key={i} className="break-words">
                {note}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div>
        <Button onClick={onSend}>この擬似言語を実行欄に入れる</Button>
        <p className="mt-2 text-sm text-sub">
          「擬似言語を書いて実行」の欄に入れます。<strong className="text-ink">いまその欄に書いてあるプログラムは上書きされます。</strong>
          配列の要素番号は、訳したときの設定（{base} から）で実行します。入れただけでは、実行の回数は減りません。
        </p>
      </div>
    </div>
  );
}

/**
 * 訳せる書き方・訳せない書き方の説明（折りたたみ）。
 * details と summary ＝ 押すと開く・閉じる「折りたたみ」を作る HTML の要素。JavaScript なしで動き、キーボードでも開けます。
 */
function PythonSyntaxHelp() {
  return (
    <details className="rounded-lg border border-line bg-paper">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-bold text-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel">
        訳せる Python・訳せない Python を見る
      </summary>
      <div className="space-y-3 border-t border-line p-4 text-sm">
        <div>
          <h3 className="font-bold">訳せる書き方</h3>
          <ul className="mt-1 list-disc space-y-1 pl-6">
            <li>代入（+= なども）、計算（+ - * / // % **）、比べる（== != &lt; &lt;= &gt; &gt;=）、and・or・not</li>
            <li>
              if・elif・else、while、for（range を使う形・リストの要素を順に取り出す形・
              <code className="font-mono">for i, x in enumerate(a)</code>）、break
            </li>
            <li>
              def で作った関数と return、global、<code className="font-mono">{'if __name__ == "__main__":'}</code>
            </li>
            <li>
              リスト（[1, 2, 3]、a[i]、二次元の a[i][j]、len・append・pop・insert(0, x)）、print、abs・max・min・int・str など
            </li>
            {/*
              ここから下の4つは、2026-12-13 に訳せるようにした書き方（shared/py2pseudo/desugar.ts と emitter.ts の emitClass）。
              内包表記・sum・in・条件式は、擬似言語に同じ書き方がないので、for 文や if 文に開いて訳す。
            */}
            <li>
              class（<code className="font-mono">__init__</code>・<code className="font-mono">self.x</code>
              ・メソッド。「クラス: 名前」の形に訳します）と、継承（<code className="font-mono">class 子(親):</code>・
              <code className="font-mono">super().__init__(…)</code>・<code className="font-mono">super().名前(…)</code>
              。クラス変数は除く）
            </li>
            <li>
              リスト内包表記（<code className="font-mono">b = [x * 2 for x in a if x &gt; 0]</code>。for に開きます）、
              sum(a)・max(a)・min(a)、<code className="font-mono">x in a</code>・<code className="font-mono">x not in a</code>
              （リストだけ）
            </li>
            <li>
              <code className="font-mono">a if 条件 else b</code>（代入の右・return・print の引数）、
              <code className="font-mono">a = b = 0</code>、<code className="font-mono">x is None</code>
            </li>
            {/* f 文字列は「文字列を + でつなぐ形」に訳す（shared/py2pseudo/emitter.ts の exFString）。書式の指定は訳せない */}
            <li>
              f 文字列（<code className="font-mono">{'f"x={x}"'}</code>。<code className="font-mono">{"{x:.2f}"}</code>{" "}
              のような書式の指定は除く）
            </li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold">訳せない書き方</h3>
          <ul className="mt-1 list-disc space-y-1 pl-6">
            <li>
              import、辞書（<code className="font-mono">{'{"a": 1}'}</code>）、スライス（a[1:3]）、continue、try、タプル、
              lambda、親クラスを2つ並べる継承、while の条件に書いた in、f 文字列の書式（
              <code className="font-mono">{"{x:.2f}"}</code>）など
            </li>
          </ul>
          <p className="mt-1">訳せない書き方があると、その行の番号と理由をお知らせします。</p>
        </div>
        <p className="text-sub">
          型（整数型など）は、値の使われ方から推し量って補っています。配列の要素番号を 1 から数える設定のときは、
          Python と同じ結果になるよう、要素番号や繰返しの範囲を直して訳します。直したところは「訳すときに補ったこと」に出ます。
        </p>
      </div>
    </details>
  );
}
