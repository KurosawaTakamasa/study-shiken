"use client";
/*
  ================================================================
  SingleScreen：1問ずつモードと、間違えた問題の解き直しの画面
  ================================================================
  "use client" ＝ ブラウザで動く部品。ログイン状態を読み、ボタンを押すたびにサーバーとやり取りするため。

  ■ 画面の流れ（2026-11-29 開発者の依頼「出題範囲やパターンを選んで開始ボタンを押したらスタートし、
    終了ボタンを押したら解いた問題や正答率などを表示する」で、次の3つの段階に整理した）
    ゲスト              … ログインの案内だけを出す（API は呼ばない）
    ① 選ぶ（setup）     … 細かい分野・難易度（チェックでいくつでも）と出し方を選ぶ。「開始する」を押すまで、問題は出さない
                          出し方が「おすすめ順」か「未解答だけ」のときは、「未解答の問題の順番」（順番どおり／ランダム）も選べる
                          （2026-12-06。URL の ?shuffle=1 でランダムを選んでおける。packages/ui の UnansweredOrderChoice）
    ② 解く（solving）   … 1問解く → 正誤と解説 → 次の問題 …。上の帯の「終了する」で、いつでもやめられる
    ③ 結果（summary）   … この回で解いた数・正解数・正答率と、解いた問題の一覧。
                          「同じ条件で続ける」「条件を変える」「マイページへ」を選べる
    （解答の記録を本人に結びつけるので、ログインが必要。2026-11-16 からは、ログインすればだれでも無料で使える）
    10問解き終えたら    … もう一度サーバーに聞き、解いた結果を反映した順番で次の10問を受け取る。
                          もう出す問題がなければ、③ 結果へ進む

  ■ ページを開いたときの読み込み
    ①の上に「全部で320問（未解答 …）」と、問題の数を出すために、ページを開いたときに一度だけ getQuestions を呼びます。
    このとき受け取る問題の本文は使いません（数を知るためだけ。正解・解説はもともと含まれない）。
    問題を出し始めるのは「開始する」を押したときで、そのときに選んだ条件で、あらためて受け取ります。

  ■ 条件の選び方（2026-12-01 UI の見直し。参考：過去問道場の「分野を選択」）
    以前は「分野」「細かい分野」「難易度」を、1つずつしか選べない選択欄（<select>）で選んでいました。
    今は、細かい分野を大分野（アルゴリズムとプログラミング／情報セキュリティ）ごとのチェックの枠（CheckTiles）で、
    難易度も同じくチェックの枠で、いくつでも組み合わせて選べます。各枠の横には、その分類の問題数を出します
    （数は getQuestions が返す pool。本文側の分類を数えただけで、正解・解説は含まない）。
    はじめは全部にチェックが付いています。どれか1つも選んでいないと、開始できません（理由を文で出します）。

  ■ 2つのタブ
    分野・難易度を選ぶ     … getQuestions（細かい分野・難易度の一覧で絞る）
    間違えた問題を解き直す … getRetryQuestions（まちがえたまま「克服済み」でない問題）
    採点はどちらも submitSingle。正解すると、その問題は「克服済み」になる。
    どちらのタブでも、①〜③の流れは同じです。

  ■ 解いた記録と、結果の画面
    解いた記録は、解答のたびに submitSingle がサーバーに保存しています。「終了する」で保存し直す必要はありません。
    結果の画面に出すための控え（records）だけを、この画面の中で持ちます。
    数の集計（正答率など）は shared/single-mode.ts の summarizeSingle（純粋な関数。単体テストあり）に任せます。

  ■ 見た目（M5）
    ボタン・お知らせ・カードは、共通の部品（src/components/ui/）を使い、ほかの画面と見た目をそろえます。
    解答ボタンは、指でも押しやすいよう大きめ（高さ 56px）にしています。
    文字の大きさは useFontScale（src/lib/font-scale.ts）で読み書きし、解答画面・結果画面と同じ値を使います。

  ■ 正解・解説について
    問題を受け取る時点では、正解・解説はブラウザに届きません。
    解答して submitSingle が採点したあとにだけ、その1問分が届きます（CLAUDE.md の「絶対に守るルール」1）。
    結果の一覧に出す「正解の記号」も、採点のあとに届いたものだけです。
*/

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from "react";

import { useLeaveGuard } from "@study-shiken/ui/leave-guard";
import { UnansweredOrderChoice } from "@study-shiken/ui/UnansweredOrderChoice";

import {
  canShuffleUnanswered,
  SINGLE_ORDERS,
  summarizeSingle,
  type PoolCounts,
  type QuestionProgress,
  type SingleOrder,
  type SingleRecord,
} from "../../../shared/single-mode";
import { parseSingleQuery } from "../../../shared/single-query";
import { FontScaleSlider } from "@/components/exam/FontScaleSlider";
import { AnswerButtons } from "@/components/question/AnswerButtons";
import { AnswerFeedback } from "@/components/question/AnswerFeedback";
import { QuestionView } from "@/components/question/QuestionView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import {
  fetchRetryQuestions,
  fetchSingleQuestions,
  submitSingleAnswer,
  type SingleFilter,
  type SingleQuestions,
  type SingleResult,
} from "@/lib/api";
import { useFontScale } from "@/lib/font-scale";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  SUB_CATEGORIES_BY_CATEGORY,
  SUB_CATEGORY_LABELS,
  type Choice,
  type Difficulty,
  type QuestionBody,
  type SubCategory,
} from "@/types/question";

import { CheckTiles } from "@study-shiken/ui/CheckTiles";

import { SINGLE_LOADING_CLASS } from "./single-loading";

/** タブ：filter＝1問ずつ（条件で絞る）、retry＝間違えた問題の解き直し */
type Tab = "filter" | "retry";

/** タブの並びと、タブに出す文字 */
const TABS: readonly (readonly [Tab, string])[] = [
  ["filter", "分野・難易度を選ぶ"],
  ["retry", "間違えた問題を解き直す"],
];

/** 画面の状態 */
type Phase =
  | "checking" //  最初の確認中（問題がいくつあるか）
  | "setup" //     ① 条件を選ぶ・解き直しを始める前
  | "loading" //   問題を受け取っている
  | "solving" //   ② 1問を解いている（または解説を見ている）
  | "summary" //   ③ この回の結果
  | "empty" //     出す問題がない（1問も解く前に分かったとき）
  | "error";

/** 出題する問題1問分（本文と、その人の状況） */
type QueueItem = { body: QuestionBody; progress: QuestionProgress | "retry" };

/** 状況を画面に出すときの文字（色だけで区別しないよう、文字で示す） */
const PROGRESS_LABELS: Record<QueueItem["progress"], string> = {
  unanswered: "未解答",
  wrong: "前回まちがえた問題",
  correct: "前回正解した問題",
  retry: "間違えた問題の解き直し",
};

/**
 * 問題の数の内訳を、画面に出す1行の文にする。
 *
 * @param prefix 文の頭（「全部で」「条件に合う問題」）
 * @param res getQuestions の返り値（total と counts だけを使う）
 * @returns 例：「全部で 320 問（未解答 316・前回まちがえた 3・前回正解 1）」
 */
function describeCounts(prefix: string, res: SingleQuestions): string {
  return `${prefix} ${res.total} 問（未解答 ${res.counts.unanswered}・前回まちがえた ${res.counts.wrong}・前回正解 ${res.counts.correct}）`;
}

/** 全体の数を知るための条件（すべて「すべて」。出し方は数に関係しないので、おすすめ順） */
const ALL_FILTER: SingleFilter = { subCategories: null, difficulties: null, order: "recommended" };

/** すべての細かい分野（大分野の順。チェックの枠の並びと同じ） */
const ALL_SUB_CATEGORIES: readonly SubCategory[] = CATEGORIES.flatMap((c) => SUB_CATEGORIES_BY_CATEGORY[c]);

/** ①で選ぶ条件（画面の中だけの形。何も選んでいない＝空の一覧もありうる） */
type FilterChoice = {
  subCategories: SubCategory[];
  difficulties: Difficulty[];
  order: SingleOrder;
  shuffle: boolean; // 未解答の問題をランダムにするか（2026-12-06。おすすめ順・未解答だけのときだけ使う）
};

/** 1問ずつモード・解き直しの画面 */
export function SingleScreen() {
  const mounted = useMounted();
  const rawStatus = useAuthStatus();
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";

  /*
    最初に開くタブと、選んでおく条件を、URL のクエリ（?tab=retry・?sub=array・?order=wrong）から決める（2026-11-27。order は 2026-11-30）。
    マイページの「次にやること」から、苦手な分野や解き直しをすぐに始められるようにするためです（shared/single-query.ts）。

    useSearchParams ＝ 今の URL のクエリを読む Next.js のフック。ページの移動（Link）で来たときも、移動先の URL を読めます
    （window.location は、移動の途中ではまだ前の URL のことがあるので使わない）。
    ビルドのときに HTML を作る段階ではクエリが分からないので、ページ（page.tsx）でこの部品を <Suspense> で囲み、
    その間は「読み込んでいます…」を出します。

    useState(() => …) と関数を渡すと、その関数は最初の1回だけ呼ばれる（描き直しのたびにクエリを読み直さない）。
    同じ start を tab と filter の両方に使うため、まとめて1つの状態にしてから取り出す。
  */
  const searchParams = useSearchParams();
  const [start] = useState(() => parseSingleQuery(searchParams.toString()));
  const [tab, setTab] = useState<Tab>(start.tab);
  const [phase, setPhase] = useState<Phase>("checking");
  const [message, setMessage] = useState(""); //        empty・error・summary のときに出す文
  const [overview, setOverview] = useState(""); //      問題の数の説明（例：「全部で135問（未解答 120 …）」）
  // プール全体の、細かい分野ごと・難易度ごとの問題の数（チェックの枠の横に出す。最初の読み込みで受け取る）
  const [pool, setPool] = useState<PoolCounts | null>(null);
  const [filter, setFilter] = useState<FilterChoice>({
    // URL で細かい分野（?sub=array）が指定されていれば、それだけにチェックを付ける。なければ全部に付ける
    subCategories: start.subCategory ? [start.subCategory] : [...ALL_SUB_CATEGORIES],
    difficulties: [...DIFFICULTIES],
    // 出し方も URL（?order=wrong など）から選んでおく（2026-11-30。マイページの「1問ずつの記録」のボタンから来たとき）。
    // 選んでおくだけで、読み込みは「開始する」を押してから（開いただけで読み込まない、今の流れのまま）
    order: start.order,
    // 未解答の問題の順番も URL（?shuffle=1）から選んでおく（2026-12-06）。ふつうは順番どおり
    shuffle: start.shuffle,
  });
  const [queue, setQueue] = useState<QueueItem[]>([]); // 受け取った問題（出す順）
  const [index, setIndex] = useState(0); //               今解いている問題の位置
  const [chosen, setChosen] = useState<Choice | null>(null);
  const [result, setResult] = useState<SingleResult | null>(null); // 採点の結果（解答する前は null）
  const [busy, setBusy] = useState(false);
  // この回（「開始する」を押してから「終了する」まで）に解いた問題の控え。結果の画面に使う
  const [records, setRecords] = useState<SingleRecord[]>([]);
  // 文字の大きさ（%）。useFontScale は、読み込みと保存をまとめて引き受けるフック
  const [fontScale, setFontScale] = useFontScale();

  /*
    解いている途中（開始してから終了するまで）は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts。2026-11-30）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    解答の記録はサーバーにあるので消えませんが、この回のまとめ（画面の中だけに持つ控え）は消えるため、先に知らせます。
  */
  useLeaveGuard(phase === "solving", "解答した問題の記録は、解答するたびにサーバーに保存しています。読み込み直すと、この回のまとめ（解いた数・正答率）と、まだ解答していない今の問題で選んだ答えが消えます。");

  /*
    useRef ＝ 描き直しても消えない「入れ物」。ここでは画面の部品（問題の枠・結果の見出し）そのものを覚えておき、
    次の問題や結果の画面に変わったときに、そこへキーボードの位置（フォーカス）を移すのに使う。
    フォーカスを移さないと、キーボードで操作している人は、押したボタンがあった場所に取り残されるため。
  */
  const questionRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);

  /*
    最初の確認：条件なしで問題を受け取り、問題の数を知る（本文は使わない。上の「ページを開いたときの読み込み」）。
    ログインしているときだけ呼ぶ（ゲストには API を呼ばずに案内を出す）。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchSingleQuestions(ALL_FILTER)
      .then((res) => {
        if (cancelled) return;
        setOverview(describeCounts("全部で", res));
        setPool(res.pool ?? null);
        setPhase("setup");
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setMessage((e as Error).message);
        setPhase("error");
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  /**
   * 問題を受け取って、1問目から解き始める。
   * 「開始する」のほか、10問を解き終えて続きを受け取るときにも呼ぶ。
   *
   * @param source どちらのタブの問題か
   * @param choice ①で選んだ条件（解き直しでは使わない）
   * @param continuing true なら、解いている途中の続き（この回の記録を残す）。false なら、新しい回を始める
   */
  async function load(source: Tab, choice: FilterChoice, continuing = false) {
    // サーバーに送る条件。選んだ一覧をそのまま送る（中身が決まった値かどうかは、API があらためて確かめる）
    // 未解答の問題の順番は、選べる出し方（おすすめ順・未解答だけ）のときだけ送る（ほかの出し方では値を使わない）
    const f: SingleFilter = {
      subCategories: choice.subCategories,
      difficulties: choice.difficulties,
      order: choice.order,
      shuffle: choice.shuffle && canShuffleUnanswered(choice.order),
    };
    setPhase("loading");
    if (!continuing) setRecords([]); // 新しい回：前の回の控えを消す
    try {
      let items: QueueItem[];
      let emptyMessage = "";
      if (source === "filter") {
        const res = await fetchSingleQuestions(f);
        items = res.questions;
        setOverview(describeCounts("条件に合う問題", res));
        if (res.total === 0) emptyMessage = "条件に合う問題がありません。分野や難易度を変えると、問題が見つかるかもしれません。";
        // 未解答だけ・前回間違えただけでは、条件に合う問題があっても、当てはまるものがないことがある（2026-11-29）
        else if (res.questions.length === 0)
          emptyMessage =
            f.order === "unanswered"
              ? "条件に合う問題は、すべて解きました。出し方を変えると、もう一度解けます。"
              : "条件に合う問題に、前回間違えた問題はありません。";
      } else {
        const res = await fetchRetryQuestions();
        items = res.questions.map((body) => ({ body, progress: "retry" as const }));
        setOverview(`解き直す問題 ${res.total} 問`);
        if (res.total === 0) emptyMessage = "間違えたままの問題はありません。すべて克服済みです。";
      }
      setQueue(items);
      setIndex(0);
      setChosen(null);
      setResult(null);
      if (items.length > 0) {
        setPhase("solving");
        /*
          「開始する」は画面の下のほうにあるので、そのままだと問題の途中が見えた状態で始まってしまう。
          描き直しが終わってから、問題のまとまり（上の帯から）を画面の上に合わせ、フォーカスも移す
        */
        requestAnimationFrame(() => {
          questionRef.current?.scrollIntoView({ block: "start" });
          questionRef.current?.focus({ preventScroll: true });
        });
      } else if (continuing) {
        // 途中まで解いて、もう出す問題がなくなった：ここまでの結果を見せる
        setMessage("出せる問題を、すべて解き終えました。");
        showSummary();
      } else {
        setMessage(emptyMessage);
        setPhase("empty");
      }
    } catch (e) {
      setMessage((e as Error).message);
      setPhase("error");
    }
  }

  /** 選んだ答えを送って採点を受ける */
  async function answer() {
    const item = queue[index];
    if (!item || !chosen || busy) return;
    setBusy(true);
    try {
      const res = await submitSingleAnswer(item.body.id, chosen);
      setResult(res);
      // 結果の画面のための控え。正解の記号（res.answer）は、採点のあとにサーバーから届いたもの
      setRecords((rs) => [
        ...rs,
        {
          questionId: item.body.id,
          category: item.body.category,
          subCategory: item.body.subCategory,
          difficulty: item.body.difficulty,
          chosen: res.chosen,
          answer: res.answer,
          correct: res.correct,
        },
      ]);
    } catch (e) {
      setMessage((e as Error).message);
      setPhase("error");
    } finally {
      setBusy(false);
    }
  }

  /** 次の問題へ。受け取った分を解き終えたら、続きを受け取る */
  function next() {
    if (index + 1 < queue.length) {
      setIndex(index + 1);
      setChosen(null);
      setResult(null);
      window.scrollTo({ top: 0 });
      // 描き直しが終わってから、問題の枠にフォーカスを移す（読み上げソフトも新しい問題から読む）
      requestAnimationFrame(() => questionRef.current?.focus({ preventScroll: true }));
    } else {
      void load(tab, filter, true);
    }
  }

  /**
   * ③ 結果の画面に切り替える。
   * 解いた記録はサーバーに保存済みなので、ここでは画面を切り替えるだけ（保存し直さない）。
   */
  function showSummary() {
    setQueue([]);
    setChosen(null);
    setResult(null);
    setPhase("summary");
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => summaryRef.current?.focus({ preventScroll: true }));
  }

  /** 「終了する」：解いている途中でも、いつでも結果の画面へ */
  function finish() {
    setMessage("");
    showSummary();
  }

  /**
   * ① 条件を選ぶ画面に戻る（「条件を変える」「条件を選び直す」）。
   * 上に出す問題の数は、この回で解いた分が変わっているので、もう一度サーバーに聞いて「全部で…」に戻す。
   * 数が読めなくても条件は選べるので、失敗したときは数の行を消すだけにする。
   */
  function backToSetup() {
    setQueue([]);
    setResult(null);
    setRecords([]);
    setPhase("setup");
    if (tab === "filter") {
      fetchSingleQuestions(ALL_FILTER)
        .then((res) => setOverview(describeCounts("全部で", res)))
        .catch(() => setOverview(""));
    } else {
      setOverview("");
    }
  }

  /**
   * タブを切り替える。
   * 解いている途中なら、そこでやめて①に戻る（解いた記録はサーバーに保存済みなので、消えるのは画面の控えだけ）。
   */
  function switchTab(t: Tab) {
    setTab(t);
    setQueue([]);
    setResult(null);
    setRecords([]);
    if (phase !== "checking") setPhase("setup");
  }

  /*
    タブのキーボード操作：← → キーで隣のタブへ移る（WAI-ARIA のタブの決まり）。
    選んでいるタブだけを Tab キーで止まる場所にし（tabIndex=0）、ほかは -1 にする。
    こうすると、Tab キー1回でタブの並びを抜けて、中身へ進める。
  */
  function onTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const i = TABS.findIndex(([t]) => t === tab);
    const nextIndex = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    const nextTab = TABS[nextIndex][0];
    switchTab(nextTab);
    document.getElementById(`single-tab-${nextTab}`)?.focus();
  }

  // ---------------------------------------------------------------
  // 表示
  // ---------------------------------------------------------------

  // 読み込み中の文には、置き換わったあとと同じくらいの高さを取っておく（画面がずれないように。./single-loading.ts）
  if (authStatus === "configuring") return <p className={SINGLE_LOADING_CLASS}>読み込んでいます…</p>;

  if (authStatus === "unauthenticated") {
    return (
      <Notice kind="info" title="ログインすると使えます" data-testid="single-login">
        <p className="mb-4">
          1問ずつモードと、間違えた問題の解き直しは、解いた記録を残すので、ログインしてから使えます。まだの人は、無料で登録できます。
        </p>
        <LinkButton href="/login?next=/single">ログイン・新規登録</LinkButton>
      </Notice>
    );
  }

  if (phase === "checking") return <p className={SINGLE_LOADING_CLASS}>読み込んでいます…</p>;

  const item = phase === "solving" ? queue[index] : undefined;
  const summary = summarizeSingle(records);

  return (
    /*
      data-focus-screen ＝ 問題を解いている間と、解き終えたまとめの間だけ付ける印（暗い表示と下のタブバーを使わない。2026-12-06。
      packages/ui/src/mobile.css）。条件を選んでいる間は、ふつうの画面と同じ見た目にする。
      値が undefined のときは、React は属性そのものを出さない。
    */
    // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
    <div data-focus-screen={phase === "solving" || phase === "summary" ? "" : undefined} data-dark-ok>
      {/* タブ。role="tablist"・"tab"・"tabpanel" は、読み上げソフトに「タブの切り替え」だと伝えるための属性 */}
      <div role="tablist" aria-label="解き方" className="mb-4 flex gap-1 border-b-2 border-line">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            id={`single-tab-${t}`}
            type="button"
            role="tab"
            aria-selected={tab === t}
            aria-controls="single-panel"
            tabIndex={tab === t ? 0 : -1}
            onClick={() => switchTab(t)}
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

      <div id="single-panel" role="tabpanel" aria-labelledby={`single-tab-${tab}`}>
        {overview && phase !== "summary" && (
          <p className="mb-3 text-sm text-sub" data-testid="single-overview">
            {overview}
          </p>
        )}

        {phase === "setup" && tab === "filter" && (
          <FilterForm value={filter} pool={pool} onChange={setFilter} onStart={() => void load("filter", filter)} />
        )}

        {phase === "setup" && tab === "retry" && (
          <Card>
            <p className="mb-4">
              これまでにまちがえた問題（模擬試験・練習・1問ずつのすべて）を、もう一度解けます。
              正解すると「克服済み」になり、ここには出なくなります。
            </p>
            <Button size="lg" className="w-full sm:w-auto" onClick={() => void load("retry", filter)}>
              解き直しを始める
            </Button>
          </Card>
        )}

        {phase === "loading" && (
          <p role="status" className="text-sub">
            問題を受け取っています…
          </p>
        )}

        {(phase === "empty" || phase === "error") && (
          <Notice kind={phase === "error" ? "error" : "info"}>
            <p className="mb-3">{message}</p>
            <Button variant="secondary" onClick={backToSetup}>
              {tab === "filter" ? "条件を選び直す" : "戻る"}
            </Button>
          </Notice>
        )}

        {item && (
          <section
            ref={questionRef}
            tabIndex={-1}
            aria-labelledby="single-question-heading"
            className="focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-sel"
          >
            {/* 見出しは画面には出さないが、読み上げソフトでは「問題」のまとまりとして伝わる */}
            <h2 id="single-question-heading" className="sr-only">
              問題
            </h2>

            {/*
              上の帯：この回の成績と「終了する」。どの問題を解いているとき（解答の前でも後でも）も、ここから終われる。
              解答の前に終了しても、その問題は解かなかったことになるだけ（記録は送っていない）
            */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-paper px-3 py-2 shadow-sm">
              <p className="font-bold text-ink" data-testid="single-score">
                この回：{summary.correct} / {summary.answered} 問 正解
              </p>
              <Button variant="secondary" onClick={finish}>
                終了する
              </Button>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <span className="rounded-full border border-navy/40 bg-[#f3f6fb] px-3 py-0.5 font-bold text-navy" data-testid="single-progress">
                {PROGRESS_LABELS[item.progress]}
              </span>
              <span className="text-sub" data-testid="single-meta">
                {CATEGORY_LABELS[item.body.category]}・{SUB_CATEGORY_LABELS[item.body.subCategory]}・
                {DIFFICULTY_LABELS[item.body.difficulty]}
              </span>
              {/*
                文字の大きさのスライダー。部品（FontScaleSlider）は解答画面の濃い色の帯の上で使う前提の色なので、
                ここでは navy の帯の上に置いて、同じ見た目で使う。ml-auto で右に寄せる（幅が足りなければ次の行の右）
              */}
              <div className="ml-auto rounded-md bg-navy px-3 py-1.5 text-white">
                <FontScaleSlider value={fontScale} onChange={setFontScale} />
              </div>
            </div>

            <article
              className="mb-4 rounded-lg border border-line bg-paper p-4 shadow-sm max-sm:p-3 sm:p-6"
              data-question-id={item.body.id}
            >
              <QuestionView question={item.body} fontScale={fontScale} />
            </article>

            <AnswerButtons
              optionCount={item.body.optionCount}
              chosen={result ? result.chosen : chosen}
              disabled={result !== null || busy}
              onChoose={setChosen}
            />

            {!result ? (
              <div className="mb-6">
                <Button size="lg" className="w-full sm:w-auto" onClick={() => void answer()} disabled={!chosen || busy}>
                  {busy ? "採点しています…" : "解答する"}
                </Button>
                {!chosen && <p className="mt-2 text-sm text-sub">選択肢から答えを1つ選ぶと、解答できます。</p>}
              </div>
            ) : (
              <AnswerFeedback
                result={result}
                fontScale={fontScale}
                question={item.body}
                actions={
                  // 解説を読み終えた位置（画面の下）からも終われるよう、ここにも結果へのボタンを置く
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button size="lg" className="w-full sm:w-auto" onClick={next}>
                      次の問題へ
                    </Button>
                    <Button size="lg" variant="secondary" className="w-full sm:w-auto" onClick={finish}>
                      終了して結果を見る
                    </Button>
                  </div>
                }
              />
            )}
          </section>
        )}

        {phase === "summary" && (
          <SummaryView
            records={records}
            note={message}
            headingRef={summaryRef}
            continueLabel={tab === "filter" ? "同じ条件で続ける" : "続けて解き直す"}
            backLabel={tab === "filter" ? "条件を変える" : "解き直しの最初に戻る"}
            onContinue={() => void load(tab, filter)}
            onBack={backToSetup}
          />
        )}
      </div>
    </div>
  );
}

// -----------------------------------------------------------------
// 部品
// -----------------------------------------------------------------

/**
 * ③ この回の結果：解いた数・正解数・正答率と、解いた問題の一覧。
 * 正答率の計算は summarizeSingle（shared/single-mode.ts）に任せ、ここでは表示だけをする。
 *
 * @param props.records この回で解いた問題の控え（解いた順）
 * @param props.note 上に添える文（「すべて解き終えました」など。なければ空文字）
 * @param props.headingRef 見出しの場所（結果に切り替えたとき、ここへフォーカスを移す）
 * @param props.continueLabel 続けるボタンの文字（タブによって変わる）
 * @param props.backLabel ①へ戻るボタンの文字
 * @param props.onContinue 続けるボタンを押したときに呼ぶ関数（同じ条件で、新しい回を始める）
 * @param props.onBack 戻るボタンを押したときに呼ぶ関数
 */
function SummaryView({
  records,
  note,
  headingRef,
  continueLabel,
  backLabel,
  onContinue,
  onBack,
}: {
  records: readonly SingleRecord[];
  note: string;
  headingRef: Ref<HTMLHeadingElement>;
  continueLabel: string;
  backLabel: string;
  onContinue: () => void;
  onBack: () => void;
}) {
  const summary = summarizeSingle(records);
  // 表の見出しのセル（th）と中身のセル（td）に共通の余白。左寄せは「分野」の列（文の列）だけ
  const cell = "border-b border-line px-2 py-2 text-left align-middle sm:px-3";
  /*
    番号・難易度・結果（◯×）・正解・あなたの答え（「ア」など）は、中身が短い列。左に寄せると、広い表の中で
    記号がマスの左にぽつんと寄って見えるので、左右も上下も中央にそろえる
    （どのサイトの表とも同じ考え。packages/ui/src/table-layout.ts。2026-12-03）
  */
  const center = "border-b border-line px-2 py-2 text-center align-middle sm:px-3";

  return (
    <section aria-labelledby="single-summary-heading" data-testid="single-summary">
      {/* tabIndex={-1} ＝ Tab キーでは止まらないが、プログラムからフォーカスを移せるようにする */}
      <h2
        id="single-summary-heading"
        ref={headingRef}
        tabIndex={-1}
        className="mb-3 text-xl font-bold text-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      >
        この回の結果
      </h2>
      {note && <p className="mb-3">{note}</p>}

      {summary.answered === 0 ? (
        <Notice kind="info" className="mb-4" data-testid="single-summary-empty">
          <p>この回は、1問も解かずに終了しました。問題を解くと、ここに正答率と解いた問題が出ます。</p>
        </Notice>
      ) : (
        <>
          {/* 3つの数。dl（説明つきの一覧）にすると、読み上げソフトでも「解いた数 4問」のように組で伝わる */}
          <dl className="mb-4 grid grid-cols-3 gap-2 sm:gap-3" data-testid="single-summary-stats">
            {[
              ["解いた数", `${summary.answered} 問`],
              ["正解数", `${summary.correct} 問`],
              ["正答率", `${summary.rate} %`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-line bg-paper px-2 py-3 text-center shadow-sm">
                <dt className="text-sm text-sub">{label}</dt>
                <dd className="mt-1 text-xl font-bold text-navy sm:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>

          {/*
            解いた問題の一覧（解いた順）。
            スマホ幅では、表にすると列が細くなりすぎて読めないので、1問ずつのカードの並び（ol）にする。
            広い画面（sm 以上）では表（table）にする。
            hidden・sm:hidden（display: none）で隠した方は、読み上げソフトにも読まれないので、同じ内容が2回読まれることはない
          */}
          <ol className="mb-4 space-y-2 sm:hidden" aria-label="この回で解いた問題">
            {records.map((r, i) => (
              <li
                key={`${r.questionId}-${i}`}
                className="rounded-lg border border-line bg-paper px-3 py-2 text-sm shadow-sm"
                data-testid="single-summary-item"
              >
                <p className="flex items-center justify-between gap-2">
                  <span className="font-bold text-navy">{i + 1} 問め</span>
                  <ResultMark correct={r.correct} />
                </p>
                <p>
                  {CATEGORY_LABELS[r.category]}・{SUB_CATEGORY_LABELS[r.subCategory]}・{DIFFICULTY_LABELS[r.difficulty]}
                </p>
                <p className="text-sub">
                  正解：<span className="font-bold text-ink">{r.answer}</span>　あなたの答え：{r.chosen}
                </p>
              </li>
            ))}
          </ol>
          <div className="mb-4 hidden overflow-x-auto rounded-lg border border-line bg-paper shadow-sm sm:block">
            <table className="w-full text-sm whitespace-nowrap">
              <caption className="sr-only">この回で解いた問題（解いた順）</caption>
              <thead className="bg-[#f3f6fb] text-navy">
                <tr>
                  <th scope="col" className={center}>番号</th>
                  <th scope="col" className={cell}>分野</th>
                  <th scope="col" className={center}>難易度</th>
                  <th scope="col" className={center}>結果</th>
                  <th scope="col" className={center}>正解</th>
                  <th scope="col" className={center}>あなたの答え</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r, i) => (
                  <tr key={`${r.questionId}-${i}`} data-testid="single-summary-row">
                    <td className={center}>{i + 1}</td>
                    {/* 分野と細かい分野は2行に分けて、表の横幅をおさえる */}
                    <td className={`${cell} whitespace-normal`}>
                      <span className="block">{CATEGORY_LABELS[r.category]}</span>
                      <span className="block text-sub">{SUB_CATEGORY_LABELS[r.subCategory]}</span>
                    </td>
                    <td className={center}>{DIFFICULTY_LABELS[r.difficulty]}</td>
                    <td className={center}>
                      <ResultMark correct={r.correct} />
                    </td>
                    <td className={`${center} font-bold`}>{r.answer}</td>
                    <td className={center}>{r.chosen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mb-4 text-sm text-sub">
            解いた記録は保存されていて、マイページの分野別・難易度別の正答率に出ます。
          </p>
        </>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button size="lg" className="w-full sm:w-auto" onClick={onContinue}>
          {continueLabel}
        </Button>
        <Button size="lg" variant="secondary" className="w-full sm:w-auto" onClick={onBack}>
          {backLabel}
        </Button>
        <LinkButton href="/mypage" size="lg" variant="secondary" className="w-full text-center sm:w-auto">
          マイページへ
        </LinkButton>
      </div>
    </section>
  );
}

/**
 * 1問の正誤の印。色だけで伝えないよう、◯・× の記号と「正解」「不正解」の文字も添える。
 *
 * @param props.correct 正解なら true
 */
function ResultMark({ correct }: { correct: boolean }) {
  return <span className={`font-bold ${correct ? "text-ok" : "text-ng"}`}>{correct ? "◯ 正解" : "× 不正解"}</span>;
}

/**
 * 選んだ条件では開始できない理由を返す（開始できるなら null）。
 * ボタンを押せなくするだけだと、なぜ押せないのかが分からないので、理由を文で出すために使う。
 *
 * @param value 今の条件
 * @returns 理由の文。開始できるなら null
 */
function cannotStartReason(value: FilterChoice): string | null {
  if (value.subCategories.length === 0 && value.difficulties.length === 0) return "分野と難易度を、それぞれ1つ以上選ぶと開始できます。";
  if (value.subCategories.length === 0) return "分野を1つ以上選ぶと開始できます。";
  if (value.difficulties.length === 0) return "難易度を1つ以上選ぶと開始できます。";
  return null;
}

/**
 * ① 絞り込みの条件を選ぶフォーム。
 *
 * 2026-12-01 UI の見直し（参考：過去問道場の「分野を選択」）：
 *   細かい分野を、大分野（アルゴリズムとプログラミング／情報セキュリティ）ごとのチェックの枠（共通の部品 CheckTiles）で、
 *   難易度も同じチェックの枠で、いくつでも組み合わせて選べるようにしました。
 *   「配列と再帰だけ」「基礎と標準だけ」のように、苦手なところをまとめて練習できるようにするためです。
 *   出し方は1つだけ選ぶものなので、今までどおりラジオボタン（1つだけ選べる丸いボタン）です。
 *
 * @param props.value 今の条件
 * @param props.pool プール全体の分類ごとの問題数（まだ読めていなければ null。そのときは数を出さない）
 * @param props.onChange 条件を変えたときに呼ぶ関数
 * @param props.onStart 「開始する」を押したときに呼ぶ関数
 */
function FilterForm({
  value,
  pool,
  onChange,
  onStart,
}: {
  value: FilterChoice;
  pool: PoolCounts | null;
  onChange: (f: FilterChoice) => void;
  onStart: () => void;
}) {
  const reason = cannotStartReason(value);

  /**
   * 1つの大分野の枠で選び方が変わったとき、ほかの大分野の選び方と合わせて、全体の一覧を作り直す。
   * 並びは ALL_SUB_CATEGORIES の順にそろえる（どの順で押しても、送る一覧が同じ順になるように）。
   */
  function changeSubs(category: (typeof CATEGORIES)[number], next: SubCategory[]) {
    const own = SUB_CATEGORIES_BY_CATEGORY[category];
    const kept = value.subCategories.filter((s) => !own.includes(s)); // ほかの大分野で選んでいるもの
    const set = new Set([...kept, ...next]);
    onChange({ ...value, subCategories: ALL_SUB_CATEGORIES.filter((s) => set.has(s)) });
  }

  return (
    <Card>
      <form
        aria-label="出題の条件"
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault(); // フォームの送信でページが読み込み直されないようにする
          if (reason === null) onStart();
        }}
      >
        {/* 細かい分野：大分野ごとに1つのチェックの枠の並び */}
        {CATEGORIES.map((c) => (
          <CheckTiles
            key={c}
            name={`sub-${c}`}
            legend={CATEGORY_LABELS[c]}
            columns={3}
            options={SUB_CATEGORIES_BY_CATEGORY[c].map((s) => ({
              value: s,
              label: SUB_CATEGORY_LABELS[s],
              // 数がまだ読めていないときは出さない（0問と出すと、問題がないように見えるため）
              count: pool ? (pool.subCategory[s] ?? 0) : undefined,
            }))}
            selected={value.subCategories.filter((s) => SUB_CATEGORIES_BY_CATEGORY[c].includes(s))}
            onChange={(next) => changeSubs(c, next)}
          />
        ))}

        <CheckTiles
          name="difficulty"
          legend="難易度"
          columns={3}
          options={DIFFICULTIES.map((d) => ({
            value: d,
            label: DIFFICULTY_LABELS[d],
            count: pool ? (pool.difficulty[d] ?? 0) : undefined,
          }))}
          selected={value.difficulties}
          onChange={(next) => onChange({ ...value, difficulties: next })}
        />

        {/*
          出し方（2026-11-29 開発者の依頼。サーバーでも値を確かめる）。
          fieldset と legend ＝ ラジオボタンのまとまりと、その名前。読み上げソフトは「出し方、グループ」と読む。
          has-checked: ＝ 中のラジオボタンが選ばれているとき、has-focus-visible: ＝ キーボードで選んでいるときの見た目（Tailwind v4）
        */}
        <fieldset>
          <legend className="mb-2 font-bold">出し方</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {SINGLE_ORDERS.map((o) => (
              <label
                key={o.id}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5 hover:border-navy/40 has-checked:border-navy/60 has-checked:bg-[#f3f6fb] has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sel"
              >
                <input
                  type="radio"
                  name="single-order"
                  value={o.id}
                  checked={value.order === o.id}
                  onChange={() => onChange({ ...value, order: o.id as SingleOrder })}
                  className="size-5 shrink-0 accent-navy"
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
          {/*
            出し方が「おすすめ順」か「未解答だけ」のときだけ、ラジオボタンの下に「未解答の問題の順番」を出す（2026-12-06）。
            出し方は PC では2列に並ぶので、選んだ出し方のすぐ下ではなく、並びの下にまとめて置く（並びの形を崩さないため）
          */}
          {canShuffleUnanswered(value.order) && (
            <UnansweredOrderChoice className="mt-3" shuffle={value.shuffle} onChange={(shuffle) => onChange({ ...value, shuffle })} />
          )}
        </fieldset>

        <div>
          {/*
            開始ボタン。大きく（size="lg"）、スマホでは幅いっぱいにして押しやすくする。
            何も選んでいないときは押せなくし、その理由をすぐ下に文で出す。
            aria-describedby ＝ ボタンと理由の文を結びつけ、読み上げソフトがボタンを読むときに理由も読むようにする
          */}
          <Button
            type="submit"
            size="lg"
            className="w-full sm:w-auto sm:min-w-60"
            disabled={reason !== null}
            aria-describedby={reason ? "single-start-reason" : undefined}
          >
            開始する
          </Button>
          {reason && (
            <p id="single-start-reason" className="mt-2 text-sm font-bold text-ng" data-testid="single-start-reason">
              {reason}
            </p>
          )}
        </div>
      </form>
    </Card>
  );
}
