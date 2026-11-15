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

  ■ 2つのタブ（2026-11-15 に「Python から訳す」を追加）
    ・「擬似言語を書いて実行」… 上の 1〜4 の流れ（はじめから開いているタブ）
    ・「Python から訳す」……… Python のプログラムを擬似言語に訳す（PythonTranslator.tsx）。
      訳した擬似言語は「この擬似言語を実行欄に入れる」で、こちらのタブの欄に送り、そのまま実行できる。
      訳すだけなら、無料の1日5回の回数には数えない（数えるのは「実行する」を押したときだけ）。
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

  ■ 1日5回の制限（開発者の決定：2026-11-15）
    ・だれでも無料で使えますが、無料で実行できるのは1日5回まで。有料会員は何回でも実行できます。
    ・回数は、このブラウザの localStorage で数えます。ブラウザのデータを消すと数え直しになる
      「ゆるい制限」ですが、それを承知のうえでこうしています。実行エンジンそのものがブラウザに
      入っているので、サーバーで数えても完全には防げないこと、守っているのが有料の問題や正解ではなく、
      有料プランへの案内が目的であることが理由です（くわしくは shared/playground-limit.ts の先頭）。
    ・「1日」は日本の日付で区切ります（shared/date.ts の jstDate）。
    ・文法の誤りで実行できなかったとき（エラーの kind が "syntax"）は、回数を減らしません。
      書きまちがいを直しているだけで回数がなくなると、練習にならないためです。
    ・有料会員かどうかは、ログインの状態（useAuthenticator）と、本人の権利の状態（fetchMyEntitlement）
      から調べます。ここでの判定は「回数の制限を外すかどうか」にだけ使います。
      有料の問題や解説を返してよいかの判定は、これまでどおりサーバー（Lambda）が行います。

  ■ 表示の食い違い（ハイドレーションのエラー）を防ぐ
    最初の HTML はサーバーで作られ、そのあとブラウザで同じ部品が動き直します（ハイドレーション）。
    サーバーには localStorage がないので、保存してあったプログラムや回数は、ブラウザで表示が
    始まってから（useMounted が true になってから）読みます。それまでは「確認しています…」と出します。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { ProgramEditor } from "./ProgramEditor";
import { PythonTranslator } from "./PythonTranslator";
import { TabFromQuery } from "./TabFromQuery";

import { jstDate } from "../../../shared/date";
import { isPremium } from "../../../shared/entitlement";
import {
  FREE_RUNS_PER_DAY,
  recordRun,
  remainingLabel,
  remainingRuns,
  type RunCount,
} from "../../../shared/playground-limit";
import {
  // formatPseudoValue ＝ 値（戻り値）を、トレース表と同じ形の文字列にする（インスタンス・小数の丸めにも対応）
  formatPseudoValue,
  parsePseudo,
  runPseudo,
  type ProcedureInfo,
  type PseudoValue,
  type RunResult,
  type TraceStep,
} from "../../../shared/pseudo";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { fetchMyEntitlement } from "@/lib/api";
import { ARGS_MAX_LENGTH, parseArgs } from "@/lib/playground-args";
import { PLAYGROUND_SAMPLES } from "@/lib/playground-samples";
import { loadRunCount, loadSource, saveRunCount, saveSource } from "@/lib/playground-storage";
import { useMounted } from "@/lib/use-mounted";

/** 「上から順に実行」を表す値（手続・関数の名前は空文字にならないので、空文字を使う） */
const TOP_LEVEL = "";

/** 長い出力・長いトレース表を、最初に何行まで表示するか（「続きを表示」で、この数ずつ増やす） */
const PAGE_SIZE = 200;

/** 有料会員かどうかの確認を、何ミリ秒まで待つか。これを過ぎたら、無料として扱う（待たせすぎないため） */
const CHECK_TIMEOUT_MS = 5000;

/**
 * 入力欄・選択欄の共通のクラス（高さ 44px 以上。フォーカスの枠は消さず、はっきり出す）。
 * text-base ＝ 文字の大きさを 16px にする。欄を囲む text-sm（14px）を受け継がないように、ここで決めます。
 * iPhone の Safari は、16px より小さい欄を選ぶと画面を勝手に拡大し、横にずれて使いにくくなるためです。
 */
const FIELD_CLASS =
  "min-h-11 w-full rounded-md border border-line bg-paper p-2 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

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

/** 会員の状態：checking＝確認しています、free＝無料（ゲスト・無料会員）、premium＝有料会員 */
type Membership = "checking" | "free" | "premium";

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
 * 有料会員かどうかを調べるフック（フック ＝ use で始まる、React の部品の中で使う特別な関数）。
 *
 * 調べ方は、ほかの画面（料金プラン・マイページ）と同じです。
 *   1. useAuthenticator でログインの状態を読む（ログインしていなければ、無料）
 *   2. ログインしていれば、本人の権利の状態（Entitlement）を読み、isPremium で判定する
 * 読めなかったとき・時間がかかりすぎたときは、無料として扱います（画面を止めないため。
 * あとから「有料会員」と分かったら、その時点で制限なしに切り替わります）。
 *
 * @returns "checking"（確認しています）・"free"（無料）・"premium"（有料会員）
 */
function useMembership(): Membership {
  const mounted = useMounted();
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const signedIn = mounted && authStatus === "authenticated";

  // useState ＝ 部品が覚えておく値。変えると、画面が描き直される
  const [premium, setPremium] = useState<boolean | null>(null); // 判定の結果（まだなら null）
  const [timedOut, setTimedOut] = useState(false); //              待つ時間を過ぎたら true

  // useEffect ＝ 画面を描いたあとに行う処理。ここでは、待つ時間を計るタイマーを動かす
  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), CHECK_TIMEOUT_MS);
    return () => clearTimeout(timer); // 画面を離れるときに、タイマーを止める
  }, []);

  // ログインしていれば、権利の状態を読む（async の処理なので、結果は then で受け取る）
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    fetchMyEntitlement()
      .then((ent) => {
        if (!cancelled) setPremium(isPremium(ent, new Date()));
      })
      .catch(() => {
        if (!cancelled) setPremium(false); // 読めなかったら、無料として扱う
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  if (!mounted) return "checking";
  if (authStatus === "unauthenticated") return "free";
  if (authStatus === "authenticated" && premium !== null) return premium ? "premium" : "free";
  return timedOut ? "free" : "checking";
}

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
  const membership = useMembership();

  /*
    プログラム。edited は「この画面で書き換えた値」で、書き換えるまでは null。
    書き換えていない間は、保存してあったプログラム（なければ、最初の見本）を表示します。
    useMemo ＝ 計算の結果を覚えておき、[ ] の中の値が変わったときだけ計算し直すしくみ。
    ここでは、localStorage を読むのを、表示が始まったとき（mounted が true になったとき）の1回だけにします。
  */
  const [edited, setEdited] = useState<string | null>(null);
  const stored = useMemo(() => (mounted ? loadSource() : null), [mounted]);
  const source = edited ?? stored ?? PLAYGROUND_SAMPLES[0].source;

  const [arrayBase, setArrayBase] = useState<0 | 1>(1); //      配列の要素番号の始まり
  const [choice, setChoice] = useState<string>(TOP_LEVEL); //   選んだ「どれを実行するか」
  const [argsText, setArgsText] = useState(""); //              引数の入力欄の文字
  const [argsError, setArgsError] = useState<string | null>(null); // 引数が読めなかったときの文
  const [run, setRun] = useState<Run | null>(null); //          最後の実行の結果
  // この画面で数えた回数（localStorage に保存できない環境でも、開いている間は数えられるように覚えておく）
  const [counted, setCounted] = useState<RunCount | null>(null);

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

  /*
    回数を使い切ったときの案内（料金プランへの案内）を囲む枠。
    5回目の実行で「実行する」ボタンが押せなく（disabled に）なると、そのボタンにあったフォーカスが
    ページの先頭（body）に落ちてしまい、キーボードや読み上げソフトの人が、いまどこにいるのか分からなくなります。
    そこで、使い切ったときは、この案内の枠にフォーカスを移します（下の useEffect）。
    focusLimitAfterRun は「実行したことで使い切った」ときだけ true にする印です
    （画面を開いたときに、もう使い切っていた場合は、勝手にフォーカスを動かさないため）。
  */
  const limitRef = useRef<HTMLDivElement>(null);
  const focusLimitAfterRun = useRef(false);
  useEffect(() => {
    if (tab !== "pseudo" || !focusEditorAfterSwitch.current) return;
    focusEditorAfterSwitch.current = false;
    document.getElementById(`${id}-source`)?.focus();
  }, [tab, id]);

  /*
    文法だけを先に確かめて、「どれを実行するか」の選択肢を作る（実行はしないので、回数には数えない）。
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
  const currentSampleId = PLAYGROUND_SAMPLES.find((s) => s.source === source)?.id ?? "";

  /*
    残りの回数。日付は日本の日付で数える。
    保存してある回数は、表示が始まってから読む（それまでと、会員の状態を確認している間は null ＝「確認しています…」）。

    今の時刻（new Date()）も、表示が始まってから読みます。Next.js（Cache Components）は、最初の HTML を
    前もって作っておく（プリレンダリング）ので、そのときに時刻を読むと「作った時点の日付」が HTML に
    固まってしまい、エラーになるためです（node_modules/next/dist/docs の blocking-prerender-current-time-client）。
  */
  const today = mounted ? jstDate(new Date()) : null;
  const savedCount = today === null ? null : newerCount(counted, loadRunCount(today), today);
  const remaining =
    today === null || savedCount === null || membership === "checking"
      ? null
      : remainingRuns(savedCount, today, membership === "premium");

  const isBlank = source.trim() === "";
  const nothingToRun = parsed.ok && options.length === 0;
  const canRun = remaining !== null && remaining > 0 && !isBlank && !nothingToRun;

  // 実行して回数を使い切ったら、案内（料金プランへの案内）が出たあとで、そこにフォーカスを移す
  useEffect(() => {
    if (remaining !== 0 || !focusLimitAfterRun.current) return;
    focusLimitAfterRun.current = false;
    limitRef.current?.focus();
  }, [remaining]);

  // エラーの行の印は、実行したあとにプログラムを書き換えたら消す（行がずれて、ちがう行を指してしまうため）
  const errorLine = run && !run.result.ok && run.source === source ? run.result.error.line : null;

  /**
   * プログラムを書き換える（入力欄の変更・見本の選択の両方から呼ぶ）。
   * 画面に反映し、次に開いたときに戻せるよう、このブラウザに保存する。
   *
   * @param next 新しいプログラム
   */
  function updateSource(next: string) {
    setEdited(next);
    saveSource(next);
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
   * ここでは実行はしないので、回数は減りません（減るのは、このあと「実行する」を押したときだけ）。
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

    // 1. 関数を呼ぶなら、引数の入力を値に直す。読めなければ、実行せずに知らせる（回数は減らさない）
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
      2. 無料の人は、押した瞬間の回数をもう一度確かめる。
         画面を開いたまま日付が変わったり、別のタブで実行したりして、表示と合わなくなっていることがあるため。
    */
    const now = jstDate(new Date());
    const before = newerCount(counted, loadRunCount(now), now);
    if (membership !== "premium" && remainingRuns(before, now) <= 0) {
      setCounted(before); // 表示を「残り：0回」に合わせる
      return;
    }

    /*
      3. 実行する。プログラムはサーバーに送らず、ブラウザの中の実行エンジンに渡すだけ。
         runPseudo は例外を投げず、文の数の上限（maxSteps。省略時は10万）で必ず止まる。
    */
    const result = runPseudo(source, { arrayBase, entry });

    // 4. 無料の人は、1回分を数える。文法の誤り（実行する前に見つかる誤り）のときは数えない
    const isSyntaxError = !result.ok && result.error.kind === "syntax";
    if (membership !== "premium" && !isSyntaxError) {
      const after = recordRun(before, now);
      saveRunCount(after);
      setCounted(after);
      // これで使い切ったら、表示が変わったあとで、案内の枠にフォーカスを移す（上の limitRef の説明）
      if (remainingRuns(after, now) <= 0) focusLimitAfterRun.current = true;
    }

    setRun((prev) => ({ id: (prev?.id ?? 0) + 1, source, result }));
  }

  return (
    <div>
      {/* URL が ?tab=python なら「Python から訳す」のタブを開く（ヘッダーのリンクから来たとき。TabFromQuery.tsx の説明を参照） */}
      <Suspense fallback={null}>
        <TabFromQuery onPython={openPythonTab} />
      </Suspense>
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
          <h2 id={`${id}-editor-heading`} className="mb-3 text-lg font-bold text-navy">
            プログラムを書く
          </h2>

          <div className="mb-4 flex flex-col text-sm">
            <label htmlFor={`${id}-sample`} className="mb-1 font-bold">
              見本のプログラム
            </label>
            <select
              id={`${id}-sample`}
              value={currentSampleId}
              onChange={(e) => chooseSample(e.target.value)}
              className={FIELD_CLASS}
            >
              <option value="">（自分で書いたプログラム）</option>
              {PLAYGROUND_SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <ProgramEditor
            id={`${id}-source`}
            label="プログラム"
            value={source}
            onChange={updateSource}
            errorLines={errorLine === null ? [] : [errorLine]}
            gutterTestId="playground-line-numbers"
          />

          <p className="mt-3 text-sm text-sub">
            書いたプログラムは、このブラウザの中だけで動きます。サーバーには送りません。
            次に開いたときに続きから書けるよう、このブラウザに保存します。
          </p>
        </Card>

        {/* ---- 設定と実行 ---- */}
        <Card as="section" aria-labelledby={`${id}-run-heading`}>
          <h2 id={`${id}-run-heading`} className="mb-3 text-lg font-bold text-navy">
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
              <p className="mt-1 text-sub">「実行する」を押すと、誤りのある行が分かります（実行回数は減りません）。</p>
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

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button size="lg" onClick={execute} disabled={!canRun}>
              実行する
            </Button>
            {/* role="status" ＝ 中の文字が変わったら、読み上げソフトが（いま読んでいるものを遮らずに）読む */}
            <p role="status" className="text-sm font-bold" data-testid="playground-remaining">
              {remaining === null ? "確認しています…" : remainingLabel(remaining)}
            </p>
          </div>
          {remaining !== null && remaining !== Infinity && remaining > 0 && (
            <p className="mt-2 text-sm text-sub">
              無料で実行できるのは、1日{FREE_RUNS_PER_DAY}回までです（文法の誤りで実行できなかったときは、回数は減りません）。
            </p>
          )}

          {remaining === 0 && (
            /*
              tabIndex={-1} ＝ Tab キーでは止まらないが、プログラムからはフォーカスを移せる、という指定。
              使い切ったときに、ここへフォーカスを移すために付けています（limitRef の説明）。
              role="group" と aria-label で、フォーカスが来たときに、読み上げソフトが何の案内かを読みます。
            */
            <div
              ref={limitRef}
              tabIndex={-1}
              role="group"
              aria-label="今日の無料の実行回数を使い切りました"
              className="mt-4 rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
              data-testid="playground-limit-box"
            >
              <Notice kind="warning" title="今日の無料の実行回数を使い切りました" data-testid="playground-limit">
                <p className="mb-3">
                  今日の無料の実行回数（{FREE_RUNS_PER_DAY}回）を使い切りました。明日また使えます。有料プランなら何回でも実行できます。
                </p>
                <LinkButton href="/pricing">料金プランを見る</LinkButton>
              </Notice>
            </div>
          )}
        </Card>

        {/* ---- 結果 ---- */}
        <section aria-labelledby={`${id}-result-heading`}>
          <h2 id={`${id}-result-heading`} className="mb-3 text-lg font-bold text-navy">
            実行の結果
          </h2>
          {/* 実行のたびに中の文が変わるので、読み上げソフトに「終わった」ことが伝わる（枠は、実行の前から置いておく） */}
          <p role="status" className="mb-3 text-sm" data-testid="playground-status">
            {run === null
              ? "まだ実行していません。「実行する」を押すと、ここに結果が出ます。"
              : `${run.id}回目の実行：${statusText(run.result)}`}
          </p>
          {/* key ＝ 部品を見分ける目印。実行のたびに変えて、「続きを表示」で増やした行数を最初に戻す */}
          {run !== null && <RunResultView key={run.id} result={run.result} />}
        </section>
      </div>
    </div>
  );
}

/**
 * 「この画面で覚えている回数」と「localStorage の回数」のうち、今日の分で回数の多いほうを返す。
 *
 * localStorage に保存できない環境では、保存した値がいつも 0 回のままなので、画面で覚えている値を使います。
 * 別のタブで実行したときは、localStorage のほうが多くなるので、そちらを使います。
 *
 * @param inMemory この画面で覚えている回数（まだ1回も実行していなければ null）
 * @param stored localStorage から読んだ回数（今日の分に直してあるもの）
 * @param today 今日の日付（日本の日付）
 * @returns 使うほうの回数（どちらも今日の分なので、そのまま残りの回数の計算に使える）
 */
function newerCount(inMemory: RunCount | null, stored: RunCount, today: string): RunCount {
  if (inMemory && inMemory.date === today && inMemory.count > stored.count) return inMemory;
  return stored;
}

/**
 * 実行の結果を、ひとことの文にする（「◯回目の実行：」のあとに続ける文。読み上げソフトも読む）。
 *
 * @param result 実行エンジンが返した結果
 * @returns 例：「最後まで実行しました。実行した文の数：12」
 *
 * 文法の誤りのときは、そもそも実行を始めていないので「途中で止まりました」とは言わず、
 * 実行しなかったこと・回数が減っていないことを伝えます（まちがった文を読み上げないため）。
 */
function statusText(result: RunResult): string {
  if (!result.ok && result.error.kind === "syntax") return "文法の誤りがあるので、実行しませんでした（回数は減っていません）。";
  return `${result.ok ? "最後まで実行しました。" : "途中で止まりました。"}実行した文の数：${result.steps}`;
}

/**
 * 実行の結果（エラー・出力・戻り値・トレース表）を表示する。
 *
 * @param props.result 実行エンジンが返した結果
 *
 * 出力・エラー・変数の値には、利用者が書いた文字がそのまま入るので、すべて React の文字として表示します
 * （dangerouslySetInnerHTML は使いません。理由は、ファイルの先頭の「セキュリティ」）。
 */
function RunResultView({ result }: { result: RunResult }) {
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
            <p className="mt-2 text-sm">文法の誤りで実行できなかったので、実行回数は減っていません。</p>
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
            </p>
            <TraceTable trace={result.trace} truncated={result.traceTruncated} />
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

/**
 * トレース表：実行した行ごとに、変数の値を表にする（変数が列）。
 *
 * @param props.trace 実行した行ごとの変数の値（実行エンジンの trace）
 * @param props.truncated 実行エンジンが記録を打ち切ったら true
 */
function TraceTable({ trace, truncated }: { trace: TraceStep[]; truncated: boolean }) {
  const [shown, setShown] = useState(PAGE_SIZE);

  /*
    列にする変数の名前を、出てきた順に集める。
    Set ＝ 同じ値を1つしか持たない集まり。入れた順番を覚えているので、「出てきた順」に並ぶ。
  */
  const columns = useMemo(() => {
    const names = new Set<string>();
    for (const step of trace) for (const name of Object.keys(step.vars)) names.add(name);
    return [...names];
  }, [trace]);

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
              {/* scope="col" ＝ この見出しが「列」の見出しであることを、読み上げソフトに伝える */}
              <th scope="col" className="border-b border-line px-2 py-1 whitespace-nowrap">
                順番
              </th>
              <th scope="col" className="border-b border-line px-2 py-1 whitespace-nowrap">
                行
              </th>
              {columns.map((name) => (
                <th key={name} scope="col" className="border-b border-line px-2 py-1 font-mono whitespace-nowrap">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trace.slice(0, shown).map((step, i) => (
              <tr key={i} className="border-b border-line last:border-b-0">
                <td className="px-2 py-1 text-sub">{i + 1}</td>
                <td className="px-2 py-1 font-bold">{step.line}</td>
                {columns.map((name) => (
                  // その行の時点で見えていない変数（別の手続の中の変数など）は、空欄にする
                  <td key={name} className="px-2 py-1 font-mono whitespace-nowrap">
                    {step.vars[name] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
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

/**
 * 「続きを表示」のボタン（全部を表示しているときは、何も出さない）。
 * 何万行もの表を一度に描くと、ブラウザが重くなるので、少しずつ表示します。
 *
 * @param props.total 全部の行数
 * @param props.shown いま表示している行数
 * @param props.onMore ボタンを押したときに呼ぶ関数
 */
function ShowMore({ total, shown, onMore }: { total: number; shown: number; onMore: () => void }) {
  if (total <= shown) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button variant="secondary" onClick={onMore}>
        続きを表示
      </Button>
      <span className="text-sm text-sub">
        {total} 行のうち、最初の {shown} 行を表示しています。
      </span>
    </div>
  );
}
