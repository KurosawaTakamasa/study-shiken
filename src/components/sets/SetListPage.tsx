/*
  ================================================================
  SetListPage：モードごとのセット一覧のページの中身（/mock と /practice で共通）
  ================================================================
  見出し・説明・ほかのモードへのリンク、無料／有料の案内、セット一覧（SetList）を並べます。
  サーバー側の部品なので、sets.json をここで読み、表示に使う項目だけを SetList に渡します
  （questionIds などの使わない項目をブラウザに送らないため）。

  このページはだれが見ても同じ（静的なページ）なので、案内の文は、ログインしているかどうかで変えません。
  利用者ごとに違う「前回の得点」だけを、ブラウザ側の SetList が読みます。
*/

import Link from "next/link";

import { Notice, PageHeader } from "@/components/ui/Card";
import { SetList } from "@/components/sets/SetList";
import { getSetsByMode, MODE_PAGES } from "@/lib/sets";

import { SCORING_RULES, type ExamMode } from "../../../shared/grading";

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

  // 無料のセットの名前を「第1回・第2回」のように並べる（sets.json の内容から作るので、数が変わっても直さなくてよい）
  const freeTitles = sets.filter((s) => s.isFree).map((s) => s.title.replace(`${page.title} `, ""));
  const hasPaid = sets.some((s) => !s.isFree);
  const rule = SCORING_RULES[mode];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader title={page.title} description={page.description}>
        <p className="text-sm">
          ほかの解き方：
          <Link href={other.href} className="text-navy underline">
            {other.title}
          </Link>
          ・
          <Link href="/single" className="text-navy underline">
            1問ずつ
          </Link>
        </p>
      </PageHeader>

      {/* 無料で解けるセットと、有料のセットがあることの案内 */}
      <Notice kind="info" title="無料で解けるセット" className="mb-8">
        <p>
          {freeTitles.length > 0
            ? `${freeTitles.join("・")}は無料です。ログインしなくても解けます。`
            : "今は無料で解けるセットがありません。"}
        </p>
        {hasPaid && (
          <p className="mt-1">
            🔒 有料のセットは、有料プランに登録すると解けます。
            <Link href="/pricing" className="text-navy underline">
              料金プランを見る
            </Link>
          </p>
        )}
        {rule.kind === "points" && (
          <p className="mt-1 text-sm text-sub">
            {rule.maxScore}点満点で、{rule.passLine}点以上の回には「◯ 合格ライン到達」の印が付きます。
          </p>
        )}
      </Notice>

      {/* section には見出しを付け、aria-labelledby で結ぶ（読み上げソフトで「どのまとまりか」が伝わるように） */}
      <section aria-labelledby="set-list-heading">
        <h2 id="set-list-heading" className="mb-3 text-lg font-bold text-navy">
          セットを選ぶ
        </h2>
        <SetList sets={sets} />
      </section>
    </main>
  );
}
