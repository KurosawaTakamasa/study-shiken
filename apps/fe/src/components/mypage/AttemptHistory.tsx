"use client";
/*
  ================================================================
  AttemptHistory：受験の履歴の一覧（マイページ）
  ================================================================
  docs/spec/03-features.md 4-2 の「受験履歴の一覧（日付、モード、セット、得点、時間）」です。
  1回の受験を1枚のカードにして、縦に並べます。
  カードを押すと、その受験の見直し画面（/result/<受験ID>）へ移動します。

  表（<table>）ではなくカードの縦並びにしているのは、スマホ（幅 375px）では
  5つの列が横に収まらず、表だと横にスクロールさせることになって読みにくいためです。

  ■ 最初は新しい5回だけ（2026-11-27 の使いやすさの改善 C）
    以前は全部の回を並べていたので、何回も解いた人のマイページは、この欄だけでとても長くなり
    （15回でスマホの画面およそ5つ分）、下にある正答率や間違えた問題までたどり着きにくくなっていました。
    そこで最初は新しい5回だけを出し、「すべて表示」ボタンで残りを出します。
    "use client" を付けたのは、「今、全部を表示しているか」という状態（useState）を持つためです
    （間違えた問題の一覧 WrongList と同じしくみ）。

  ここでは、見直しを見てよいかどうか（無料会員は直近1回だけ等）は判定しません。
  その判定は、見直しのデータを返す API の操作（getReview）が行います。
  画面でリンクを隠すだけでは、URL を直接入力されると見えてしまうためです。
*/

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/Button";

import { formatDuration } from "../../../shared/exam-session";
import type { AttemptRow } from "../../../shared/types/mypage";

/** 最初に表示する回数（新しいほうから） */
const INITIAL_COUNT = 5;

/**
 * 日時を「2026/11/09 14:05」の形にする。
 *
 * timeZone を Asia/Tokyo に固定しているのは、サーバー（UTC で動く）で表示を作っても、
 * 利用者のブラウザ（日本時間）で作っても、同じ日時になるようにするためです。
 * ずれると、日付の境目の時間帯（日本時間の 0〜9時）に受けた回の日付が、前の日になってしまいます。
 *
 * @param iso ISO 形式の日時
 * @returns 日本の日付と時刻の文字列
 */
function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/**
 * 得点の表示を作る（マイページの概要「最新の結果」でも使うので export している）。
 *   模擬試験 … 「720点（14/20問）」（1000点換算の得点と、正解数）
 *   練習     … 「3/5問 正解」（練習は点数を付けないため、正解数だけ）
 *
 * @param a 受験1回分の記録
 * @returns 得点の文字列
 */
export function formatScore(a: AttemptRow): string {
  if (a.mode === "mock" && a.score !== null) {
    return `${a.score}点（${a.correctCount}/${a.total}問）`;
  }
  return `${a.correctCount}/${a.total}問 正解`;
}

/**
 * 受験の履歴を、カードの縦並びで表示する。
 *
 * @param props.attempts 受験の記録（新しい順）
 * @returns 履歴の一覧（0件のときは、模擬試験・練習への案内）
 */
export function AttemptHistory({ attempts }: { attempts: AttemptRow[] }) {
  // useState … 部品が覚えておく値（状態）。ここでは「すべて表示」を押したか
  const [showAll, setShowAll] = useState(false);

  if (attempts.length === 0) {
    return (
      <div className="text-sm text-sub">
        <p>まだ受験の記録がありません。</p>
        <p className="mt-2">
          <Link href="/mock" className="text-navy underline">
            模擬試験
          </Link>
          か
          <Link href="/practice" className="text-navy underline">
            練習
          </Link>
          で、問題を解いてみよう。
        </p>
      </div>
    );
  }

  const shown = showAll ? attempts : attempts.slice(0, INITIAL_COUNT);

  return (
    <>
      <ul className="space-y-2" data-testid="attempt-history">
        {shown.map((a) => {
          const isMock = a.mode === "mock";
          return (
            <li key={a.attemptId}>
              {/*
              カード全体を1つのリンクにして、どこを押しても見直しへ移動できるようにします。
              next/link の Link は、ページ全体を読み直さずに画面を切り替える（速い）リンクです。
            */}
              <Link
                href={`/result/${a.attemptId}`}
                // フォーカスの枠は、ボタン（buttonClass）と同じ sel の色にそろえる（docs/design/guidelines.md）
                className="block min-h-11 rounded-md border border-line bg-paper p-3 transition-colors hover:border-navy hover:bg-bg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sub">
                  {/*
                  モードは、色に加えて「模擬試験」「練習」という文字で示します（色だけで意味を伝えないため）。
                */}
                  <span
                    className={
                      "rounded border px-1.5 py-0.5 font-bold " +
                      (isMock ? "border-navy text-navy" : "border-sub text-sub")
                    }
                  >
                    {isMock ? "模擬試験" : "練習"}
                  </span>
                  <time dateTime={a.submittedAt}>
                    {formatDateTime(a.submittedAt)}
                  </time>
                </div>

                {/* セット名。長くても折り返して、横にはみ出さないようにする（break-words） */}
                <p className="mt-1 font-bold break-words text-ink">{a.title}</p>

                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                  <span
                    className={
                      isMock
                        ? "text-lg font-bold text-navy"
                        : "font-bold text-ink"
                    }
                  >
                    {formatScore(a)}
                  </span>
                  <span className="text-sub">
                    かかった時間：{formatDuration(a.durationSec)}
                  </span>
                </div>
                {/* 「押すと見直せる」ことを文字でも示す（カード全体がリンクだと気づきにくいため）。矢印は読み上げない */}
                <p className="mt-1 text-right text-xs font-bold text-navy">
                  結果を見直す<span aria-hidden="true"> ›</span>
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
      {!showAll && attempts.length > INITIAL_COUNT && (
        <Button
          variant="secondary"
          onClick={() => setShowAll(true)}
          className="mt-3"
        >
          すべて表示（あと{attempts.length - INITIAL_COUNT}回）
        </Button>
      )}
    </>
  );
}
