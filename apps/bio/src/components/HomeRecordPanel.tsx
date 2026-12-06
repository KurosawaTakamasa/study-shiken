"use client";

/*
  ================================================================
  HomeRecordPanel：トップのヒーローのすぐ下の「あなたの欄」（2026-12-06 開発者の依頼「ホームをホームらしく」）
  ================================================================
  このサイトにはアカウントがない（docs/spec/11-biology.md）ので、ログインや登録はすすめません。
  かわりに、この端末のブラウザに残っている記録（src/lib/history.ts。サーバーには送っていない）を読んで、
  3つの形のどれかを出します（部品は packages/ui/src/HomeWelcome.tsx）。
    読み込みの間 … HomeSkeleton（控えめな骨組み）
    記録がない   … はじめての人向けの欄（まず模擬試験の第1回から）
    記録がある   … 「おかえりなさい」と、次の回を解く（まだ解いていない次の模擬試験）・最近の結果

  ■ ブラウザで読む理由
    トップのページは、だれが見ても同じ HTML をサーバーで作っています。記録は人ごとに違い、しかもブラウザの中にしかないので、
    サーバーで作る HTML には入れず、ページを開いたあとにブラウザで読みます（サーバーで作る最初の表示は、いつも骨組み）。

  ■ 「次の回を解く」（2026-12-06 に「続きから」から名前を変えた。開発者の決定）
    このボタンは途中の解答を開くのではなく、次の回を最初から始めるものなので、「続きから」だと
    「途中まで解いた所から再開できる」と受け取られてしまうためです（ほかのサイトの「続きから」は、途中の解答の再開）。
    このサイトは、解いている途中の解答を保存していません（今あるしくみは、解き終えた結果の記録だけ）。
    そこで「続き」は、「まだ記録のない、いちばん番号の小さい模擬試験の回」にします。全部解いていれば、章別の練習をすすめます。
*/

import { buttonClass } from "@study-shiken/ui/Button";
import { setHomeMember } from "@study-shiken/ui/display-prefs";
import { HomeMemberPanel, HomeSkeleton } from "@study-shiken/ui/HomeWelcome";
import Link from "next/link";

import { useEffect, useState } from "react";

import { readHistory, type HistoryEntry } from "@/lib/history";

/** 回の短い情報（だれが見ても同じ。サーバーのページから受け取る） */
export type HomeSetRef = { id: string; title: string };

/** 最近の結果に出す件数 */
const RECENT = 3;

/** 文字のリンクの見た目 */
const LINK = "font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 日時を「12月6日」の形にする（この端末の時刻の地域で）。
 *
 * @param iso ISO 8601 の日時
 * @returns 月と日の文字（読めなければ空）
 */
function monthDay(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getMonth() + 1}月${d.getDate()}日`;
}

/**
 * トップの「あなたの欄」。
 *
 * @param props.mocks 模擬試験の回（番号の順）
 */
export function HomeRecordPanel({ mocks }: { mocks: HomeSetRef[] }) {
  // null ＝ まだ読んでいない（サーバーで作る最初の表示と、読み込みの直後）
  const [records, setRecords] = useState<HistoryEntry[] | null>(null);
  useEffect(() => {
    // 画面を出したあとに、ブラウザの中の記録を読む（localStorage は React の外の保存場所なので、読んだ結果を状態に入れる。
    // HistoryView.tsx と同じ読み方）
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecords(readHistory());
  }, []);
  /*
    ブラウザに記録があるかが分かったら、<html> の印（home-member）を付け外しする。
    印があると、この欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）。
    このサイトにはアカウントがないので、「記録がある人」を、ログインしている人と同じ形にする（2026-12-06）
  */
  useEffect(() => {
    if (records !== null) setHomeMember(records.length > 0);
  }, [records]);
  if (records === null) return <HomeSkeleton />;

  const first = mocks[0];
  if (records.length === 0) {
    return (
      <HomeMemberPanel greeting="はじめての方へ" testId="home-first">
        <ol className="list-decimal space-y-1.5 pl-5 leading-relaxed">
          <li>まずは模擬試験の第1回で、今の力をたしかめます。</li>
          <li>結果の画面で、分野ごとの点と解説を見て、苦手な分野を見つけます。</li>
          <li>苦手な分野を、授業の章ごとの練習でくり返します。</li>
        </ol>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {first && (
            <Link href={`/sets/${first.id}`} className={buttonClass("primary", "md")}>
              模擬試験の第1回から始める
            </Link>
          )}
          <Link href="/practice" className={LINK}>
            章別の練習から始める
          </Link>
          {/* 端末を買いかえた人が、前の端末で保存した記録を入れられるように（G-1） */}
          <Link href="/history#backup" className={LINK}>
            前の端末の記録を入れる
          </Link>
        </div>
      </HomeMemberPanel>
    );
  }

  // まだ記録のない、いちばん番号の小さい模擬試験の回（全部解いていれば undefined）
  const done = new Set(records.map((r) => r.setId));
  const next = mocks.find((m) => !done.has(m.id));
  const last = records[0];
  return (
    <HomeMemberPanel greeting="おかえりなさい" sub={`前回は ${monthDay(last.at)} に「${last.title}」を解きました。`}>
      <div className="flex flex-wrap items-center gap-3">
        {next ? (
          <Link href={`/sets/${next.id}`} className={buttonClass("primary", "md")} data-testid="home-continue">
            次の回を解く：{next.title.replace("【見本】", "")}
          </Link>
        ) : (
          <Link href="/practice" className={buttonClass("primary", "md")} data-testid="home-continue">
            章別の練習を解く
          </Link>
        )}
        <Link href="/history" className={LINK}>
          記録をすべて見る
        </Link>
        {/* 記録をファイルに保存する欄（G-1）への小さな入口。記録のページのいちばん下（#backup）へ飛ぶ */}
        <Link href="/history#backup" className={LINK} data-testid="home-backup-link">
          記録の引っ越し・バックアップ
        </Link>
      </div>
      <h3 className="mt-5 text-sm font-bold text-sub">最近の結果</h3>
      <ul className="mt-2 divide-y divide-line" data-testid="home-recent">
        {records.slice(0, RECENT).map((r) => (
          <li key={r.setId + r.at} className="flex items-baseline justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="block font-bold">{r.title}</span>
              <span className="text-xs text-sub">{monthDay(r.at)}</span>
            </span>
            <span className="shrink-0 font-bold tabular-nums">
              {r.earned}
              <span className="text-sm font-normal text-sub"> / {r.max}点</span>
            </span>
          </li>
        ))}
      </ul>
    </HomeMemberPanel>
  );
}
