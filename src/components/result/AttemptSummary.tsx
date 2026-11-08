"use client";
/*
  ================================================================
  AttemptSummary：サーバーに保存された受験の記録（得点・正解数）を表示する
  ================================================================
  ログインユーザーの結果画面（/result/<受験ID>）を、提出したタブ以外で開いたときに使います。
  Attempt は「本人だけが読める」認可ルールなので、他人の受験IDを指定しても読めず、
  「見つかりません」と表示されます（AppSync が断る）。

  正解・解説は Attempt には入っていません。もう一度解説を見る機能（getReview）は M9 で作ります。
*/

import { generateClient } from "aws-amplify/data";
import Link from "next/link";
import { useEffect, useState } from "react";

import type { Schema } from "../../../amplify/data/resource";
import { formatDuration } from "../../../shared/exam-session";

const client = generateClient<Schema>();

/** 表示に使う項目 */
type Summary = {
  setId: string;
  correctCount: number;
  total: number;
  score: number | null;
  durationSec: number;
  submittedAt: string;
};

/**
 * 受験の記録を表示する。
 *
 * @param props.attemptId 受験ID
 */
export function AttemptSummary({ attemptId }: { attemptId: string }) {
  // undefined ＝ 読み込み中、null ＝ 見つからない
  const [summary, setSummary] = useState<Summary | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    client.models.Attempt.get({ id: attemptId }, { authMode: "userPool" })
      .then(({ data }) => {
        if (cancelled) return;
        setSummary(
          data
            ? {
                setId: data.setId,
                correctCount: data.correctCount,
                total: data.total,
                score: data.score ?? null,
                durationSec: data.durationSec,
                submittedAt: data.submittedAt,
              }
            : null,
        );
      })
      .catch(() => {
        if (!cancelled) setSummary(null); // ログインしていない場合なども、ここに来る
      });
    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  if (summary === undefined) return <p className="p-8 text-center text-sub">読み込んでいます…</p>;

  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      {summary ? (
        <>
          <h1 className="mb-4 text-2xl font-bold text-navy">受験の記録</h1>
          <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md border border-line bg-paper p-4">
            <dt className="text-sub">正解数</dt>
            <dd data-testid="summary-correct">
              {summary.correctCount} / {summary.total}問
            </dd>
            {summary.score !== null && (
              <>
                <dt className="text-sub">得点</dt>
                <dd>{summary.score} / 1000点</dd>
              </>
            )}
            <dt className="text-sub">かかった時間</dt>
            <dd>{formatDuration(summary.durationSec)}</dd>
            <dt className="text-sub">提出</dt>
            <dd>{new Date(summary.submittedAt).toLocaleString("ja-JP")}</dd>
          </dl>
          <p className="mb-6 text-sm text-sub">
            解説は、提出した画面でだけ表示できます。あとから解説を見直す機能は、マイページに追加する予定です。
          </p>
          <Link href={`/sets/${summary.setId}`} className="text-navy underline">
            もう一度解く
          </Link>
        </>
      ) : (
        <>
          <p className="mb-4">受験の記録が見つかりませんでした。ログインしているか確かめてください。</p>
          <Link href="/mock" className="text-navy underline">
            セットの一覧へ
          </Link>
        </>
      )}
    </main>
  );
}
