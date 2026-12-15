"use client";
/*
  ================================================================
  SingleView：1問ずつのモードの中身（AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI の部品（apps/aif/src/components/single/SingleView.tsx。2026-11-29）の写しです（AWS-8）。
  違いは、試験の ID（exam）を受け取って API に渡すこと、分野を試験の設定から出すこと、問題文の下にコードのかたまりを出すことです。
  "use client" にしているのは、ログイン状態・選んだ答え・今の問題など、操作のたびに変わる値（状態）を持つためです。

  ■ 流れ（3つの段階。状態 phase で切り替える）
    1. はじめ（setup）
         出題範囲（分野1〜4。チェックの枠でいくつでも選べる。2026-12-01）と、出し方（おすすめ順・ランダム・未解答だけ・
         間違えた問題だけ）を選び、「開始する」を押す。問題を読み込むのは「開始する」を押してから。
         ただし、各分野の問題数をチェックの枠の横に出すため、ログインしていれば、開いたときに一度だけ数を受け取る
         （getCertSingle が返す domainCounts。分野ごとの数だけで、正解・解説は含まない）。
         どの分野も選んでいないときは開始できない（理由を文で出す）。
         URL のクエリ ?order=wrong・?order=unanswered などで、最初に選んでおく出し方を指定できる（2026-11-30。
         マイページの「1問ずつの記録」のボタンから来たとき。../../lib/single-ui.ts の parseOrderQuery）。
         出し方が「おすすめ順」か「未解答だけ」のときは、そのすぐ下で「未解答の問題の順番」（順番どおり／ランダム）も選べる
         （2026-12-06。?shuffle=1 でランダムを選んでおける。packages/ui の UnansweredOrderChoice）。
         ランダムにしても、並べかえるのは未解答の問題の中だけ。10問ずつ受け取るので、受け取るたびに残りの未解答から選び直す。
    2. 解いている（solving）
         サーバー（getCertSingle）から最大10問の問題文を受け取り、1問ずつ解く。
         「解答する」→ サーバー（submitCertSingle）が採点して記録を残し、正解と解説を返す → 「次の問題へ」。
         10問を解き終えたら、サーバーからもう一度受け取る（解いた結果で、出す順番が変わる）。
         上の「終了する」は、いつでも押せる。
    3. 終了（summary）
         この回（開始してから終了するまで）に解いた数・正解数・正答率と、解いた問題の一覧を出す。

  ■ この回の記録は、画面の状態（state）にだけ持つ
    解いた記録は、1問ごとにサーバー（submitCertSingle）が DB に残しています。
    そのため「終了する」で何かを保存する必要はなく、結果の画面に出すための記録（log）を state に持つだけです。
    （ページを離れると log は消えますが、マイページなどの記録は消えません。）

  ■ 正解は解答のあとにだけ届く
    受け取る問題には、正解・解説が入っていません（CLAUDE.md のルール1）。
    結果の一覧に出す「正解の記号」も、解答したあとにサーバーから届いたものです。
*/

import { domainName, getExamSpec, type DomainId, type ExamId, type ExamSpec } from "@study-shiken/cert-core/exam-spec";
import type { GradedItem } from "@study-shiken/cert-core/grading";
import { canShuffleUnanswered, SINGLE_ORDERS, summarizeSingle, type SingleOrder } from "@study-shiken/cert-core/single";
import type { Label } from "@study-shiken/cert-core/types";
import { CheckTiles } from "@study-shiken/ui/CheckTiles";
import { useLeaveGuard } from "@study-shiken/ui/leave-guard";
import { UnansweredOrderChoice } from "@study-shiken/ui/UnansweredOrderChoice";
import { useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";

import { fetchSingle, submitSingle, type SingleBatch } from "../../lib/backend";
import { parseAppliedQuery, parseOrderQuery, parseShuffleQuery, type SingleLogItem } from "../../lib/single-ui";
import { useAuthStatus } from "../../lib/use-auth-status";
import { ChoiceText } from "../ChoiceText";
import { CodeBlockView } from "../CodeBlockView";
import { PastSourceNote, QuestionBlocksView } from "../ExplanationView";
import { AnswerSections } from "../ExplanationView";
import { useGlossaryLinks } from "../GlossaryLinks";
import { Button, LinkButton } from "../ui/Button";
import { Card, Notice } from "../ui/Card";

/** 画面の段階（はじめ・解いている・終了） */
type Phase = "setup" | "solving" | "summary";

/** 出し方ごとの、ラジオボタンの下に出す説明（選びやすいように） */
const ORDER_NOTES: Record<SingleOrder, string> = {
  recommended: "まだ解いていない問題、前に間違えた問題、前に正解した問題の順に出ます。",
  random: "解いたかどうかに関係なく、範囲の問題からでたらめな順に出ます。",
  unanswered: "まだ1回も解いていない問題だけを出します。",
  wrong: "最後に解いたときに間違えた問題だけを出します。復習に向いています。",
};

/**
 * 出題範囲を、画面に出す文字にする。
 *
 * @param spec 試験の設定
 * @param domains 選んだ分野の番号の一覧
 * @returns 全部なら「すべての分野」、1つなら「分野2：セキュリティとコンプライアンス」、いくつかなら「分野1・分野3」
 */
function scopeText(spec: ExamSpec, domains: readonly DomainId[]): string {
  if (domains.length === spec.domains.length) return "すべての分野";
  if (domains.length === 1) return `分野${domains[0]}：${domainName(spec, domains[0])}`;
  return domains.map((d) => `分野${d}`).join("・");
}

/**
 * 出し方を、画面に出す文字にする。
 *
 * @param order 出し方
 * @param shuffle 未解答の問題をランダムにしたか（2026-12-06。選べる出し方でランダムなら「・未解答の問題はランダム」を足す）
 * @returns 出し方の名前（SINGLE_ORDERS の label）
 */
function orderText(order: SingleOrder, shuffle: boolean): string {
  const label = SINGLE_ORDERS.find((o) => o.id === order)?.label ?? order;
  return shuffle && canShuffleUnanswered(order) ? `${label}・未解答の問題はランダム` : label;
}

/**
 * 1問ずつのモードの中身。
 *
 * @param props.exam 試験の ID（API に渡す。分野の一覧は試験の設定から出す）
 */
export function SingleView({ exam }: { exam: ExamId }) {
  const status = useAuthStatus();
  // 解説の中の用語を用語集へのリンクにする設定（SC の /single だけが GlossaryLinksProvider で囲む。ほかの試験では null でリンクなし）
  const glossary = useGlossaryLinks();
  const spec = getExamSpec(exam);
  const [phase, setPhase] = useState<Phase>("setup");
  // 絞り込む分野の一覧（2026-12-01。チェックの枠でいくつでも選べる。はじめは全部）
  const [domains, setDomains] = useState<DomainId[]>(() => spec.domains.map((d) => d.id));
  // 分野ごとの問題の数（チェックの枠の横に出す。読めるまでは null で、数を出さない）
  const [domainCounts, setDomainCounts] = useState<Record<DomainId, number> | null>(null);
  /*
    出し方の最初の値は、URL のクエリ（?order=wrong など）から決める（2026-11-30）。
    useSearchParams ＝ 今の URL のクエリを読む Next.js のフック。ビルドで HTML を作るときはクエリが分からないので、
    ページ（src/app/single/page.tsx）でこの部品を <Suspense> で囲んでいる。
    useState(() => …) と関数を渡すと、最初の1回だけ読む（あとで選び直した値を、クエリで上書きしない）
  */
  const searchParams = useSearchParams();
  const [order, setOrder] = useState<SingleOrder>(() => parseOrderQuery(searchParams.toString())); // 出し方
  // 未解答の問題の順番（2026-12-06。false ＝ 順番どおり〈既定〉、true ＝ ランダム）。URL の ?shuffle=1 でランダムを選んでおける
  const [shuffle, setShuffle] = useState(() => parseShuffleQuery(searchParams.toString()));
  /*
    応用問題だけにするか（2026-12-09 開発者の依頼）。応用問題（本番レベルの長文の事例問題）のある試験（設定に applied がある。今は AIB）
    でだけ選べる。URL の ?applied=1 で、はじめから選んでおける。応用問題のない試験では、クエリがあっても false のまま
    （サーバーも、応用問題のない試験の true は断る。cert-core の parseAppliedOnly）。
  */
  const hasApplied = spec.applied !== undefined;
  const [appliedOnly, setAppliedOnly] = useState(() => hasApplied && parseAppliedQuery(searchParams.toString()));
  const [batch, setBatch] = useState<SingleBatch | null>(null); // サーバーから受け取った、今のまとまり（最大10問）
  const [index, setIndex] = useState(0); // まとまりの中の、今の問題の位置
  const [selected, setSelected] = useState<Label[]>([]);
  const [graded, setGraded] = useState<GradedItem | null>(null);
  // 今サーバーと通信している操作（読み込み中か、採点中か）。null なら何もしていない
  const [busy, setBusy] = useState<"load" | "submit" | null>(null);
  const [error, setError] = useState("");
  const [log, setLog] = useState<SingleLogItem[]>([]); // この回に解いた問題の記録（解いた順）

  /*
    解いている途中（開始してから終了するまで）は、「途中です」の印を立てる（packages/ui/src/leave-guard.ts。2026-11-30）。
    スマホで上へ引っぱって更新したときは、画面の中の確認ダイアログにこの文を出し、ブラウザの再読み込みでは確認を出します。
    解答の記録はサーバーにあるので消えませんが、この回のまとめ（画面の中だけに持つ控え）は消えるため、先に知らせます。
  */
  useLeaveGuard(phase === "solving", "解答した問題の記録は、解答するたびにサーバーに保存しています。読み込み直すと、この回のまとめ（解いた数・正答率）と、まだ解答していない今の問題で選んだ答えが消えます。");

  /*
    読み込みの「番号札」。
    useRef は、描き直しても値が残り、書き換えても描き直しが起きない入れ物です。
    読み込みの途中で「終了する」や「条件を変える」を押して、また始めたとき、前の読み込みの結果があとから届くことがあります。
    そのときに古い結果で画面を書き換えないよう、読み込むたびに番号を1つ進め、最新の番号の結果だけを使います。
  */
  const loadSeq = useRef(0);

  /*
    分野ごとの問題の数を、ログインしていれば一度だけ受け取る（2026-12-01）。
    getCertSingle を「すべての分野」で呼び、返り値のうち domainCounts（分野ごとの数）だけを使う
    （一緒に届く問題文は使わない。正解・解説はもともと入っていない）。
    数が読めなくても分野は選べるので、失敗したときは数を出さないだけにする。
    cancelled ＝ 読み込みの途中でページを離れたときに、離れたあとの画面を書き換えないための印
  */
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    // 応用問題だけを選んでいるときは、応用問題だけの数を受け取る（選び直すたびに、この処理がもう一度動く）
    fetchSingle(exam, null, "recommended", false, appliedOnly)
      .then((b) => {
        if (!cancelled && b.domainCounts) setDomainCounts(b.domainCounts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [status, exam, appliedOnly]);

  /**
   * サーバーから、問題のまとまりを受け取って画面に出す（開始したとき・まとまりを解き終えたとき）。
   *
   * @param d 分野の番号の一覧
   * @param o 出し方
   * @param sh 未解答の問題をランダムにするか（選べる出し方のときだけ API に true を送る。サーバーでも確かめる）
   * @param ap 応用問題だけにするか
   */
  async function load(d: readonly DomainId[], o: SingleOrder, sh: boolean, ap: boolean) {
    const seq = ++loadSeq.current;
    setBusy("load");
    setError("");
    try {
      const b = await fetchSingle(exam, d, o, sh && canShuffleUnanswered(o), ap);
      if (seq !== loadSeq.current) return; // 古い読み込みの結果は使わない
      setBatch(b);
      setIndex(0);
      setSelected([]);
      setGraded(null);
      window.scrollTo({ top: 0 });
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setError(e instanceof Error ? e.message : "問題を読み込めませんでした。");
    } finally {
      if (seq === loadSeq.current) setBusy(null);
    }
  }

  /**
   * この回を始める（「開始する」「同じ条件で続ける」）。回の記録 log は新しく始める。
   *
   * @param d 分野の番号の一覧
   * @param o 出し方
   * @param sh 未解答の問題をランダムにするか
   * @param ap 応用問題だけにするか
   */
  function start(d: readonly DomainId[], o: SingleOrder, sh: boolean, ap: boolean) {
    setLog([]);
    setBatch(null);
    setPhase("solving");
    void load(d, o, sh, ap);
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

  if (status === "configuring") return <p className="text-sub">読み込んでいます…</p>;
  if (status === "unauthenticated") {
    return (
      <Notice kind="info" title="1問ずつのモードは、ログインすると使えます" data-testid="single-login">
        <p className="mb-3">解いた記録をもとに、まだ解いていない問題や、前に間違えた問題から出します。登録は無料です。</p>
        <LinkButton href="/login?next=%2Fsingle">ログイン・新規登録</LinkButton>
      </Notice>
    );
  }

  /* ---------------- 1. はじめ（setup） ---------------- */
  if (phase === "setup") {
    return (
      <Card as="section" aria-labelledby="single-setup-title" data-testid="single-setup">
        <h2 id="single-setup-title" className="section-title mb-4">
          条件を選んでください
        </h2>
        {/*
          ラベルと入力欄は縦に積む（横に並べると、長い分野名の select が横いっぱいに伸びて、ほかの項目が次の行に落ちて崩れるため）。
          form にして onSubmit で始めると、Enter キーでも始められる。preventDefault ＝ ページの読み直し（フォームの送信）を止める
        */}
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (domains.length > 0) start(domains, order, shuffle, appliedOnly);
          }}
        >
          {/*
            出題範囲：分野をチェックの枠（共通の部品 CheckTiles）で、いくつでも選ぶ（2026-12-01 UI の見直し。
            参考：過去問道場の「分野を選択」）。以前は「すべて」か1つの分野を選ぶ選択欄（select）でした。
            「分野1と分野3だけ」のように、苦手な分野をまとめて練習できるようにするためです。
            選んだ一覧は、サーバー（getCertSingle）でも1つずつ確かめます（parseDomainList）。
          */}
          <CheckTiles
            name="domains"
            legend="出題範囲（分野）"
            options={spec.domains.map((d) => ({
              value: d.id,
              label: d.name,
              note: `分野${d.id}・本番の出題の割合 ${d.weight}%`,
              // 数がまだ読めていないときは出さない（0問と出すと、問題がないように見えるため）
              count: domainCounts ? domainCounts[d.id] : undefined,
            }))}
            selected={domains}
            onChange={setDomains}
          />

          {/*
            問題の種類（2026-12-09 開発者の依頼「1問ずつ解くモードで応用だけも選べるようにして」）。
            応用問題のある試験にだけ出す。選ぶと、上の分野の問題の数も、応用問題だけの数に変わる。
            選んだ値は、サーバー（getCertSingle）でも確かめる（parseAppliedOnly）。
          */}
          {hasApplied && (
            <fieldset data-testid="single-kind">
              <legend className="mb-2 font-bold">問題の種類</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { value: false, label: "すべての問題", note: "ふつうの問題と応用問題の両方から出します。" },
                  { value: true, label: "応用問題だけ", note: "本番に近い、長い文章の事例問題だけを出します。" },
                ].map((k) => (
                  <label
                    key={String(k.value)}
                    className={`flex cursor-pointer items-start gap-3 rounded-md border-2 px-3 py-2 ${
                      appliedOnly === k.value ? "border-sel bg-blue-50" : "border-line bg-white hover:border-navy"
                    }`}
                  >
                    <input
                      type="radio"
                      name="single-kind"
                      checked={appliedOnly === k.value}
                      onChange={() => setAppliedOnly(k.value)}
                      className="mt-1 size-4 shrink-0 accent-sel"
                    />
                    <span className="min-w-0">
                      <span className="block font-bold break-words">{k.label}</span>
                      <span className="block text-sm text-sub">{k.note}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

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
                    {/* 選べる値は SINGLE_ORDERS の id だけ（サーバーでも parseOrder で確かめる） */}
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

          <div>
            {/*
              開始ボタン。大きく（size="lg"）、スマホでは幅いっぱいにして押しやすくする。
              どの分野も選んでいないときは押せなくし、その理由をすぐ下に文で出す（押せない理由が分からないと困るため）。
              aria-describedby ＝ ボタンと理由の文を結びつけ、読み上げソフトがボタンを読むときに理由も読むようにする
            */}
            <Button
              type="submit"
              size="lg"
              className="w-full sm:w-auto sm:min-w-60"
              disabled={domains.length === 0}
              aria-describedby={domains.length === 0 ? "single-start-reason" : undefined}
            >
              開始する
            </Button>
            {domains.length === 0 && (
              <p id="single-start-reason" className="mt-2 text-sm font-bold text-ng" data-testid="single-start-reason">
                分野を1つ以上選ぶと開始できます。
              </p>
            )}
          </div>
        </form>
      </Card>
    );
  }

  /* ---------------- 3. 終了（summary） ---------------- */
  if (phase === "summary") {
    const sum = summarizeSingle(log);
    return (
      <div className="space-y-4" data-testid="single-summary">
        <Card as="section" aria-labelledby="single-summary-title">
          <h2 id="single-summary-title" className="section-title mb-1">
            この回の結果
          </h2>
          <p className="mb-4 text-sm text-sub">
            出題範囲：{scopeText(spec, domains)}
            {appliedOnly && "（応用問題だけ）"}／出し方：{orderText(order, shuffle)}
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
                <dt className="text-xs text-sub">正解数</dt>
                <dd className="text-2xl font-bold">{sum.correct}問</dd>
              </div>
              <div className="rounded-md bg-bg p-3">
                <dt className="text-xs text-sub">正答率</dt>
                <dd className="text-2xl font-bold text-navy">{sum.rate}%</dd>
              </div>
            </dl>
          )}
          {sum.answered > 0 && (
            <p className="mt-4 text-sm text-sub">解いた記録は、1問ごとに保存しています。マイページの記録にも入っています。</p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={() => start(domains, order, shuffle, appliedOnly)}>同じ条件で続ける</Button>
            <Button variant="secondary" onClick={backToSetup}>
              条件を変える
            </Button>
            <LinkButton variant="secondary" href="/mypage">
              マイページへ
            </LinkButton>
          </div>
        </Card>

        {log.length > 0 && (
          <Card as="section" aria-labelledby="single-log-title">
            <h2 id="single-log-title" className="mb-3 font-bold text-navy">
              解いた問題
            </h2>
            {/*
              表（table）にすると、375px の画面では列が入りきらずにはみ出すので、1問を1行のグリッドにする。
              左から「番号と◯×」「分野と内容（topic）」「正解の記号」。内容の列（1fr）だけが、残りの幅で折り返す
            */}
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
                    <span className="text-sub">分野{item.domain}</span> {item.topic}
                  </span>
                  <span className="whitespace-nowrap">正解：{item.answer.join("・")}</span>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>
    );
  }

  /* ---------------- 2. 解いている（solving） ---------------- */
  const q = batch?.questions[index];
  const sum = summarizeSingle(log);

  /** 選択肢を押したとき：単一選択は入れ替え、複数選択は付け外し（決められた数まで） */
  function toggle(label: Label) {
    if (!q || graded) return;
    if (q.answerCount === 1) setSelected([label]);
    else if (selected.includes(label)) setSelected(selected.filter((l) => l !== label));
    else if (selected.length < q.answerCount) setSelected([...selected, label]);
  }

  /** 解答する：サーバーで採点して、正解・解説を受け取り、この回の記録に足す */
  async function answer() {
    if (!q) return;
    setBusy("submit");
    setError("");
    try {
      const g = await submitSingle(exam, q.id, selected);
      setGraded(g);
      setLog((prev) => [...prev, { id: q.id, domain: q.domain, topic: q.topic, correct: g.correct, answer: g.answer }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "採点できませんでした。");
    } finally {
      setBusy(null);
    }
  }

  /** 次の問題へ。まとまりの最後なら、サーバーから次のまとまりを受け取る */
  function next() {
    if (!batch) return;
    if (index + 1 < batch.questions.length) {
      setIndex(index + 1);
      setSelected([]);
      setGraded(null);
      window.scrollTo({ top: 0 });
    } else {
      void load(domains, order, shuffle, appliedOnly);
    }
  }

  return (
    // data-focus-screen ＝ 問題を解く画面の印（暗い表示と下のタブバーを使わない。packages/ui/src/mobile.css）
    // data-dark-ok ＝ 模試ではない練習の画面なので、暗い表示は選べる印（タブバーは出さないまま。2026-12-07 開発者の依頼）
    <div className="space-y-4" data-testid="single" data-focus-screen data-dark-ok>
      {/* 上の帯：今の条件と、この回の数。「終了する」はいつでも押せる（採点の途中だけ、記録の取りこぼしを防ぐため待つ） */}
      <div className="rounded-lg border border-line bg-paper p-3 sm:p-4" data-testid="single-bar">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 text-sm">
            <p className="break-words">
              <span className="text-sub">出題範囲：</span>
              {scopeText(spec, domains)}
              {appliedOnly && "（応用問題だけ）"}
            </p>
            <p className="break-words">
              <span className="text-sub">出し方：</span>
              {orderText(order, shuffle)}
            </p>
            <p className="mt-1 font-bold" data-testid="single-counts">
              この回で解いた数 {sum.answered}問・正解 {sum.correct}問
            </p>
          </div>
          <Button variant="secondary" onClick={finish} disabled={busy === "submit"}>
            終了する
          </Button>
        </div>
        {batch && (
          <p className="mt-2 text-xs text-sub" data-testid="single-scope-counts">
            この範囲の問題 {batch.counts.total}問（まだ解いていない {batch.counts.unanswered}問・前に間違えた {batch.counts.wrong}問）
          </p>
        )}
      </div>

      {error && (
        <Notice kind="error">
          <p>{error}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {/* 読み込みに失敗したときは、もう一度読み込めるようにする */}
            {!q && (
              <Button onClick={() => void load(domains, order, shuffle, appliedOnly)} disabled={busy !== null}>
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
      {batch && !q && busy !== "load" && (
        <Card data-testid="single-empty">
          <p className="mb-4">
            {/* 未解答だけ・間違えた問題だけでは、当てはまる問題がなくなることがあるので、そのときの案内を分ける */}
            {order === "unanswered"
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

      {q && busy !== "load" && (
        // max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12）
        <Card as="section" aria-labelledby="single-q" className="max-sm:p-3" data-testid="question">
          <p className="mb-1 text-xs text-sub">
            分野{q.domain}：{domainName(spec, q.domain)}（{q.topic}）
          </p>
          <h2 id="single-q" className="sr-only">
            問題
          </h2>
          {/* 過去問の出典（SC の過去問だけ。IPA の利用条件で、問題の上に必ず出す） */}
          {q.source && <PastSourceNote source={q.source} />}
          <p className="mb-4 whitespace-pre-wrap">{q.question}</p>
          {/* コードのかたまり（SAA の JSON のポリシーなど）。ある問題だけ */}
          {q.code && <CodeBlockView code={q.code} className="mb-4" />}
          {/* 表・コード（SC の問題文の部品。2026-12-05）。ある問題だけ */}
          {q.blocks && q.blocks.length > 0 && <QuestionBlocksView blocks={q.blocks} className="mb-4" />}
          {q.answerCount > 1 && (
            <p className="mb-3 text-sm font-bold text-navy" data-testid="multi-note">
              （{q.answerCount}つ選択）
            </p>
          )}
          <ul className="space-y-2">
            {q.choices.map((c, i) => {
              // 記号は試験ごとに違う（AWS は A〜E、SC は ア〜エ。試験の設定の labels。2026-12-05）
              const label = spec.labels[i];
              const on = selected.includes(label);
              const isAns = graded?.answer.includes(label) ?? false;
              return (
                <li key={label}>
                  {/* max-sm:gap-2 max-sm:px-2.5 ＝ スマホでは、記号の後ろのすき間と左右の余白を少し詰め、選択肢の文の幅を広く取る（2026-12-12） */}
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={!!graded}
                    onClick={() => toggle(label)}
                    className={`flex min-h-11 w-full items-start gap-3 rounded-md border-2 px-3 py-2 text-left max-sm:gap-2 max-sm:px-2.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                      graded && isAns ? "border-ok bg-green-50" : on ? "border-sel bg-blue-50" : "border-line bg-white hover:border-navy"
                    }`}
                  >
                    <span className="font-bold">
                      {on ? "✓" : ""}
                      {label}
                    </span>
                    {/* 選択肢がコードの問題（Python 3 実践試験の codeChoices）は、等幅・折り返さず・横にスクロール（ChoiceText） */}
                    <ChoiceText text={c} code={q.codeChoices === true}>
                      {/* 正解は色だけでなく文字でも示す */}
                      {graded && isAns && <span className="ml-1 font-bold text-ok">（正解）</span>}
                    </ChoiceText>
                  </button>
                </li>
              );
            })}
          </ul>

          {!graded ? (
            // スマホでは、親指で押しやすいよう幅いっぱいにする（max-sm:w-full。PC は今までどおり）
            <Button className="mt-4 max-sm:w-full" onClick={() => void answer()} disabled={busy !== null || selected.length !== q.answerCount}>
              {busy === "submit" ? "採点しています…" : "解答する"}
            </Button>
          ) : (
            <div className="mt-4 space-y-4 text-sm" data-testid="single-result">
              {/* 正誤をまず大きく出す（role="status" ＝ 出たときに、読み上げソフトが読んでくれる場所） */}
              <p role="status" className="text-base font-bold">
                <span className={graded.correct ? "text-ok" : "text-ng"}>{graded.correct ? "◯ 正解" : "× 不正解"}</span>
                <span className="ml-3">正解：{graded.answer.join("・")}</span>
              </p>
              {/* 「分類」「正解」「解説」の見出しで区切って出す（2026-12-01。ExplanationView.tsx の AnswerSections） */}
              <AnswerSections
                domainLabel={`分野${q.domain}：${domainName(spec, q.domain)}`}
                topic={q.topic}
                answer={graded.answer}
                selected={graded.selected}
                correct={graded.correct}
                expl={graded.expl}
                choiceNotes={graded.choiceNotes}
                glossary={glossary}
              />
              <Button onClick={next} disabled={busy !== null} size="lg" className="max-sm:w-full">
                次の問題へ
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
