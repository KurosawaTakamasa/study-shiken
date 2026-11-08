/*
  ================================================================
  useLastResults：セットごとの「前回の結果」を読むフック
  ================================================================
  セット一覧（/mock・/practice）と開始画面で、「前回の得点」を表示するのに使います。

    ゲスト        … このブラウザの localStorage に残した結果（guest-storage.ts の loadLastResult）
    ログイン中    … DB に保存された受験の記録（Attempt）。別のパソコンやスマホで解いた結果も出る
                   （docs/spec/03-features.md 2-1「M3 以降はログインユーザーは DB から」）

  フック（use で始まる関数）＝ React の部品の中で呼んで、状態や「表示のあとにする処理」を使うための関数。
  ログイン状態とブラウザの保存場所を読むので、ブラウザ側の部品（"use client"）からだけ使います。
*/

import { useAuthenticator } from "@aws-amplify/ui-react";
import { useEffect, useState } from "react";

import { listMyAttempts } from "@/lib/api";
import { loadLastResult, type LastResult } from "@/lib/guest-storage";
import { useMounted } from "@/lib/use-mounted";

/** 読み込みの状態と、セットID → 前回の結果 */
export type LastResults = {
  ready: boolean; // 読み終わったか（読み込み中は「読み込んでいます」と出すため）
  bySetId: Record<string, LastResult>;
};

/**
 * セットごとの前回の結果を返す。
 *
 * @param setIds 結果がほしいセットのID（ゲストのときに localStorage から読むもの）
 * @returns 読み込みの状態と、前回の結果（ないセットは入っていない）
 */
export function useLastResults(setIds: readonly string[]): LastResults {
  const mounted = useMounted();
  const { authStatus: rawStatus } = useAuthenticator((ctx) => [ctx.authStatus]);
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";

  // ログイン中の人の DB の結果（読み終わるまでは null）
  const [fromServer, setFromServer] = useState<Record<string, LastResult> | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    /*
      cancelled ＝ 読み込みの途中で画面を離れたときに、もう表示していない部品の状態を書き換えないための印。
      useEffect が返す関数は、部品が画面から消えるとき（または次に動く前）に呼ばれます。
    */
    let cancelled = false;
    listMyAttempts()
      .then((attempts) => {
        if (cancelled) return;
        // セットごとに、いちばん新しい受験だけを残す
        const latest: Record<string, LastResult> = {};
        for (const a of attempts) {
          const prev = latest[a.setId];
          if (!prev || a.submittedAt > prev.date) {
            latest[a.setId] = { correctCount: a.correctCount, total: a.total, score: a.score, date: a.submittedAt };
          }
        }
        setFromServer(latest);
      })
      .catch(() => {
        // 読めなかったときは「前回の結果なし」として表示を続ける（演習そのものは続けられるため）
        if (!cancelled) setFromServer({});
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  if (authStatus === "configuring") return { ready: false, bySetId: {} };
  if (signedIn) return { ready: fromServer !== null, bySetId: fromServer ?? {} };

  // ゲスト：このブラウザに残した結果
  const bySetId: Record<string, LastResult> = {};
  for (const id of setIds) {
    const r = loadLastResult(id);
    if (r) bySetId[id] = r;
  }
  return { ready: true, bySetId };
}

/**
 * 前回の結果を、短い文字にする。
 *
 * @param r 前回の結果（なければ null）
 * @returns 例：「720点（14/20問）」「3/5問」「まだありません」
 */
export function lastResultLabel(r: LastResult | null | undefined): string {
  if (!r) return "まだありません";
  return r.score !== null ? `${r.score}点（${r.correctCount}/${r.total}問）` : `${r.correctCount}/${r.total}問 正解`;
}
