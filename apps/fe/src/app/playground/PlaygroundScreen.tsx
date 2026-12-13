"use client";
/*
  ================================================================
  PlaygroundScreen：擬似言語を書いて、ブラウザの中だけで実行する画面
  ================================================================
  "use client" ＝ ブラウザで動く部品。入力欄の文字やボタンの操作に合わせて表示を変え、
  localStorage（ブラウザの保存場所）を読み書きするので、サーバーではなくブラウザで動かします。

  ■ 画面の流れ
    1. プログラムを書く（または、見本を選ぶ）
    2. 「どれを実行するか」を選ぶ（上から順に実行するか、手続・関数を1つ呼ぶか。関数なら引数も入力する）
    3. 「実行する」を押す → 実行エンジン（shared/pseudo/ の runPseudo）が動く
    4. 出力・戻り値・トレース表（1行ごとの変数の値）・エラーを表示する
    5. プログラムの欄のすぐ下の「1行ずつ進める」（TraceStepper.tsx。2026-11-21 に追加）で、実行した順に1手順ずつ進め・戻し、
       プログラムの欄のその行に ▶ を付けて、その時点の変数の値を見る

  ■ 2つのタブ（2026-11-15 に「Python から訳す」を追加）
    ・「擬似言語を書いて実行」… 上の 1〜4 の流れ（はじめから開いているタブ）
    ・「Python から訳す」……… Python のプログラムを擬似言語に訳す（PythonTranslator.tsx）。
      訳した擬似言語は「この擬似言語を実行欄に入れる」で、こちらのタブの欄に送り、そのまま実行できる。
    ・タブを切り替えても、見えていないほうの中身（書いたプログラムや結果）は消さずに残す（hidden で隠すだけ）。

  ■ セキュリティ
    ・利用者が書いたプログラムは、サーバーに送りません。実行エンジンはブラウザに届いた JavaScript で、
      この画面の中だけで動きます。保存も、このブラウザの localStorage だけです。
      サーバーで利用者のプログラムを動かすと、サーバーの中のデータを読まれたり、止まらない処理で
      サーバーを重くされたりするおそれがあるので、そもそも送らない作りにしています。
    ・出力やエラーの文字列には、利用者が書いた文字（変数名・文字列）がそのまま入ります。
      これらは React の文字（{…}）として表示します。React は文字を HTML として解釈せずに表示するので、
      <script> のような文字が入っていても、ただの文字として出るだけです。
      HTML をそのまま差し込む dangerouslySetInnerHTML は使いません。
    ・終わらない繰返しを書いても、実行エンジンが文の数の上限（maxSteps）で必ず止めます。
      上限がないと、ブラウザが固まって、タブを閉じるしかなくなるためです。

  ■ 回数の制限はない（2026-11-16 開発者の決定）
    はじめは「無料は1日5回まで、有料会員は何回でも」でしたが、有料プランをやめたので、だれでも何回でも実行できます。
    実行はブラウザの中だけで行うので、何回実行しても、サーバーの費用は増えません。
    （回数を数えていたころのコードは、ブランチ paid-version に残しています）

  ■ 表示の食い違い（ハイドレーションのエラー）を防ぐ
    最初の HTML はサーバーで作られ、そのあとブラウザで同じ部品が動き直します（ハイドレーション）。
    サーバーには localStorage がないので、保存してあったプログラムは、ブラウザで表示が
    始まってから（useMounted が true になってから）読みます。それまでは「確認しています…」と出します。
*/

import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { ProgramEditor } from "./ProgramEditor";
import { PseudoToPython } from "./PseudoToPython";
import { PythonTranslator } from "./PythonTranslator";
import { PAGE_SIZE, ShowMore } from "./ShowMore";
import { TabFromQuery } from "./TabFromQuery";
import { TraceStepper } from "./TraceStepper";
import { TraceTable } from "./TraceTable";

import {
  // formatPseudoValue ＝ 値（戻り値）を、トレース表と同じ形の文字列にする（インスタンス・小数の丸めにも対応）
  formatPseudoValue,
  parsePseudo,
  runPseudo,
  type ProcedureInfo,
  type PseudoValue,
  type RunResult,
} from "../../../shared/pseudo";
import { Button } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { ARGS_MAX_LENGTH, parseArgs } from "@/lib/playground-args";
import { groupSamplesByCategory, PLAYGROUND_SAMPLES } from "@/lib/playground-samples";
import { clearImport, peekImport } from "@/lib/playground-import";
import { loadSource, saveSource } from "@/lib/playground-storage";
import { useMounted } from "@/lib/use-mounted";

/** 「上から順に実行」を表す値（手続・関数の名前は空文字にならないので、空文字を使う） */
const TOP_LEVEL = "";

/**
 * 入力欄・選択欄の共通のクラス（高さ 44px 以上。フォーカスの枠は消さず、はっきり出す）。
 * text-base ＝ 文字の大きさを 16px にする。欄を囲む text-sm（14px）を受け継がないように、ここで決めます。
 * iPhone の Safari は、16px より小さい欄を選ぶと画面を勝手に拡大し、横にずれて使いにくくなるためです。
 */
const FIELD_CLASS =
  "min-h-11 w-full rounded-md border border-line bg-paper p-2 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 見本を分野ごとにまとめたもの（選択欄の <optgroup> に使う）。
 * 見本の一覧は変わらないので、描き直すたびにまとめ直さず、ファイルを読み込んだときに1回だけ作ります。
 */
const SAMPLE_GROUPS = groupSamplesByCategory();

/** エラーの種類を、画面に出す言葉にしたもの（色だけでなく、文字で種類を伝える） */
const ERROR_KIND_LABELS = {
  syntax: "文法の誤り",
  runtime: "実行中の誤り",
  limit: "上限を超えたので、止めました",
} as const;

/** タブの種類：pseudo＝擬似言語を書いて実行、python＝Python から訳す */
type Tab = "pseudo" | "python";

/** タブの並び（[種類, 画面に出す名前]）。左から、この順に並ぶ */
const TABS: [Tab, string][] = [
  ["pseudo", "擬似言語を書いて実行"],
  ["python", "Python から訳す"],
];

/** 1回の実行の記録（結果と、そのとき実行したプログラム） */
type Run = {
  /** 何回目の実行か。結果の表示を作り直す目印（key）に使う */
  id: number;
  /** 実行したプログラム。あとで書き換えられたら、エラーの行の印を消すために覚えておく */
  source: string;
  /** 実行エンジンが返した結果 */
  result: RunResult;
};

/**
 * 手続・関数を、選択肢に出す文字にする。
 *
 * @param p 手続・関数の見出し（parsePseudo の結果）
 * @returns 例：「関数 gcd(整数型: a, 整数型: b)」「手続 show(整数型の配列: data)」
 */
function procedureLabel(p: ProcedureInfo): string {
  const params = p.params.map((param) => `${param.type}: ${param.name}`).join(", ");
  // 値を返すものを「関数」、返さないものを「手続」と呼ぶ（IPA の記述形式の呼び方）
  return `${p.returnType ? "関数" : "手続"} ${p.name}(${params})`;
}

/** 擬似言語を動かす画面（受け取る値はない） */
export function PlaygroundScreen() {
  const mounted = useMounted();

  /*
    プログラム。edited は「この画面で書き換えた値」で、書き換えるまでは null。
    書き換えていない間は、保存してあったプログラム（なければ、最初の見本）を表示します。
    useMemo ＝ 計算の結果を覚えておき、[ ] の中の値が変わったときだけ計算し直すしくみ。
    ここでは、localStorage を読むのを、表示が始まったとき（mounted が true になったとき）の1回だけにします。
  */
  const [edited, setEdited] = useState<string | null>(null);
  const stored = useMemo(() => (mounted ? loadSource() : null), [mounted]);
  /*
    解説の「このプログラムを実行する」のリンクから来たとき（2026-12-13）は、その問題のプログラムを最初に出します
    （src/lib/playground-import.ts）。読むのは保存してあったプログラムと同じく、表示が始まったときの1回だけです。
  */
  const imported = useMemo(() => (mounted ? peekImport() : null), [mounted]);
  // 問題のプログラムを読み込んだことを知らせる枠を、閉じたかどうか（「元のプログラムに戻す」「閉じる」で true）
  const [importClosed, setImportClosed] = useState(false);
  const source = edited ?? imported?.source ?? stored ?? PLAYGROUND_SAMPLES[0].source;

  /*
    読み込んだら、置き場所から消して（再読み込みで何度も入れ替わらないように）、いつものプログラムとして保存する
    （次に開いたときも、続きから書けるように）。前に書いていたプログラムは stored に残っているので、
    「元のプログラムに戻す」で戻せます。
  */
  useEffect(() => {
    if (imported === null) return;
    clearImport();
    saveSource(imported.source);
  }, [imported]);

  const [arrayBase, setArrayBase] = useState<0 | 1>(1); //      配列の要素番号の始まり
  const [choice, setChoice] = useState<string>(TOP_LEVEL); //   選んだ「どれを実行するか」
  const [argsText, setArgsText] = useState(""); //              引数の入力欄の文字
  const [argsError, setArgsError] = useState<string | null>(null); // 引数が読めなかったときの文
  const [run, setRun] = useState<Run | null>(null); //          最後の実行の結果
  /*
    ステップ実行で、いま見ている手順の番号（0 から数える）。null は「ステップ実行を閉じている」。
    実行するたびに 0（最初の手順）に戻し、プログラムを書き換えたら null にして閉じます（updateSource）。
  */
  const [stepPos, setStepPos] = useState<number | null>(null);
  /*
    トレース表の「順番」を押した回数。押すたびに 1 増やし、下の useEffect が、描き直しが終わってから
    ステップ実行の枠までスクロールする合図にします。
    「スクロールする予定か」を true/false で覚える方法だと、いま見ている手順と同じ「順番」を押したとき、
    stepPos が変わらず描き直しが起きないので、予定が残ったままになり、次に「実行する」や「1つ進む」を
    押したときに、思いがけずページが動いてしまいます。回数なら、同じ手順を押しても必ず変わります。
  */
  const [stepperScrollRequest, setStepperScrollRequest] = useState(0);

  // useId ＝ ほかの部品と重ならない id を作るフック。<label> と入力欄を結ぶのに使う
  const id = useId();

  const [tab, setTab] = useState<Tab>("pseudo"); // いま開いているタブ
  /*
    「Python から訳す」のタブを開く関数（URL の ?tab=python で呼ばれる。TabFromQuery.tsx）。
    useCallback ＝ 関数を、描き直しのたびに作り直さずに使い回すフック。
    作り直すと、TabFromQuery の useEffect が「関数が変わった」と見て、そのたびに動いてしまうためです。
  */
  const openPythonTab = useCallback(() => setTab("python"), []);
  /*
    「タブを切り替えたあとで、擬似言語の欄にフォーカスを移す」予定があるかどうか。
    隠れている（hidden の）欄にはフォーカスを移せないので、タブが切り替わって表示されてから移します（下の useEffect）。
    画面の表示には関係しないので、useState ではなく useRef で覚えます。
  */
  const focusEditorAfterSwitch = useRef(false);

  useEffect(() => {
    if (tab !== "pseudo" || !focusEditorAfterSwitch.current) return;
    focusEditorAfterSwitch.current = false;
    document.getElementById(`${id}-source`)?.focus();
  }, [tab, id]);

  /*
    文法だけを先に確かめて、「どれを実行するか」の選択肢を作る（実行はしない）。
    1文字書くたびに確かめ直しますが、プログラムは長くても2万文字なので、すぐ終わります。
  */
  const parsed = useMemo(() => parsePseudo(source), [source]);
  const procedures = parsed.ok ? parsed.procedures : [];
  const options = parsed.ok ? [...(parsed.hasTopLevel ? [TOP_LEVEL] : []), ...procedures.map((p) => p.name)] : [];
  // 選んでいたものが、書き換えたあとのプログラムにもうなければ、先頭の選択肢にする
  const target = options.includes(choice) ? choice : (options[0] ?? TOP_LEVEL);
  const targetProcedure = target === TOP_LEVEL ? undefined : procedures.find((p) => p.name === target);
  const needsArgs = targetProcedure !== undefined && targetProcedure.params.length > 0;

  // いまのプログラムが、見本のどれかと同じなら、その見本を選択欄に表示する（書き換えたら「選ぶ」に戻る）
  const currentSample = PLAYGROUND_SAMPLES.find((s) => s.source === source);
  const currentSampleId = currentSample?.id ?? "";

  const isBlank = source.trim() === "";
  const nothingToRun = parsed.ok && options.length === 0;
  // 保存してあったプログラムを読み終える（表示が始まる）までは、押せないようにする
  const canRun = mounted && !isBlank && !nothingToRun;

  // エラーの行の印は、実行したあとにプログラムを書き換えたら消す（行がずれて、ちがう行を指してしまうため）
  const errorLine = run && !run.result.ok && run.source === source ? run.result.error.line : null;

  /*
    ステップ実行で使うトレース。開いていない・記録がない（文法の誤りで実行していない）・実行したあとに
    プログラムを書き換えた、のどれかなら null（ステップ実行の枠も、▶ の印も出さない）。
    書き換えたかどうか（run.source === source）も見るのは、エラーの行の印と同じ理由です
    （行がずれて、▶ がちがう行を指してしまうため）。
  */
  const stepTrace =
    run !== null && stepPos !== null && run.source === source && run.result.trace.length > 0 ? run.result.trace : null;
  // ▶ を付ける行。エラーの行（×）と重なったときは、ProgramEditor がエラーの印を優先する
  const stepLine = stepTrace !== null && stepPos !== null ? (stepTrace[Math.min(stepPos, stepTrace.length - 1)]?.line ?? null) : null;

  /*
    トレース表の「順番」を押したあと、ステップ実行の枠が見えるところまでスクロールする。
    トレース表は「実行の結果」の中、ステップ実行の枠はプログラムの欄のすぐ下で、スマホ幅では上下に離れているためです。
    block: "nearest" ＝ 枠が画面に入る最小のスクロールにする（下から来たときは、枠が画面の下端に来るので、
    その上のプログラムの欄の ▶ も一緒に見えやすい）。
    フォーカスは移しません。キーボードの人が、表の中で続けて別の行を選べるようにするためです。
  */
  useEffect(() => {
    if (stepperScrollRequest === 0) return; // まだ一度も「順番」を押していない（はじめて描いたとき）
    document.getElementById(`${id}-stepper`)?.scrollIntoView({ block: "nearest" });
  }, [stepperScrollRequest, id]);

  /**
   * プログラムを書き換える（入力欄の変更・見本の選択の両方から呼ぶ）。
   * 画面に反映し、次に開いたときに戻せるよう、このブラウザに保存する。
   *
   * @param next 新しいプログラム
   */
  function updateSource(next: string) {
    setEdited(next);
    saveSource(next);
    /*
      ステップ実行を閉じて、▶ の印も消す。記録（trace）の行番号は、実行したときのプログラムの行番号なので、
      行を足したり消したりしたあとに印を残すと、ちがう行を指してしまうためです。もう一度「実行する」を押すと開きます。
    */
    setStepPos(null);
  }

  /**
   * トレース表の「順番」を押したとき：ステップ実行をその手順に移す（閉じていたら開く）。
   *
   * @param index 手順の番号（0 から数える）
   */
  function selectStep(index: number) {
    setStepPos(index);
    setStepperScrollRequest((n) => n + 1);
  }

  /**
   * 見本を選んだとき：プログラム・設定・引数を、見本のものに入れ替える。
   *
   * @param sampleId 選んだ見本の名前（「選ぶ」に戻したときは空文字）
   */
  function chooseSample(sampleId: string) {
    const sample = PLAYGROUND_SAMPLES.find((s) => s.id === sampleId);
    if (!sample) return;
    /*
      自分で書いたプログラムがあるときは、消してよいかを確かめる（まちがえて選んで、書いたものを失わないように）。
      見本のまま・空のときは、消えて困るものがないので、確かめずに入れ替える。
    */
    const hasOwnProgram = !isBlank && currentSampleId === "";
    if (hasOwnProgram && !window.confirm("いま書いているプログラムは消えます。見本に入れ替えますか？")) return;

    updateSource(sample.source);
    setArrayBase(1); // 見本は、配列の要素番号が 1 から始まる前提で書いてある
    setChoice(sample.entry ?? TOP_LEVEL);
    setArgsText(sample.args);
    setArgsError(null);
    setRun(null);
  }

  /**
   * 「Python から訳す」のタブで「この擬似言語を実行欄に入れる」を押したとき：
   * 訳した擬似言語を、このタブのプログラムの欄に入れて（いまの内容は上書き）、タブを切り替え、欄にフォーカスを移す。
   * ここでは実行はしません（実行するのは、このあと「実行する」を押したときだけ）。
   *
   * @param pseudo 訳した擬似言語
   * @param base 訳したときの「配列の要素番号の始まり」（実行のときも同じ設定にしないと、要素番号がずれるため）
   */
  function receiveTranslation(pseudo: string, base: 0 | 1) {
    updateSource(pseudo);
    setArrayBase(base);
    setChoice(TOP_LEVEL);
    setArgsText("");
    setArgsError(null);
    setRun(null); // 前のプログラムの結果を残すと、どのプログラムの結果か分からなくなるので消す
    focusEditorAfterSwitch.current = true;
    setTab("pseudo");
  }

  /*
    タブのキーボード操作：← → キーで隣のタブへ移る（WAI-ARIA のタブの決まり。src/app/single/SingleScreen.tsx と同じ）。
    選んでいるタブだけを Tab キーで止まる場所にし（tabIndex=0）、ほかは -1 にする。
    こうすると、Tab キー1回でタブの並びを抜けて、中身へ進める。
  */
  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const i = TABS.findIndex(([t]) => t === tab);
    const nextIndex = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    const nextTab = TABS[nextIndex][0];
    setTab(nextTab);
    document.getElementById(`${id}-tab-${nextTab}`)?.focus();
  }

  /** 「実行する」を押したとき */
  function execute() {
    if (!canRun) return;

    // 1. 関数を呼ぶなら、引数の入力を値に直す。読めなければ、実行せずに知らせる
    let entry: { name: string; args: PseudoValue[] } | undefined;
    if (targetProcedure) {
      const result = parseArgs(needsArgs ? argsText : "");
      if (!result.ok) {
        setArgsError(result.message);
        // 直す場所がすぐ分かるよう、引数の欄にフォーカスを移す（欄から誤りの文も読めるようにしてある）
        document.getElementById(`${id}-args`)?.focus();
        return;
      }
      entry = { name: targetProcedure.name, args: result.args };
    }
    setArgsError(null);

    /*
      2. 実行する。プログラムはサーバーに送らず、ブラウザの中の実行エンジンに渡すだけ。
         runPseudo は例外を投げず、文の数の上限（maxSteps。省略時は10万）で必ず止まる。
         traceDetail: true ＝ トレースの各行に「どの手続の何段目か」を足してもらう（トレース表の「どこ」の列と、
         値が変わったセルの印に使う。TraceTable.tsx）。ほかの画面（記事など）は渡さないので、今までの形のまま。
    */
    const result = runPseudo(source, { arrayBase, entry, traceDetail: true });

    setRun((prev) => ({ id: (prev?.id ?? 0) + 1, source, result }));
    // ステップ実行は、実行するたびに最初の手順から見せる（前の実行の位置は、ちがうプログラムの位置かもしれないため）
    setStepPos(0);
  }

  return (
    <div>
      {/* URL が ?tab=python なら「Python から訳す」のタブを開く（ヘッダーのリンクから来たとき。TabFromQuery.tsx の説明を参照） */}
      <Suspense fallback={null}>
        <TabFromQuery onPython={openPythonTab} />
      </Suspense>
      {/* 解説のリンクから来たときの知らせ（閉じるまで出す）。問題の ID は playground-import.ts で形を確かめてある */}
      {imported !== null && !importClosed && (
        <Notice kind="info" title="問題のプログラムを読み込みました" data-testid="playground-imported">
          <p>
            {imported.questionId !== "" && `問題 ${imported.questionId} の`}プログラムを、下の欄に入れました。
            {imported.hasBlanks && "空欄は［a］のように残してあるので、選んだ答えに書き換えてから実行してください。"}
            問題文の表で説明されているクラス・関数・初めの値などは入っていないので、必要なら書き足してください。
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {stored !== null && (
              <Button
                variant="secondary"
                className="text-sm"
                onClick={() => {
                  updateSource(stored);
                  setImportClosed(true);
                }}
              >
                前に書いていたプログラムに戻す
              </Button>
            )}
            <Button variant="secondary" className="text-sm" onClick={() => setImportClosed(true)}>
              閉じる
            </Button>
          </div>
        </Notice>
      )}
      {/* タブ。role="tablist"・"tab"・"tabpanel" は、読み上げソフトに「タブの切り替え」だと伝えるための属性 */}
      <div role="tablist" aria-label="使い方の切り替え" className="mb-4 flex gap-1 border-b-2 border-line">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            id={`${id}-tab-${t}`}
            type="button"
            role="tab"
            aria-selected={tab === t}
            aria-controls={`${id}-panel-${t}`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => setTab(t)}
            onKeyDown={onTabKeyDown}
            className={`-mb-0.5 min-h-11 rounded-t-md border-2 px-3 py-2 text-sm sm:px-4 sm:text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
              tab === t
                ? "border-line border-b-paper bg-paper font-bold text-navy"
                : "border-transparent text-sub hover:text-navy"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/*
        「Python から訳す」のタブの中身。hidden ＝ 見えなくする（読み上げソフトにも読ませない）。
        中身は消さずに隠すだけなので、タブを行き来しても、書いた Python や訳した結果が残ります。
      */}
      <div id={`${id}-panel-python`} role="tabpanel" aria-labelledby={`${id}-tab-python`} hidden={tab !== "python"}>
        <PythonTranslator arrayBase={arrayBase} onArrayBaseChange={setArrayBase} onSend={receiveTranslation} />
      </div>

      <div
        id={`${id}-panel-pseudo`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-pseudo`}
        hidden={tab !== "pseudo"}
        className="space-y-6"
      >
        {/* ---- プログラムを書く ---- */}
        <Card as="section" aria-labelledby={`${id}-editor-heading`}>
          <h2 id={`${id}-editor-heading`} className="section-title mb-3">
            プログラムを書く
          </h2>

          <div className="mb-4 flex flex-col text-sm">
            <label htmlFor={`${id}-sample`} className="mb-1 font-bold">
              見本のプログラム
            </label>
            {/*
              見本は分野ごとに <optgroup>（選択肢のまとまり。label が見出しになり、それ自体は選べない）でまとめる。
              見本が12個に増えたので、まとまりがないと、目当ての分野の見本を探しにくいためです。
              aria-describedby ＝ 下の「見どころ」の文を、この選択欄の説明として読み上げソフトに読ませる属性。
              見本を選んでいないとき（自分で書いたプログラム）は、見どころの文がないので付けない。
            */}
            <select
              id={`${id}-sample`}
              value={currentSampleId}
              onChange={(e) => chooseSample(e.target.value)}
              aria-describedby={currentSample ? `${id}-sample-point` : undefined}
              className={FIELD_CLASS}
            >
              <option value="">（自分で書いたプログラム）</option>
              {SAMPLE_GROUPS.map((group) => (
                <optgroup key={group.category} label={group.category}>
                  {group.samples.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {/* 選んだ見本の見どころ（実行したあと、トレース表のどこを見るとよいか） */}
            {currentSample && (
              <p id={`${id}-sample-point`} data-testid="playground-sample-point" className="mt-1 text-sub">
                見どころ：{currentSample.point}
              </p>
            )}
          </div>

          <ProgramEditor
            id={`${id}-source`}
            label="プログラム"
            value={source}
            onChange={updateSource}
            errorLines={errorLine === null ? [] : [errorLine]}
            highlightLine={stepLine}
            gutterTestId="playground-line-numbers"
          />

          {/* ステップ実行は、▶ を付けるプログラムの欄のすぐ下に置く（行の印と変数の値を、スクロールせずに見比べられるように） */}
          {run !== null && stepTrace !== null && stepPos !== null && (
            <TraceStepper
              id={`${id}-stepper`}
              trace={stepTrace}
              output={run.result.output}
              truncated={run.result.traceTruncated}
              position={stepPos}
              onMove={setStepPos}
            />
          )}

          <p className="mt-3 text-sm text-sub">
            書いたプログラムは、このブラウザの中だけで動きます。サーバーには送りません。
            次に開いたときに続きから書けるよう、このブラウザに保存します。
          </p>
        </Card>

        {/* ---- 設定と実行 ---- */}
        <Card as="section" aria-labelledby={`${id}-run-heading`}>
          <h2 id={`${id}-run-heading`} className="section-title mb-3">
            実行する
          </h2>

          {/* fieldset と legend ＝ ラジオボタンのまとまりと、その見出し。読み上げソフトが、何の選択かを読む */}
          <fieldset className="mb-4 text-sm">
            <legend className="mb-1 font-bold">配列の要素番号の始まり</legend>
            <div className="flex flex-wrap gap-x-6">
              {([1, 0] as const).map((base) => (
                <label key={base} className="inline-flex min-h-11 items-center gap-2">
                  <input
                    type="radio"
                    name={`${id}-array-base`}
                    checked={arrayBase === base}
                    onChange={() => setArrayBase(base)}
                    className="size-5"
                  />
                  {base === 1 ? "1 から（試験の問題に多い形）" : "0 から"}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mb-4 flex flex-col text-sm">
            <label htmlFor={`${id}-target`} className="mb-1 font-bold">
              どれを実行するか
            </label>
            {options.length > 0 ? (
              <select
                id={`${id}-target`}
                value={target}
                onChange={(e) => {
                  setChoice(e.target.value);
                  setArgsError(null);
                }}
                className={FIELD_CLASS}
              >
                {parsed.ok && parsed.hasTopLevel && <option value={TOP_LEVEL}>上から順に実行（手続・関数の外の文）</option>}
                {procedures.map((p, i) => (
                  <option key={`${p.name}-${i}`} value={p.name}>
                    {procedureLabel(p)}
                  </option>
                ))}
              </select>
            ) : (
              // 選べないときも、同じ id の欄を置いておく（<label> の結び先がなくならないように）
              <select id={`${id}-target`} disabled className={`${FIELD_CLASS} disabled:opacity-60`}>
                <option>
                  {parsed.ok ? "実行する文がありません" : "文法の誤りがあるので、いまは選べません"}
                </option>
              </select>
            )}
            {!parsed.ok && !isBlank && (
              <p className="mt-1 text-sub">「実行する」を押すと、誤りのある行が分かります。</p>
            )}
          </div>

          {needsArgs && targetProcedure && (
            <div className="mb-4 flex flex-col text-sm">
              <label htmlFor={`${id}-args`} className="mb-1 font-bold">
                引数（{targetProcedure.params.map((p) => `${p.type}: ${p.name}`).join(", ")}）
              </label>
              <input
                id={`${id}-args`}
                type="text"
                value={argsText}
                onChange={(e) => setArgsText(e.target.value)}
                maxLength={ARGS_MAX_LENGTH}
                // 入力の自動修正を止める（" が全角に変わったり、先頭が大文字になったりすると、値として読めなくなるため）
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                // 読めなかったときは、誤りの文も欄の説明に加える（あとで欄に戻ったときにも、なぜ誤りかが読み上げられるように）
              aria-describedby={argsError !== null ? `${id}-args-hint ${id}-args-error` : `${id}-args-hint`}
                aria-invalid={argsError !== null}
                className={`${FIELD_CLASS} font-mono`}
              />
              <p id={`${id}-args-hint`} className="mt-1 text-sub">
                擬似言語の書き方で、コンマで区切って入力できます。例：
                <code className="font-mono">{'{3, 8, 5}, 13'}</code>　文字列は
                <code className="font-mono">{'"abc"'}</code>、論理は <code className="font-mono">true</code>・
                <code className="font-mono">false</code>
              </p>
              {argsError !== null && (
                <p id={`${id}-args-error`} role="alert" className="mt-1 font-bold text-ng" data-testid="playground-args-error">
                  <span aria-hidden="true">× </span>
                  引数が読めませんでした：{argsError}
                </p>
              )}
            </div>
          )}

          <Button size="lg" onClick={execute} disabled={!canRun}>
            実行する
          </Button>
        </Card>

        {/* ---- 結果 ---- */}
        <section aria-labelledby={`${id}-result-heading`}>
          <h2 id={`${id}-result-heading`} className="section-title mb-3">
            実行の結果
          </h2>
          {/* 実行のたびに中の文が変わるので、読み上げソフトに「終わった」ことが伝わる（枠は、実行の前から置いておく） */}
          <p role="status" className="mb-3 text-sm" data-testid="playground-status">
            {run === null
              ? "まだ実行していません。「実行する」を押すと、ここに結果が出ます。"
              : `${run.id}回目の実行：${statusText(run.result)}`}
          </p>
          {/* key ＝ 部品を見分ける目印。実行のたびに変えて、「続きを表示」で増やした行数を最初に戻す */}
          {run !== null && (
            <RunResultView
              key={run.id}
              result={run.result}
              // 実行したあとにプログラムを書き換えていたら、表から移れないようにする（行がずれて、ちがう行に ▶ が付くため）
              onSelectStep={run.source === source ? selectStep : undefined}
              currentStep={stepTrace !== null && stepPos !== null ? stepPos : undefined}
            />
          )}
        </section>

        {/* ---- Python に訳す（2026-12-13。PseudoToPython.tsx） ---- */}
        <PseudoToPython source={source} arrayBase={arrayBase} headingId={`${id}-py-heading`} />
      </div>
    </div>
  );
}

/**
 * 実行の結果を、ひとことの文にする（「◯回目の実行：」のあとに続ける文。読み上げソフトも読む）。
 *
 * @param result 実行エンジンが返した結果
 * @returns 例：「最後まで実行しました。実行した文の数：12」
 *
 * 文法の誤りのときは、そもそも実行を始めていないので「途中で止まりました」とは言わず、
 * 実行しなかったことを伝えます（まちがった文を読み上げないため）。
 */
function statusText(result: RunResult): string {
  if (!result.ok && result.error.kind === "syntax") return "文法の誤りがあるので、実行しませんでした。";
  return `${result.ok ? "最後まで実行しました。" : "途中で止まりました。"}実行した文の数：${result.steps}`;
}

/**
 * 実行の結果（エラー・出力・戻り値・トレース表）を表示する。
 *
 * @param props.result 実行エンジンが返した結果
 * @param props.onSelectStep トレース表の「順番」を押したときに呼ぶ関数（省略すると、表の行は押せない）
 * @param props.currentStep ステップ実行で、いま見ている手順の番号（トレース表のその行に ▶ を付ける）
 *
 * 出力・エラー・変数の値には、利用者が書いた文字がそのまま入るので、すべて React の文字として表示します
 * （dangerouslySetInnerHTML は使いません。理由は、ファイルの先頭の「セキュリティ」）。
 */
function RunResultView({
  result,
  onSelectStep,
  currentStep,
}: {
  result: RunResult;
  onSelectStep?: (index: number) => void;
  currentStep?: number;
}) {
  return (
    <div className="space-y-4">
      {!result.ok && (
        // Notice の error は、記号「×」と role="alert"（読み上げソフトがすぐに読む）が自動で付く
        <Notice
          kind="error"
          title={`${ERROR_KIND_LABELS[result.error.kind]}（${result.error.line}行目）`}
          data-testid="playground-error"
        >
          {/* break-words ＝ 長い言葉でも枠の中で折り返す（スマホ幅で、はみ出さないように） */}
          <p className="break-words">{result.error.message}</p>
          {result.error.kind === "syntax" ? (
            <p className="mt-2 text-sm">文法の誤りがあるので、実行していません。誤りを直すと、実行できます。</p>
          ) : (
            <p className="mt-2 text-sm">止まるまでの出力とトレース表は、下に出ています。</p>
          )}
        </Notice>
      )}

      {/* 文法の誤りのときは、何も実行していないので、出力とトレース表は出さない */}
      {(result.ok || result.error.kind !== "syntax") && (
        <>
          <Card>
            <h3 className="mb-2 font-bold">出力</h3>
            <OutputList output={result.output} />
            {result.ok && result.returnValue !== undefined && (
              <p className="mt-3" data-testid="playground-return">
                <span className="font-bold">戻り値：</span>
                <span className="break-all font-mono">{formatPseudoValue(result.returnValue)}</span>
              </p>
            )}
          </Card>

          <Card>
            <h3 className="mb-2 font-bold">トレース表</h3>
            <p className="mb-2 text-sm text-sub">
              実行した行ごとの、変数の値です。上から順に、実行した順に並んでいます。
              「どこ」の列は、その行を実行した手続・関数と、何段目の呼出しか（主プログラムは「主」）です。
              同じ呼出しの中で、前の行から値が変わったところは、太字にして色を付けています
              （手続から戻ったあとの行は、呼ぶ前の行と比べます。手続に入った最初の行は比べません）。
              for の行の変数は、次の回の値に変わったあとの値です。
              {onSelectStep && "「順番」の数字を押すと、プログラムの欄の下の「1行ずつ進める」が、その手順に移ります。"}
            </p>
            <TraceTable
              trace={result.trace}
              truncated={result.traceTruncated}
              onSelectStep={onSelectStep}
              currentStep={currentStep}
            />
          </Card>
        </>
      )}
    </div>
  );
}

/**
 * 出力を、1回の「出力する」につき1行で表示する。長いときは最初の PAGE_SIZE 行だけ表示する。
 *
 * @param props.output 出力された文字列の並び
 */
function OutputList({ output }: { output: string[] }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  if (output.length === 0) return <p className="text-sm text-sub">（出力はありません）</p>;

  return (
    <div>
      {/* whitespace-pre-wrap ＝ 空白をそのまま表示し、端で折り返す。break-all ＝ 長い文字の並びも途中で折り返す */}
      <ol
        className="rounded-md border border-line bg-bg p-3 font-mono whitespace-pre-wrap break-all"
        data-testid="playground-output"
      >
        {output.slice(0, shown).map((text, i) => (
          // min-h-6 ＝ 空の文字列を出力した行も、1行分の高さを取る
          <li key={i} className="min-h-6">
            {text}
          </li>
        ))}
      </ol>
      <ShowMore total={output.length} shown={shown} onMore={() => setShown(shown + PAGE_SIZE)} />
    </div>
  );
}
