/*
  ================================================================
  SetListPage：モードごとのセット一覧のページの中身（/mock と /practice で共通）
  ================================================================
  見出し・説明・ほかのモードへのリンクと、セット一覧（SetList）を並べます。
  サーバー側の部品なので、sets.json をここで読み、表示に使う項目だけを SetList に渡します
  （questionIds などの使わない項目をブラウザに送らないため）。
*/

import Link from "next/link";

import { SetList } from "@/components/sets/SetList";
import { getSetsByMode, MODE_PAGES } from "@/lib/sets";

import type { ExamMode } from "../../../shared/grading";

/**
 * セット一覧のページ。
 *
 * @param props.mode "mock"（模擬試験）か "practice"（練習）
 */
export function SetListPage({ mode }: { mode: ExamMode }) {
  const page = MODE_PAGES[mode];
  const sets = getSetsByMode(mode).map((s) => ({
    id: s.id,
    title: s.title,
    questionCount: s.questionIds.length,
    minutes: s.minutes,
    isFree: s.isFree,
  }));
  const other = MODE_PAGES[mode === "mock" ? "practice" : "mock"];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold text-navy">{page.title}</h1>
      <p className="mb-2 text-sub">{page.description}</p>
      <p className="mb-6 text-sm">
        ほかの解き方：
        <Link href={other.href} className="text-navy underline">
          {other.title}
        </Link>
        ・
        <Link href="/single" className="text-navy underline">
          1問ずつ
        </Link>
      </p>
      <SetList sets={sets} />
    </main>
  );
}
