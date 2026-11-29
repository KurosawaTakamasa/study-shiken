"use client";
/*
  ================================================================
  SingleView：1問ずつのモードの中身（2026-11-29）
  ================================================================
  "use client" にしているのは、ログイン状態・選んだ答え・今の問題など、操作のたびに変わる値（状態）を持つためです。

  ■ 流れ
    1. 分野（すべての分野／分野1〜5）と出し方（おすすめ順・ランダム・未解答だけ・間違えた問題だけ。2026-11-29）を選ぶ
       → サーバー（getAifSingle）から最大10問の問題文を受け取る
    2. 選択肢を選んで「解答する」→ サーバー（submitAifSingle）が採点して記録を残し、正解と解説を返す
    3. 「次の問題へ」。10問を解き終えたら、サーバーからもう一度受け取る（解いた結果で、出す順番が変わる）

  ■ 正解は解答のあとにだけ届く
    受け取る問題には、正解・解説が入っていません（CLAUDE.md のルール1）。
*/

import { DOMAINS, domainName } from "@study-shiken/aif-core/domains";
import { SINGLE_ORDERS, type SingleOrder } from "@study-shiken/aif-core/single";
import type { GradedItem } from "@study-shiken/aif-core/grading";
import { LABELS, type Label } from "@study-shiken/aif-core/types";
import { useEffect, useState } from "react";

import { Button, LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { fetchSingle, submitSingle, type SingleBatch } from "@/lib/aif-backend";
import { useAuthStatus } from "@/lib/use-auth-status";
import { ExplanationView } from "@/components/ExplanationView";

/** 1問ずつのモードの中身 */
export function SingleView() {
  const status = useAuthStatus();
  const [domain, setDomain] = useState<number | null>(null); // 絞り込む分野（null ならすべて）
  const [order, setOrder] = useState<SingleOrder>("recommended"); // 出し方
  const [batch, setBatch] = useState<SingleBatch | null>(null);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Label[]>([]);
  const [graded, setGraded] = useState<GradedItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [solvedCount, setSolvedCount] = useState(0); // この画面で解いた数

  /** 受け取った問題のまとまりを、画面に出す（最初の問題から） */
  function applyBatch(b: SingleBatch) {
    setBatch(b);
    setIndex(0);
    setSelected([]);
    setGraded(null);
  }

  /** サーバーから、次の問題のまとまりを受け取る（分野を変えたとき・まとまりを解き終えたとき） */
  async function load(d: number | null, o: SingleOrder) {
    setBusy(true);
    setError("");
    try {
      applyBatch(await fetchSingle(d, o));
    } catch (e) {
      setError(e instanceof Error ? e.message : "問題を読み込めませんでした。");
    } finally {
      setBusy(false);
    }
  }

  /*
    ログイン中と分かったら、すべての分野の問題を受け取る。
    状態の書き換えは、受け取ったあと（then の中）にだけ行う（効果の中ですぐに書き換えると、描き直しが重なるため）。
    読み終わる前に画面を離れたら、結果を使わない（cancelled）
  */
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetchSingle(null)
      .then((b) => !cancelled && applyBatch(b))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "問題を読み込めませんでした。"));
    return () => {
      cancelled = true;
    };
  }, [status]);

  if (status === "configuring") return <p className="text-sub">読み込んでいます…</p>;
  if (status === "unauthenticated") {
    return (
      <Notice kind="info" title="1問ずつのモードは、ログインすると使えます" data-testid="single-login">
        <p className="mb-3">解いた記録をもとに、まだ解いていない問題や、前に間違えた問題から出します。登録は無料です。</p>
        <LinkButton href="/login?next=%2Fsingle">ログイン・新規登録</LinkButton>
      </Notice>
    );
  }

  const q = batch?.questions[index];

  /** 選択肢を押したとき：単一選択は入れ替え、複数選択は付け外し（決められた数まで） */
  function toggle(label: Label) {
    if (!q || graded) return;
    if (q.answerCount === 1) setSelected([label]);
    else if (selected.includes(label)) setSelected(selected.filter((l) => l !== label));
    else if (selected.length < q.answerCount) setSelected([...selected, label]);
  }

  /** 解答する：サーバーで採点して、正解・解説を受け取る */
  async function answer() {
    if (!q) return;
    setBusy(true);
    setError("");
    try {
      setGraded(await submitSingle(q.id, selected));
      setSolvedCount((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "採点できませんでした。");
    } finally {
      setBusy(false);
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
      void load(domain, order);
    }
  }

  return (
    <div className="space-y-4" data-testid="single">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="single-domain" className="text-sm font-bold">
          分野
        </label>
        {/* min-h-11 ＝ 指で押しやすい高さ（44px）にする */}
        <select
          id="single-domain"
          className="min-h-11 max-w-full rounded-md border border-line bg-white px-3"
          value={domain ?? ""}
          disabled={busy}
          onChange={(e) => {
            const d = e.target.value === "" ? null : Number(e.target.value);
            setDomain(d);
            void load(d, order);
          }}
        >
          <option value="">すべての分野</option>
          {DOMAINS.map((d) => (
            <option key={d.id} value={d.id}>
              分野{d.id}：{d.name}
            </option>
          ))}
        </select>
        <label htmlFor="single-order" className="text-sm font-bold">
          出し方
        </label>
        <select
          id="single-order"
          className="min-h-11 max-w-full rounded-md border border-line bg-white px-3"
          value={order}
          disabled={busy}
          onChange={(e) => {
            // 選択肢は SINGLE_ORDERS から作っているので、ここに届くのは決まった値だけ（サーバーでも確かめる）
            const o = e.target.value as SingleOrder;
            setOrder(o);
            void load(domain, o);
          }}
        >
          {SINGLE_ORDERS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {batch && (
        <p className="text-sm text-sub" data-testid="single-counts">
          この範囲の問題 {batch.counts.total}問（まだ解いていない {batch.counts.unanswered}問・前に間違えた {batch.counts.wrong}問）
          ・この画面で解いた数 {solvedCount}問
        </p>
      )}
      {error && (
        <Notice kind="error">
          <p>{error}</p>
        </Notice>
      )}
      {!batch && !error && <p className="text-sub">問題を読み込んでいます…</p>}
      {batch && !q && (
        <p className="text-sub" data-testid="single-empty">
          {/* 未解答だけ・間違えた問題だけでは、当てはまる問題がなくなることがあるので、そのときの案内を分ける */}
          {order === "unanswered"
            ? "この範囲の問題は、すべて解きました。出し方を変えると、もう一度解けます。"
            : order === "wrong"
              ? "この範囲に、前に間違えた問題はありません。"
              : "この分野の問題はまだありません。"}
        </p>
      )}

      {q && (
        <Card as="section" aria-labelledby="single-q" data-testid="question">
          <p className="mb-1 text-xs text-sub">
            分野{q.domain}：{domainName(q.domain)}（{q.topic}）
          </p>
          <h2 id="single-q" className="sr-only">
            問題
          </h2>
          <p className="mb-4 whitespace-pre-wrap">{q.question}</p>
          {q.answerCount > 1 && (
            <p className="mb-3 text-sm font-bold text-navy" data-testid="multi-note">
              （{q.answerCount}つ選択）
            </p>
          )}
          <ul className="space-y-2">
            {q.choices.map((c, i) => {
              const label = LABELS[i];
              const on = selected.includes(label);
              const isAns = graded?.answer.includes(label) ?? false;
              return (
                <li key={label}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={!!graded}
                    onClick={() => toggle(label)}
                    className={`flex min-h-11 w-full items-start gap-3 rounded-md border-2 px-3 py-2 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                      graded && isAns ? "border-ok bg-green-50" : on ? "border-sel bg-blue-50" : "border-line bg-white hover:border-navy"
                    }`}
                  >
                    <span className="font-bold">
                      {on ? "✓" : ""}
                      {label}
                    </span>
                    <span className="min-w-0 break-words">
                      {c}
                      {/* 正解は色だけでなく文字でも示す */}
                      {graded && isAns && <span className="ml-1 font-bold text-ok">（正解）</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {!graded ? (
            <Button className="mt-4" onClick={() => void answer()} disabled={busy || selected.length !== q.answerCount}>
              {busy ? "採点しています…" : "解答する"}
            </Button>
          ) : (
            <div className="mt-4 space-y-3 text-sm" data-testid="single-result">
              <p className="text-base font-bold">
                <span className={graded.correct ? "text-ok" : "text-ng"}>{graded.correct ? "◯ 正解" : "× 不正解"}</span>
                <span className="ml-3">正解：{graded.answer.join("・")}</span>
              </p>
              <ExplanationView expl={graded.expl} />
              {graded.choiceNotes.length > 0 && (
                <ul className="list-disc space-y-1 pl-5">
                  {graded.choiceNotes.map(([label, note]) => (
                    <li key={label}>
                      {label}：{note}
                    </li>
                  ))}
                </ul>
              )}
              <Button onClick={next} disabled={busy}>
                次の問題へ
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
