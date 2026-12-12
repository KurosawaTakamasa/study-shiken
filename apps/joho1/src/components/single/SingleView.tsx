"use client";
/*
  ================================================================
  SingleView：1問ずつのモードの中身（2026-11-30 開発者の依頼）
  ================================================================
  AWS AI の1問ずつ（apps/aif/src/components/single/SingleView.tsx）と同じ「はじめ → 解く → 結果」の流れを、
  ログインのない情報Ⅰのアプリで作ったものです。"use client" ＝ ブラウザで動く部品の印
  （選んだ条件・マークした答え・今の問題など、操作のたびに変わる値〈状態〉を持つため）。

  ■ 流れ（3つの段階。状態 phase で切り替える）
    1. はじめ（setup）
         出題範囲（分野(1)〜(4)をチェックの枠でいくつでも）と、出し方（おすすめ順・ランダム・未解答だけ・間違えた問題だけ）を選び、
         「開始する」を押す。開いただけでは問題を読み込まない（選ぶ前に読み込んでも、むだになるため）。
         URL の ?order=wrong などで来たときは、その出し方を選んだ状態で始まる（記録のページの「間違えた問題を解き直す」）。
         出し方が「おすすめ順」か「未解答だけ」のときは、そのすぐ下で「未解答の問題の順番」（順番どおり／ランダム）も選べる
         （2026-12-06。URL の ?shuffle=1 でランダムを選んでおける。packages/ui の UnansweredOrderChoice）。
         分野は ?area=3（1つ。今までの形）や ?area=1,3（複数。2026-12-01 から）でも選べる。
    2. 解いている（solving）
         「開始する」で、端末の中の記録から出す順番をすべて決め（packages/single-core の pickSingle）、
         問題文を SINGLE_BATCH 問ずつサーバー（getSingleQuestions）から受け取って、1問ずつ解く。
         「解答する」→ サーバー（gradeSingle）が採点して、その1問の正解・解説を返す → 端末に記録 → 「次の問題へ」。
         上の「終了する」は、いつでも押せる。
    3. 結果（summary）
         この回（開始してから終了するまで）に解いた数・正解の数・正答率と、解いた問題の一覧を出す。

  ■ 正解は解答のあとにだけ届く
    受け取る問題文には、正解・解説が入っていません（CLAUDE.md のルール1）。
    正解・解説は、解答を送ったあとに、その1問の分だけが届きます（src/app/actions.ts の gradeSingle）。

  ■ 記録は端末の中だけ
    1問を解くたびに、問題の ID・正解したか・解いた日時だけを localStorage に残します（src/lib/single-record.ts）。
    サーバーには送りません。記録のページ（/record）の「1問ずつの記録」は、この記録から作ります。
    大問は空欄がたくさんあるので、満点のときだけ「正解」として記録します（部分点は、この画面の得点にだけ出す）。
*/

import { useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";

import type { GradedQuestion } from "@study-shiken/joho1-core/grading";
import { AREAS, type AreaId } from "@study-shiken/joho1-core/topics";
import type { BlankAnswers, PublicQuestion } from "@study-shiken/joho1-core/types";
import {
  canShuffleUnanswered,
  ORDER_NOTES,
  orderLabel,
  parseOrder,
  parseShuffle,
  pickSingle,
  SINGLE_BATCH,
  SINGLE_ORDERS,
  type SingleOrder,
} from "@study-shiken/single-core/orders";
import { summarizeSession, type CatalogItem } from "@study-shiken/single-core/stats";
import { CheckTiles } from "@study-shiken/ui/CheckTiles";
import { useLeaveGuard } from "@study-shiken/ui/leave-guard";
import { UnansweredOrderChoice } from "@study-shiken/ui/UnansweredOrderChoice";

import { getSingleQuestions, gradeSingle } from "@/app/actions";
import { AnswerSheet } from "@/components/exam/AnswerSheet";
import { GradedDetail } from "@/components/GradedDetail";
import { QuestionView } from "@/components/question/QuestionView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { areasLabel, groupLabel, parseAreas, singleStore } from "@/lib/single-record";

/** 画面の段階（はじめ・解いている・結果） */
type Phase = "setup" | "solving" | "summary";

/** この回に解いた1問の記録（結果の画面の一覧に出す） */
type LogItem = { id: string; title: string; area: AreaId; correct: boolean; earned: number; points: number };

/**
 * 1問ずつのモードの中身。
 *
 * @param props.catalog 出してよい問題の一覧（ID・分野・題。サーバーが reviewed・published から作ったもの。正解は入らない）
 * @param props.relatedWords 問題の ID → その問題の論点の用語（解説の下に出す。用語は答えではないので、先に渡してよい）
 */
export function SingleView({
  catalog,
  relatedWords,
}: {
  catalog: CatalogItem<AreaId>[];
  relatedWords: Record<string, { slug: string; term: string }[]>;
}) {
  const params = useSearchParams();
  const { attempts, ready } = singleStore.useAttempts();
  const [phase, setPhase] = useState<Phase>("setup");
  // 範囲：選んだ分野の番号の配列（AREAS の順。すべて選んでいれば「すべての分野」。空なら開始できない）
  const [areas, setAreas] = useState<AreaId[]>(() => parseAreas(params.get("area")));
  const [order, setOrder] = useState<SingleOrder>(() => parseOrder(params.get("order"))); // 出し方
  // 未解答の問題の順番（2026-12-06。false ＝ 順番どおり〈既定〉、true ＝ ランダム）。URL の ?shuffle=1 でランダムを選んでおける
  const [shuffle, setShuffle] = useState(() => parseShuffle(params.get("shuffle")));
  const [queue, setQueue] = useState<string[]>([]); //             この回で出す問題の ID（出す順。「開始する」で決める）
  const [loaded, setLoaded] = useState<PublicQuestion[]>([]); //   サーバーから受け取った問題文（queue の先頭から順に）
  const [index, setIndex] = useState(0); //                        今の問題の位置（queue の中の番号）
  const [answers, setAnswers] = useState<BlankAnswers>({}); //     今の問題でマークした答え
  const [graded, setGraded] = useState<{ result: GradedQuestion; correct: boolean; saved: boolean } | null>(null);
  // 今サーバーと通信している操作（読み込み中か、採点中か）。null なら何もしていない
  const [busy, setBusy] = useState<"load" | "submit" | null>(null);
  const [error, setError] = useState("");
  const [log, setLog] = useState<LogItem[]>([]); //                この回に解いた問題（解いた順）

  /*
    解いている途中（開始してから終了するまで）は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    解答した問題の記録は端末に残っていますが、この回のまとめと、今の問題でマークした答えは消えるため、先に知らせます。
  */
  useLeaveGuard(
    phase === "solving",
    "解答した問題の記録は、解答するたびにこの端末に保存しています。読み込み直すと、この回のまとめ（解いた数・正答率）と、まだ解答していない今の問題でマークした答えが消えます。",
  );

  /*
    読み込みの「番号札」。useRef ＝ 描き直しても値が残り、書き換えても描き直しが起きない入れ物。
    読み込みの途中で「終了する」を押して、また始めたとき、前の読み込みの結果があとから届くことがあります。
    そのときに古い結果で画面を書き換えないよう、読み込むたびに番号を1つ進め、最新の番号の結果だけを使います。
  */
  const loadSeq = useRef(0);

  /*
    URL に ?order=（や ?area=）が付いて開かれたら、「はじめ」の画面に戻し、その条件を選んだ状態にする。
    このアプリは Cache Components が有効で、ページを移っても、前に開いた画面の状態（state）を残しておき、
    戻ったときにそのまま見せます（React の Activity というしくみ）。そのため、1問ずつの結果の画面を出したまま記録のページへ行き、
    「間違えた問題を解き直す」で戻ると、前の結果の画面が出てしまいます。
    Activity は、画面を隠すときに effect（useEffect の処理）を片づけ、また見せるときにもう一度動かすので、
    ここで URL を読み直して条件を選び直します（URL に条件のないメニューの「1問ずつ」から来たときは、前の状態のまま続けられる）。
  */
  const orderParam = params.get("order");
  const shuffleParam = params.get("shuffle");
  const areaParam = params.get("area");
  useEffect(() => {
    if (orderParam === null && shuffleParam === null && areaParam === null) return;
    loadSeq.current++; // 読み込みの途中なら、その結果を使わない
    // URL（React の外の値）に合わせて状態を選び直す（上の説明の理由で、effect の中で行う）
    /* eslint-disable react-hooks/set-state-in-effect */
    setOrder(parseOrder(orderParam));
    setShuffle(parseShuffle(shuffleParam));
    setAreas(parseAreas(areaParam));
    setBusy(null);
    setError("");
    setPhase("setup");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [orderParam, shuffleParam, areaParam]);

  /*
    はじめの画面に出す、範囲の問題の数の内訳（端末の記録から数える）。
    pickSingle の範囲には、分野の番号の配列をそのまま渡せる（配列のどれかに入る問題。空の配列なら0問。packages/single-core/src/orders.ts）
  */
  const counts = pickSingle(catalog, attempts, areas, order).counts;
  // 分野ごとの問題の数（チェックの枠の横に出す。記録によらない、出してよい問題の数）
  const areaOptions = AREAS.map((a) => ({
    value: a.id,
    label: groupLabel(a.id),
    count: catalog.filter((c) => c.group === a.id).length,
  }));
  /*
    開始できない理由（なければ空の文字）。ボタンを押せなくするだけだと、なぜ押せないのかが分からないので、文でも出す。
    記録を読み終えるまで（ready でない間）も押せないが、そのときは下の数の欄に「読んでいます…」が出るので、ここでは書かない。
  */
  const cannotStart = areas.length === 0 ? "分野を1つ以上選ぶと、開始できます。" : "";

  /**
   * queue の from 番めから、SINGLE_BATCH 問の問題文をサーバーから受け取る。
   *
   * @param ids この回で出す問題の ID（出す順）
   * @param from 受け取り始める位置
   */
  async function loadBatch(ids: string[], from: number) {
    const seq = ++loadSeq.current;
    setBusy("load");
    setError("");
    try {
      const r = await getSingleQuestions(ids.slice(from, from + SINGLE_BATCH));
      if (seq !== loadSeq.current) return; // 古い読み込みの結果は使わない
      if (!r.ok) throw new Error(r.message);
      setLoaded((prev) => [...prev.slice(0, from), ...r.questions]);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setError(e instanceof Error && e.message ? e.message : "問題を読み込めませんでした。通信の状態を確かめてください。");
    } finally {
      if (seq === loadSeq.current) setBusy(null);
    }
  }

  /** この回を始める（「開始する」「同じ条件で続ける」）。出す順番は、今の端末の記録から決める */
  function start() {
    // 未解答の問題の順番は、選べる出し方（おすすめ順・未解答だけ）のときだけ効く（pickSingle の中で確かめる）。
    // ランダムの並びは、ここで1回だけ決める（解いている途中で並びを変えない）
    const ids = pickSingle(catalog, singleStore.read(), areas, order, shuffle).ids;
    setQueue(ids);
    setLoaded([]);
    setIndex(0);
    setAnswers({});
    setGraded(null);
    setLog([]);
    setPhase("solving");
    window.scrollTo({ top: 0 });
    if (ids.length > 0) void loadBatch(ids, 0);
  }

  /** この回を終えて、結果の画面へ */
  function finish() {
    loadSeq.current++; // 読み込みの途中なら、その結果を使わない
    setBusy(null);
    setPhase("summary");
    window.scrollTo({ top: 0 });
  }

  /** はじめの画面へ戻る（条件を変える） */
  function backToSetup() {
    loadSeq.current++;
    setBusy(null);
    setError("");
    setPhase("setup");
    window.scrollTo({ top: 0 });
  }

  /* ---------------- 1. はじめ（setup） ---------------- */
  if (phase === "setup") {
    return (
      <Card as="section" aria-labelledby="single-setup-title" className="max-w-3xl" data-testid="single-setup">
        <h2 id="single-setup-title" className="section-title mb-4">
          条件を選んでください
        </h2>
        {/* form にして onSubmit で始めると、Enter キーでも始められる。preventDefault ＝ ページの読み直し（フォームの送信）を止める */}
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            start();
          }}
        >
          {/*
            出題範囲：チェックの枠（packages/ui/src/CheckTiles.tsx）で、分野をいくつでも選べる。各分野の問題の数も出す。
            「すべて選ぶ」「すべて外す」で、まとめて切り替えられる。
          */}
          <CheckTiles legend="出題範囲（分野）" options={areaOptions} selected={areas} onChange={setAreas} name="single-areas" />

          {/* fieldset と legend ＝ ラジオボタンのまとまりと、その見出し（読み上げソフトが「出し方」のまとまりだと分かる） */}
          <fieldset>
            <legend className="mb-2 font-bold">出し方</legend>
            <div className="space-y-2">
              {SINGLE_ORDERS.map((o) => (
                // Fragment（<>…</>）＝ 外側に余分な要素を作らずに、ラジオボタンと「未解答の問題の順番」をまとめる入れ物
                <Fragment key={o.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-md border-2 px-3 py-2 ${
                      order === o.id ? "border-sel bg-blue-50" : "border-line bg-white hover:border-navy"
                    }`}
                  >
                    <input
                      type="radio"
                      name="single-order"
                      value={o.id}
                      checked={order === o.id}
                      onChange={() => setOrder(o.id)}
                      className="mt-1 size-4 shrink-0 accent-sel"
                    />
                    <span className="min-w-0">
                      <span className="block font-bold break-words">{o.label}</span>
                      <span className="block text-sm text-sub">{ORDER_NOTES[o.id]}</span>
                    </span>
                  </label>
                  {/*
                    選んだ出し方が「おすすめ順」か「未解答だけ」のときだけ、そのすぐ下に「未解答の問題の順番」を出す（2026-12-06）。
                    ml-7 ＝ 少し字下げして、上の出し方についての設定だと分かるようにする
                  */}
                  {order === o.id && canShuffleUnanswered(o.id) && (
                    <UnansweredOrderChoice shuffle={shuffle} onChange={setShuffle} className="ml-7" />
                  )}
                </Fragment>
              ))}
            </div>
          </fieldset>

          {/* 記録を読み終えるまでは数を出さない（サーバーで作った最初の表示では、記録がまだ読めないため） */}
          <p className="text-sm text-sub" data-testid="single-setup-counts">
            {ready
              ? `この範囲の問題 ${counts.total}問（まだ解いていない ${counts.unanswered}問・前に間違えた ${counts.wrong}問）`
              : "この端末の記録を読んでいます…"}
          </p>

          <div>
            {/*
              開始ボタンは大きく、スマホの幅では横いっぱいにする（いちばん大事な操作なので、指で押しやすく）。
              aria-describedby ＝ ボタンを選んだときに、読み上げソフトが「開始できない理由」の文も一緒に読む
            */}
            <Button
              type="submit"
              size="lg"
              className="w-full sm:w-auto"
              disabled={!ready || cannotStart !== ""}
              aria-describedby={cannotStart ? "single-start-note" : undefined}
            >
              開始する
            </Button>
            {cannotStart && (
              <p id="single-start-note" className="mt-2 text-sm font-bold text-ng" data-testid="single-start-note">
                {cannotStart}
              </p>
            )}
          </div>
          <p className="text-sm text-sub">登録は要りません。解いた記録は、この端末のブラウザの中だけに残ります（サーバーには送りません）。</p>
        </form>
      </Card>
    );
  }

  /* ---------------- 3. 結果（summary） ---------------- */
  if (phase === "summary") {
    const sum = summarizeSession(log);
    return (
      // data-focus-screen ＝ 結果の画面の印（暗い表示と下のタブバーを使わない。packages/ui/src/mobile.css）
      <div className="max-w-3xl space-y-4" data-testid="single-summary" data-focus-screen>
        <Card as="section" aria-labelledby="single-summary-title">
          <h2 id="single-summary-title" className="section-title mb-1">
            この回の結果
          </h2>
          <p className="mb-4 text-sm text-sub">
            出題範囲：{areasLabel(areas)}／出し方：{orderLabel(order, shuffle)}
          </p>
          {sum.answered === 0 ? (
            <p data-testid="single-summary-empty">この回は、まだ1問も解いていません。</p>
          ) : (
            // dl ＝ 「項目名と値」の組の一覧（読み上げソフトにも、組であることが伝わる）
            <dl className="grid grid-cols-3 gap-2 text-center" data-testid="single-summary-stats">
              <div className="rounded-md bg-bg p-3">
                <dt className="text-xs text-sub">解いた数</dt>
                <dd className="text-2xl font-bold">{sum.answered}問</dd>
              </div>
              <div className="rounded-md bg-bg p-3">
                <dt className="text-xs text-sub">正解の数</dt>
                <dd className="text-2xl font-bold">{sum.correct}問</dd>
              </div>
              <div className="rounded-md bg-bg p-3">
                <dt className="text-xs text-sub">正答率</dt>
                <dd className="text-2xl font-bold text-navy">{sum.rate}%</dd>
              </div>
            </dl>
          )}
          {sum.answered > 0 && <p className="mt-4 text-sm text-sub">解いた記録は、1問ごとにこの端末に保存しています。記録のページでも見られます。</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={start}>同じ条件で続ける</Button>
            <Button variant="secondary" onClick={backToSetup}>
              条件を変える
            </Button>
            <LinkButton variant="secondary" href="/record">
              記録を見る
            </LinkButton>
          </div>
        </Card>

        {log.length > 0 && (
          <Card as="section" aria-labelledby="single-log-title">
            <h2 id="single-log-title" className="mb-3 font-bold text-navy">
              解いた問題
            </h2>
            {/* 表にすると 375px の画面で列がはみ出すので、1問を1行のグリッドにする（題の列だけが、残りの幅で折り返す） */}
            <ol className="divide-y divide-line" data-testid="single-log">
              {log.map((item, i) => (
                <li key={`${item.id}-${i}`} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 py-2 text-sm">
                  <span className="whitespace-nowrap">
                    <span className="text-sub">{i + 1}.</span>{" "}
                    {/* 色だけでなく、記号と文字でも正誤を示す */}
                    <span className={`font-bold ${item.correct ? "text-ok" : "text-ng"}`}>
                      {item.correct ? "◯" : "×"}
                      <span className="sr-only">{item.correct ? "正解" : "不正解"}</span>
                    </span>
                  </span>
                  <span className="min-w-0 break-words">
                    <span className="text-sub">分野({item.area})</span> {item.title}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    {item.earned} / {item.points}点
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>
    );
  }

  /* ---------------- 2. 解いている（solving） ---------------- */
  const q = loaded[index]?.id === queue[index] ? loaded[index] : undefined;
  const sum = summarizeSession(log);
  const unmarked = q ? q.blanks.filter((b) => !answers[b.id]).length : 0;

  /** 解答する：サーバーで採点して、その1問の正解・解説を受け取り、端末に記録する */
  async function answer() {
    if (!q) return;
    setBusy("submit");
    setError("");
    try {
      const r = await gradeSingle(q.id, answers);
      if (!r.ok) throw new Error(r.message);
      const saved = singleStore.append({ id: q.id, correct: r.correct, at: new Date().toISOString() });
      setGraded({ result: r.graded, correct: r.correct, saved });
      setLog((prev) => [...prev, { id: q.id, title: q.title, area: q.area, correct: r.correct, earned: r.graded.earned, points: r.graded.points }]);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "採点できませんでした。通信の状態を確かめてください。");
    } finally {
      setBusy(null);
    }
  }

  /** 次の問題へ。受け取った問題文を使い切ったら、次の SINGLE_BATCH 問を受け取る */
  function next() {
    const n = index + 1;
    setIndex(n);
    setAnswers({});
    setGraded(null);
    window.scrollTo({ top: 0 });
    if (n < queue.length && !loaded[n]) void loadBatch(queue, n);
  }

  return (
    // data-focus-screen ＝ 問題を解いている画面の印。この画面では、暗い表示と下のタブバーを使わない（本番に近い白い画面で集中できるように。packages/ui/src/mobile.css）
    <div className="space-y-4" data-testid="single" data-focus-screen>
      {/* 上の帯：今の条件と、この回の数。「終了する」はいつでも押せる（採点の途中だけ、記録の取りこぼしを防ぐため待つ） */}
      <div className="rounded-lg border border-line bg-paper p-3 sm:p-4" data-testid="single-bar">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 text-sm">
            <p className="break-words">
              <span className="text-sub">出題範囲：</span>
              {areasLabel(areas)}
            </p>
            <p className="break-words">
              <span className="text-sub">出し方：</span>
              {orderLabel(order, shuffle)}
            </p>
            <p className="mt-1 font-bold" data-testid="single-counts">
              この回で解いた数 {sum.answered}問・正解 {sum.correct}問
              {queue.length > 0 && (
                <span className="ml-2 font-normal text-sub">
                  （{Math.min(index + 1, queue.length)} / {queue.length}問め）
                </span>
              )}
            </p>
          </div>
          <Button variant="secondary" onClick={finish} disabled={busy === "submit"}>
            終了する
          </Button>
        </div>
      </div>

      {error && (
        <Notice kind="error">
          <p>{error}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {/* 読み込みに失敗したときは、もう一度読み込めるようにする */}
            {!q && index < queue.length && (
              <Button onClick={() => void loadBatch(queue, index)} disabled={busy !== null}>
                もう一度読み込む
              </Button>
            )}
            <Button variant="secondary" onClick={backToSetup}>
              条件を変える
            </Button>
          </div>
        </Notice>
      )}
      {busy === "load" && <p className="text-sub">問題を読み込んでいます…</p>}

      {/* 出す問題がない・すべて出し終えた */}
      {index >= queue.length && (
        <Card className="max-w-3xl" data-testid="single-empty">
          <p className="mb-4">
            {queue.length > 0
              ? "この条件の問題は、すべて出し終えました。"
              : order === "unanswered"
                ? "この範囲の問題は、すべて解きました。出し方を変えると、もう一度解けます。"
                : order === "wrong"
                  ? "この範囲に、前に間違えた問題はありません。"
                  : "この範囲の問題はまだありません。"}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={finish}>終了する</Button>
            <Button variant="secondary" onClick={backToSetup}>
              条件を変える
            </Button>
          </div>
        </Card>
      )}

      {q && (
        <>
          {/* grid-cols-1 ＝ 1列の幅を画面の幅までにする（プログラムのような横に長い中身で、列が広がってはみ出さないように） */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
            {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（画面の端とカードの余白が重なり、問題文の幅が狭くなるため。2026-12-12） */}
            <Card as="section" aria-labelledby="single-q" className="max-sm:p-3" data-testid="question" data-qid={q.id}>
              <h2 id="single-q" className="section-title mb-1">
                {q.title}
                <span className="ml-2 text-sm font-normal text-sub">（{q.kind === "daimon" ? "大問" : "小問"}・配点 {q.points}）</span>
              </h2>
              <p className="mb-4 text-xs text-sub">{groupLabel(q.area)}</p>
              <QuestionView question={q} />
            </Card>

            {/* lg:sticky ＝ パソコンの幅では、問題文を下に読み進めても、解答欄が画面の上についてくる */}
            <div className="lg:sticky lg:top-4 lg:self-start">
              <AnswerSheet question={q} answers={answers} disabled={graded !== null || busy !== null} onChange={setAnswers} />
              {!graded ? (
                <div className="mt-3">
                  <Button className="w-full" onClick={() => void answer()} disabled={busy !== null || unmarked > 0}>
                    {busy === "submit" ? "採点しています…" : "解答する"}
                  </Button>
                  {unmarked > 0 && <p className="mt-2 text-sm text-sub">すべての空欄にマークすると、解答できます（あと {unmarked}）。</p>}
                </div>
              ) : (
                <div className="mt-3 rounded-md border-2 border-line bg-white p-3" data-testid="single-result">
                  <p className="text-base font-bold">
                    {/* 色だけでなく、記号と文字でも正誤を示す */}
                    <span className={graded.correct ? "text-ok" : "text-ng"}>{graded.correct ? "◯ 正解" : "× 不正解"}</span>
                    <span className="ml-3 tabular-nums">
                      {graded.result.earned} / {graded.result.points}点
                    </span>
                  </p>
                  {!graded.correct && graded.result.items.length > 1 && (
                    <p className="mt-1 text-sm text-sub">すべての空欄が合っていると「正解」として記録します。</p>
                  )}
                  {!graded.saved && (
                    <p className="mt-1 text-sm text-sub">このブラウザでは記録を保存できませんでした（プライベートブラウズなど）。</p>
                  )}
                  <Button className="mt-3 w-full" onClick={next}>
                    次の問題へ
                  </Button>
                </div>
              )}
            </div>
          </div>

          {graded && (
            // max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12）
            <Card as="section" aria-labelledby="single-expl-title" className="max-sm:p-3" data-testid="single-explanation">
              <h2 id="single-expl-title" className="section-title mb-3">
                答え合わせと解説
              </h2>
              <div className="space-y-4 text-sm">
                <GradedDetail graded={graded.result} question={q} relatedWords={relatedWords[q.id] ?? []} />
              </div>
              <Button className="mt-4 max-sm:w-full" onClick={next}>
                次の問題へ
              </Button>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
