"use client";
/*
  ================================================================
  SingleView：1問ずつのモードの中身（2026-11-30 開発者の依頼）
  ================================================================
  AWS AI の1問ずつ（apps/aif/src/components/single/SingleView.tsx）と同じ「はじめ → 解く → 結果」の流れを、
  ログインのない生物のアプリで作ったものです。情報Ⅰのアプリ（apps/joho1/src/components/single/SingleView.tsx）とも同じ形です。
  "use client" ＝ ブラウザで動く部品の印（選んだ条件・選んだ答え・今の問題など、操作のたびに変わる値〈状態〉を持つため）。

  ■ 「1問」の大きさ
    1問＝共通テストの中問1つ（リード文＋小問の問1・問2…）です（packages/bio-core/src/types.ts）。
    すべての小問が満点のときだけ「正解」として記録します（部分点は、この画面の得点にだけ出す）。

  ■ 流れ（3つの段階。状態 phase で切り替える）
    1. はじめ（setup）
         出題範囲（分野1〜6。チェックの枠でいくつでも選べる）と、出し方（おすすめ順・ランダム・未解答だけ・間違えた問題だけ）を選び、
         「開始する」を押す。開いただけでは問題を読み込まない（選ぶ前に読み込んでも、むだになるため）。
         URL の ?order=wrong などで来たときは、その出し方を選んだ状態で始まる（記録のページの「間違えた問題を解き直す」）。
         出し方が「おすすめ順」か「未解答だけ」のときは、そのすぐ下で「未解答の問題の順番」（順番どおり／ランダム）も選べる
         （2026-12-06。URL の ?shuffle=1 でランダムを選んでおける。packages/ui の UnansweredOrderChoice）。
         分野は ?field=3（1つ）でも ?field=1,3（いくつか。2026-12-01 に足した）でも選んだ状態で始められる。

  ■ 分野をチェックの枠で選ぶ（2026-12-01 開発者の決定。参考：過去問道場の「分野を指定して出題」）
    前は <select> で「すべて」か「分野1つ」しか選べませんでした。定期テストの範囲は「第3章と第4章」のように
    いくつかの章にまたがることが多いので、共通の部品 CheckTiles（packages/ui/src/CheckTiles.tsx）で、いくつでも選べるようにしました。
    1つも選んでいないときは、出す問題がないので「開始する」を押せなくし、その理由を文で出します。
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
    サーバーには送りません。記録のページ（/history）の「1問ずつの記録」は、この記録から作ります。
*/

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";

import { fieldName, FIELDS, LECTURES, type FieldId } from "@study-shiken/bio-core/fields";
import type { GradedQuestion } from "@study-shiken/bio-core/grading";
import { markNumbers } from "@study-shiken/bio-core/sets";
import { markKey, type AnswerMap, type PublicQuestion } from "@study-shiken/bio-core/types";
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
import { BlockView } from "@/components/BlockView";
import { LessonMovie } from "@study-shiken/ui/LessonMovie";
import { PartView } from "@/components/ExamRunner";
import { PartResult, QuestionClassify } from "@/components/ResultView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { groupLabel, singleStore } from "@/lib/single-record";

/** 画面の段階（はじめ・解いている・結果） */
type Phase = "setup" | "solving" | "summary";

/** この回に解いた1問の記録（結果の画面の一覧に出す） */
type LogItem = { id: string; title: string; field: FieldId; correct: boolean; earned: number; max: number };

/** すべての分野の番号（1〜6。FIELDS の順） */
const ALL_FIELDS: FieldId[] = FIELDS.map((f) => f.id);

/**
 * URL の ?field= を確かめて、選んだ分野の番号の並びにする。
 *   ?field=3   … 分野3だけ（前からある、1つを指定する形。今もそのまま読む）
 *   ?field=1,3 … 分野1と3（2026-12-01 に足した、いくつかを指定する形。「,」で区切る）
 *   なし・知らない値だけ … すべての分野
 * URL はだれでも書き換えられるので、知っている番号（1〜6）だけを受け付けます。
 * 並びは FIELDS の順にそろえ、同じ番号が2回あっても1つにします（filter で FIELDS の側から選ぶため）。
 *
 * @param raw URL の値（なければ null）
 * @returns 選んだ分野の番号（1つ以上）
 */
function parseFields(raw: string | null): FieldId[] {
  const parts = (raw ?? "").split(",").map((x) => x.trim());
  const picked = ALL_FIELDS.filter((id) => parts.includes(String(id)));
  return picked.length > 0 ? picked : ALL_FIELDS;
}

/**
 * 選んだ範囲の呼び名（解いている画面の上の帯と、結果の画面の「出題範囲：…」に出す）。
 *
 * @param fields 選んだ分野の番号
 * @returns 「すべての分野」「分野3：ヒトの体の調節」「分野1・3（2つの分野：生物の特徴、ヒトの体の調節）」など
 */
function scopeLabel(fields: readonly FieldId[]): string {
  if (fields.length === ALL_FIELDS.length) return groupLabel(null);
  if (fields.length === 1) return groupLabel(fields[0]);
  return `分野${fields.join("・")}（${fields.length}つの分野：${fields.map((f) => fieldName(f)).join("、")}）`;
}

/**
 * 1問（中問）の、解答番号の鍵の並び（すべてに答えたかを数えるため）。
 *
 * @param q 問題
 */
function keysOf(q: PublicQuestion): string[] {
  return q.parts.flatMap((p) => Array.from({ length: p.marks }, (_, i) => markKey(q.id, p.no, i + 1)));
}

/**
 * 1問ずつのモードの中身。
 *
 * @param props.catalog 出してよい問題の一覧（ID・分野・テーマ。サーバーが reviewed・published から作ったもの。正解は入らない）
 */
export function SingleView({ catalog }: { catalog: CatalogItem<FieldId>[] }) {
  const params = useSearchParams();
  const { attempts, ready } = singleStore.useAttempts();
  const [phase, setPhase] = useState<Phase>("setup");
  const [fields, setFields] = useState<FieldId[]>(() => parseFields(params.get("field"))); // 範囲（選んだ分野。空なら開始できない）
  const [order, setOrder] = useState<SingleOrder>(() => parseOrder(params.get("order"))); //   出し方
  // 未解答の問題の順番（2026-12-06。false ＝ 順番どおり〈既定〉、true ＝ ランダム）。URL の ?shuffle=1 でランダムを選んでおける
  const [shuffle, setShuffle] = useState(() => parseShuffle(params.get("shuffle")));
  const [queue, setQueue] = useState<string[]>([]); //             この回で出す問題の ID（出す順。「開始する」で決める）
  const [loaded, setLoaded] = useState<PublicQuestion[]>([]); //   サーバーから受け取った問題文（queue の先頭から順に）
  const [index, setIndex] = useState(0); //                        今の問題の位置（queue の中の番号）
  const [answers, setAnswers] = useState<AnswerMap>({}); //        今の問題で選んだ答え
  const [graded, setGraded] = useState<{ result: GradedQuestion; correct: boolean; saved: boolean } | null>(null);
  // 今サーバーと通信している操作（読み込み中か、採点中か）。null なら何もしていない
  const [busy, setBusy] = useState<"load" | "submit" | null>(null);
  const [error, setError] = useState("");
  const [log, setLog] = useState<LogItem[]>([]); //                この回に解いた問題（解いた順）

  /*
    解いている途中（開始してから終了するまで）は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    解答した問題の記録は端末に残っていますが、この回のまとめと、今の問題で選んだ答えは消えるため、先に知らせます。
  */
  useLeaveGuard(
    phase === "solving",
    "解答した問題の記録は、解答するたびにこの端末に保存しています。読み込み直すと、この回のまとめ（解いた数・正答率）と、まだ解答していない今の問題で選んだ答えが消えます。",
  );

  /*
    読み込みの「番号札」。useRef ＝ 描き直しても値が残り、書き換えても描き直しが起きない入れ物。
    読み込みの途中で「終了する」を押して、また始めたとき、前の読み込みの結果があとから届くことがあります。
    そのときに古い結果で画面を書き換えないよう、読み込むたびに番号を1つ進め、最新の番号の結果だけを使います。
  */
  const loadSeq = useRef(0);

  /*
    URL に ?order=（や ?field=）が付いて開かれたら、「はじめ」の画面に戻し、その条件を選んだ状態にする。
    このアプリは Cache Components が有効で、ページを移っても、前に開いた画面の状態（state）を残しておき、
    戻ったときにそのまま見せます（React の Activity というしくみ）。そのため、1問ずつの結果の画面を出したまま記録のページへ行き、
    「間違えた問題を解き直す」で戻ると、前の結果の画面が出てしまいます。
    Activity は、画面を隠すときに effect（useEffect の処理）を片づけ、また見せるときにもう一度動かすので、
    ここで URL を読み直して条件を選び直します（URL に条件のないメニューの「1問ずつ」から来たときは、前の状態のまま続けられる）。
  */
  const orderParam = params.get("order");
  const shuffleParam = params.get("shuffle");
  const fieldParam = params.get("field");
  useEffect(() => {
    if (orderParam === null && shuffleParam === null && fieldParam === null) return;
    loadSeq.current++; // 読み込みの途中なら、その結果を使わない
    // URL（React の外の値）に合わせて状態を選び直す（上の説明の理由で、effect の中で行う）
    /* eslint-disable react-hooks/set-state-in-effect */
    setOrder(parseOrder(orderParam));
    setShuffle(parseShuffle(shuffleParam));
    setFields(parseFields(fieldParam));
    setBusy(null);
    setError("");
    setPhase("setup");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [orderParam, shuffleParam, fieldParam]);

  // はじめの画面に出す、範囲の問題の数の内訳（端末の記録から数える）。fields は配列なので、そのどれかに入る問題を数える
  const counts = pickSingle(catalog, attempts, fields, order).counts;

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
    if (fields.length === 0) return; // 範囲を1つも選んでいないときは始めない（ボタンも押せないが、Enter キーで送られたときのため）
    // 未解答の問題の順番は、選べる出し方（おすすめ順・未解答だけ）のときだけ効く（pickSingle の中で確かめる）。
    // ランダムの並びは、ここで1回だけ決める（解いている途中で並びを変えない）
    const ids = pickSingle(catalog, singleStore.read(), fields, order, shuffle).ids;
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
      <Card as="section" aria-labelledby="single-setup-title" data-testid="single-setup">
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
            出題範囲（分野）のチェックの枠。各分野の横に、出してよい問題の数を出す（catalog から数える。端末の記録には関係ない）。
            生物基礎の分野は授業資料の章と同じ番号なので、「第◯章」も小さく添えて、授業の範囲と照らし合わせやすくする。
          */}
          <CheckTiles
            legend="出題範囲（分野）"
            name="single-fields"
            options={FIELDS.map((f) => ({
              value: f.id,
              label: `分野${f.id}：${f.name}`,
              count: catalog.filter((c) => c.group === f.id).length,
              note: `授業の第${f.id}章`,
            }))}
            selected={fields}
            onChange={setFields}
          />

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

          {/*
            記録を読み終えるまでは数を出さない（サーバーで作った最初の表示では、記録がまだ読めないため）。
            分野を1つも選んでいないときは、数の代わりに「開始できない理由」を出す（ボタンを押せない理由が分かるように）。
            aria-live="polite" ＝ 中身が変わったら、読み上げソフトが今の読み上げのあとに読む（チェックを変えるたびに数が変わるため）。
          */}
          <p className="text-sm text-sub" data-testid="single-setup-counts" aria-live="polite">
            {fields.length === 0
              ? "出題範囲の分野が1つも選ばれていません。分野を1つ以上選ぶと、開始できます。"
              : ready
                ? `この範囲の問題 ${counts.total}問（まだ解いていない ${counts.unanswered}問・前に間違えた ${counts.wrong}問）`
                : "この端末の記録を読んでいます…"}
          </p>

          {/* 開始ボタンは大きく（size="lg"）。スマホでは親指で押しやすいよう幅いっぱいにする（max-sm:w-full） */}
          <Button type="submit" size="lg" className="max-sm:w-full" disabled={!ready || fields.length === 0}>
            開始する
          </Button>
          <p className="text-sm text-sub">登録なしで解けます。解いた記録は、この端末（ブラウザ）の中にだけ残り、サーバーには送られません。</p>
        </form>
      </Card>
    );
  }

  /* ---------------- 3. 結果（summary） ---------------- */
  if (phase === "summary") {
    const sum = summarizeSession(log);
    return (
      // data-focus-screen ＝ 結果の画面の印（暗い表示と下のタブバーを使わない。packages/ui/src/mobile.css）
      // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
      <div className="space-y-4" data-testid="single-summary" data-focus-screen data-dark-ok>
        <Card as="section" aria-labelledby="single-summary-title">
          <h2 id="single-summary-title" className="section-title mb-1">
            この回の結果
          </h2>
          <p className="mb-4 text-sm text-sub">
            出題範囲：{scopeLabel(fields)}／出し方：{orderLabel(order, shuffle)}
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
            <LinkButton variant="secondary" href="/history">
              記録を見る
            </LinkButton>
          </div>
        </Card>

        {log.length > 0 && (
          <Card as="section" aria-labelledby="single-log-title">
            <h2 id="single-log-title" className="mb-3 font-bold text-navy">
              解いた問題
            </h2>
            {/* 表にすると 375px の画面で列がはみ出すので、1問を1行のグリッドにする（テーマの列だけが、残りの幅で折り返す） */}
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
                    <span className="text-sub">分野{item.field}</span> {item.title}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    {item.earned} / {item.max}点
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
  const keys = q ? keysOf(q) : [];
  const unanswered = keys.filter((k) => answers[k] === undefined).length;
  // 解答番号は、この1問の中で 1 から数える（回の中の通し番号と同じ数え方。packages/bio-core/src/sets.ts の markNumbers）
  const numbers = q ? markNumbers([q]) : {};

  /**
   * マークを選んだ・取り消したとき。
   *
   * @param key 解答番号の鍵
   * @param v 選んだ選択肢の番号（取り消しは undefined）
   */
  function pick(key: string, v: number | undefined) {
    const next = { ...answers };
    if (v === undefined) delete next[key];
    else next[key] = v;
    setAnswers(next);
  }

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
      setLog((prev) => [...prev, { id: q.id, title: q.topic, field: q.field, correct: r.correct, earned: r.graded.earned, max: r.graded.max }]);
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
    // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
    <div className="space-y-4" data-testid="single" data-focus-screen data-dark-ok>
      {/* 上の帯：今の条件と、この回の数。「終了する」はいつでも押せる（採点の途中だけ、記録の取りこぼしを防ぐため待つ） */}
      <div className="rounded-lg border border-line bg-paper p-3 sm:p-4" data-testid="single-bar">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 text-sm">
            <p className="break-words">
              <span className="text-sub">出題範囲：</span>
              {scopeLabel(fields)}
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
        <Card data-testid="single-empty">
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
        // max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12）
        <Card as="section" aria-labelledby="single-q" className="max-sm:p-3" data-testid="question" data-qid={q.id}>
          <h2 id="single-q" className="section-title mb-1">
            {q.topic}
          </h2>
          <p className="mb-3 text-xs text-sub">
            {groupLabel(q.field)}
            {q.fictional ? "　※ 実験の設定や数値には，架空のものを含みます。" : ""}
          </p>

          {!graded ? (
            <>
              <div className="space-y-4">
                {q.lead && <BlockView blocks={q.lead} />}
                {q.parts.map((p) => (
                  <PartView key={p.no} q={q} part={p} numbers={numbers} answers={answers} onPick={pick} />
                ))}
              </div>
              {/* スマホでは、親指で押しやすいよう幅いっぱいにする（max-sm:w-full） */}
              <Button className="mt-4 max-sm:w-full" onClick={() => void answer()} disabled={busy !== null || unanswered > 0}>
                {busy === "submit" ? "採点しています…" : "解答する"}
              </Button>
              {unanswered > 0 && <p className="mt-2 text-sm text-sub">すべての解答番号を選ぶと、解答できます（あと {unanswered}）。</p>}
            </>
          ) : (
            <div className="space-y-4 text-sm" data-testid="single-explanation">
              <div className="rounded-md border-2 border-line bg-white p-3" data-testid="single-result">
                <p className="text-base font-bold">
                  {/* 色だけでなく、記号と文字でも正誤を示す */}
                  <span className={graded.correct ? "text-ok" : "text-ng"}>{graded.correct ? "◯ 正解" : "× 不正解"}</span>
                  <span className="ml-3 tabular-nums">
                    {graded.result.earned} / {graded.result.max}点
                  </span>
                </p>
                {!graded.correct && q.parts.length > 1 && <p className="mt-1 text-sm text-sub">すべての小問が満点のとき「正解」として記録します。</p>}
                {!graded.saved && <p className="mt-1 text-sm text-sub">このブラウザでは記録を保存できませんでした（プライベートブラウズなど）。</p>}
                <Button className="mt-3 max-sm:w-full" onClick={next}>
                  次の問題へ
                </Button>
              </div>
              {/* 採点のあとは「分類」→（リード文）→ 小問ごとの「正解」「解説」の順に、見出しで区切って出す（ResultView.tsx の説明） */}
              <QuestionClassify q={q} />
              {q.lead && <BlockView blocks={q.lead} />}
              {q.parts.map((p) => {
                const g = graded.result.parts.find((x) => x.no === p.no);
                return g ? <PartResult key={p.no} part={p} graded={g} numbers={numbers} questionId={q.id} /> : null;
              })}
              {/* 動画解説（ある問題だけ。小問ごとではなく、問題〈中問〉全体で1本） */}
              <LessonMovie movie={graded.result.movie} headingLevel={3} />
              {/* 関係する用語へのリンク（回の結果の画面と同じ。問題のレクチャーの用語の一覧へ） */}
              {LECTURES[q.lec] && (
                <p className="rounded-md bg-bg p-3">
                  <Link href={`/words/chapter/${q.field}#lec-${q.lec}`} className="text-navy underline underline-offset-4 hover:no-underline">
                    レクチャー {q.lec}「{LECTURES[q.lec]}」の用語を見る
                  </Link>
                </p>
              )}
              <Button className="max-sm:w-full" onClick={next}>
                次の問題へ
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
