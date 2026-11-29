"use client";
/*
  ================================================================
  ResultView：結果画面（正答率・分野別の正答率・問題ごとの正誤と解説）
  ================================================================
  基本情報のアプリの結果画面の形にならい、得点のすぐ下に「次にやること」、その下に解説を並べます。
  解説は1問ずつ開け閉めでき、最初は不正解の問題だけを開いておきます（長くなりすぎないように）。

  ここに届く正解・解説は、提出のあとにサーバー（ゲストは submitGuestExam、ログイン中は Lambda submitAifAttempt）が返したものです。
  ログイン中は結果が記録に残ったことを、ゲストにはログインすると記録が残ることを、「次にやること」の中で知らせます。
  "use client" にしているのは、解説の開け閉め（状態）を持つためです。
*/

import { useState } from "react";

import { domainName } from "@study-shiken/aif-core/domains";
import type { GradedSet } from "@study-shiken/aif-core/grading";
import { LABELS, type PublicQuestion } from "@study-shiken/aif-core/types";

import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ExplanationView } from "@/components/ExplanationView";

/**
 * 結果画面。
 *
 * @param props.result 採点の結果
 * @param props.questions 出題した問題（問題文と選択肢を表示するため）
 * @param props.onRestart 「もう一度解く」を押したとき（解いた直後の結果画面）
 * @param props.restartHref 「もう一度解く」のリンク先（過去の受験の見直し /result/[attemptId] では、その回の開始画面へ）
 * @param props.saved 記録に残ったか（ログイン中に提出した）。ゲストなら false
 * @param props.late 締め切りを過ぎて届き、途中保存の解答で採点したか
 * @param props.loginHref ゲストに出す「ログイン」のリンク先（ログインのあと、この回に戻る）
 */
export function ResultView({
  result,
  questions,
  onRestart,
  restartHref,
  saved,
  late = false,
  loginHref,
}: {
  result: GradedSet;
  questions: PublicQuestion[];
  onRestart?: () => void;
  restartHref?: string;
  saved: boolean;
  late?: boolean;
  loginHref: string;
}) {
  // 最初に開いておく解説：不正解の問題
  const [open, setOpen] = useState<Set<string>>(() => new Set(result.items.filter((i) => !i.correct).map((i) => i.id)));
  const byId = new Map(questions.map((q) => [q.id, q]));
  const wrong = result.items.filter((i) => !i.correct).length;

  /** 1問の解説を開く・閉じる */
  function toggle(id: string) {
    const next = new Set(open);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOpen(next);
  }

  return (
    <div className="space-y-6" data-testid="result">
      <Card as="section" aria-labelledby="score-title">
        <h2 id="score-title" className="text-lg font-bold text-navy">
          結果
        </h2>
        <p className="mt-2">
          <span className="text-4xl font-bold tabular-nums text-navy" data-testid="score-rate">
            {result.rate}%
          </span>
          <span className="ml-3 text-sub">
            {result.correct} / {result.total} 問 正解
          </span>
        </p>
        <p className="mt-2 text-sm text-sub">
          本番の合格の目安は 1,000 点中 700 点です。スコアの計算方法は公開されていないので、ここでは正答率で示しています。
        </p>
      </Card>

      <Card as="section" aria-labelledby="next-title">
        <h2 id="next-title" className="mb-3 text-lg font-bold text-navy">
          次にやること
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {wrong > 0 && (
            <Button onClick={() => document.getElementById("expl-title")?.scrollIntoView({ behavior: "smooth" })}>
              間違えた{wrong}問の解説を見る
            </Button>
          )}
          {onRestart ? (
            <Button variant="secondary" onClick={onRestart}>
              もう一度解く
            </Button>
          ) : (
            restartHref && (
              <LinkButton href={restartHref} variant="secondary">
                もう一度解く
              </LinkButton>
            )
          )}
          {saved ? (
            <LinkButton href="/mypage" variant="secondary">
              マイページで成績を見る
            </LinkButton>
          ) : (
            <LinkButton href={loginHref} variant="secondary">
              ログインして記録を残す
            </LinkButton>
          )}
        </div>
        <p className="mt-3 text-sm text-sub" data-testid="save-note">
          {saved
            ? "この結果は記録に残りました。マイページで、分野別の正答率や受験の履歴を見られます。"
            : "ログインしないで解いたので、この結果は記録に残りません（登録は無料です）。"}
        </p>
        {late && (
          <p className="mt-2 text-sm font-bold text-ng">
            時間を過ぎてから届いたので、時間内に保存されていた解答で採点しました。
          </p>
        )}
      </Card>

      <Card as="section" aria-labelledby="domain-title">
        <h2 id="domain-title" className="mb-3 text-lg font-bold text-navy">
          分野別の正答率
        </h2>
        <ul className="space-y-3">
          {result.byDomain.map((d) => (
            <li key={d.domain} className="text-sm">
              {/* スマホでは「分野名（左）｜正答率（右）」を折り返さずに並べる（正答率だけが次の行に落ちないように） */}
              <div className="mb-1 flex flex-wrap justify-between gap-x-3 max-sm:flex-nowrap">
                <span className="jp-phrase min-w-0">
                  分野{d.domain}：{domainName(d.domain)}
                </span>
                <span className="tabular-nums max-sm:shrink-0 max-sm:text-right">
                  <span className="font-bold">{d.rate}%</span>
                  {/* スマホでは、問題数を正答率の下の行に出す（右の列が広くなりすぎないように） */}
                  <span className="max-sm:block max-sm:text-xs max-sm:text-sub">（{d.correct}/{d.total}問）</span>
                </span>
              </div>
              {/* 正答率のバー（数字は上の文字で読み上げられるので、バーは読み上げない） */}
              <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
                <div className="h-full rounded-full bg-navy" style={{ width: `${d.rate}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <section aria-labelledby="expl-title">
        <h2 id="expl-title" className="mb-3 text-lg font-bold text-navy">
          解説
        </h2>
        <ol className="space-y-3">
          {result.items.map((item, n) => {
            const q = byId.get(item.id);
            if (!q) return null;
            const isOpen = open.has(item.id);
            return (
              <li key={item.id}>
                <Card>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* 正誤は色だけでなく「◯」「×」と文字でも示す */}
                    <p className="font-bold">
                      問{n + 1}{" "}
                      <span className={item.correct ? "text-ok" : "text-ng"}>{item.correct ? "◯ 正解" : "× 不正解"}</span>
                    </p>
                    <Button variant="secondary" onClick={() => toggle(item.id)} aria-expanded={isOpen} aria-controls={`expl-${item.id}`}>
                      {isOpen ? "解説を閉じる" : "解説を見る"}
                    </Button>
                  </div>
                  <div id={`expl-${item.id}`} hidden={!isOpen} className="mt-3 space-y-3 text-sm">
                    <p className="whitespace-pre-wrap">{q.question}</p>
                    <ul className="space-y-1">
                      {q.choices.map((c, i) => {
                        const label = LABELS[i];
                        const isAns = item.answer.includes(label);
                        const picked = item.selected.includes(label);
                        return (
                          <li key={label} className={isAns ? "font-bold text-ok" : ""}>
                            {label}. {c}
                            {isAns && "（正解）"}
                            {picked && "（あなたの解答）"}
                          </li>
                        );
                      })}
                    </ul>
                    <p>
                      <span className="font-bold">正解：</span>
                      {item.answer.join("・")}
                      <span className="ml-3 font-bold">あなたの解答：</span>
                      {item.selected.length ? item.selected.join("・") : "未解答"}
                    </p>
                    <ExplanationView expl={item.expl} />
                    {item.choiceNotes.length > 0 && (
                      <ul className="list-disc space-y-1 pl-5">
                        {item.choiceNotes.map(([label, note]) => (
                          <li key={label}>
                            {label}：{note}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
