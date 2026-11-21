/*
  ================================================================
  SetListPage：モードごとのセット一覧のページの中身（/mock と /practice で共通）
  ================================================================
  見出し・説明・ほかのモードへのリンク、無料で解けることの案内、セット一覧（SetList）を並べます。
  サーバー側の部品なので、sets.json をここで読み、表示に使う項目だけを SetList に渡します
  （questionIds などの使わない項目をブラウザに送らないため）。

  このページはだれが見ても同じ（静的なページ）なので、案内の文は、ログインしているかどうかで変えません。
  利用者ごとに違う「前回の得点」だけを、ブラウザ側の SetList が読みます。

  ページの最後（フッターの手前）には、解く前に読むと役に立つ解説記事へのリンクを置きます
  （RelatedArticles。2026-11-21 の SEO の更新。個々の記事へ直接リンクする理由は、その部品の先頭のコメント）。
*/

import Link from "next/link";

import { RelatedArticles } from "@/components/article/RelatedArticles";
import { Notice, PageHeader } from "@/components/ui/Card";
import { SetList } from "@/components/sets/SetList";
import { getSetsByMode, MODE_PAGES } from "@/lib/sets";

import { SCORING_RULES, type ExamMode } from "../../../shared/grading";
import { GUEST_SET_LIMIT, isGuestSet } from "../../../shared/guest-access";

/*
  モードごとに、ページの最後に並べる解説記事（記事の名前は src/lib/articles.ts の ARTICLES の slug）。
  模擬試験は「本番と同じ形で解く」ので、時間配分・合格点・試験の全体の話を。
  練習は「分野ごとに力をつける」ので、勉強法・トレース・擬似言語の読み方を並べます。
  Record<ExamMode, ...> と型を付けているので、モードを増やしたのにここを書き忘れると、型チェックで気づけます。
*/
const ARTICLES_BY_MODE: Record<ExamMode, readonly string[]> = {
  mock: ["kamoku-b-time-management", "kamoku-b-passing-score", "kamoku-b-overview"],
  practice: ["kamoku-b-study-method", "kamoku-b-trace", "kamoku-b-pseudocode"],
};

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
    guestOk: isGuestSet(s),
  }));
  // ログインしなくても解ける回の数（模擬試験 3・練習 5）。案内の文に使う
  const guestLimit = GUEST_SET_LIMIT[mode];
  const other = MODE_PAGES[mode === "mock" ? "practice" : "mock"];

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

      {/*
        すべてのセットが無料で解けることと、ログインしなくても解ける範囲の案内
        （2026-11-16 に有料プランをやめた。ゲストの範囲は shared/guest-access.ts）
      */}
      <Notice kind="info" title="すべて無料で解けます" className="mb-8">
        <p>
          第1〜{guestLimit}回は、ログインしなくても解けます。第{guestLimit + 1}回からは、無料のアカウントを作ってログインすると解けます。
          ログインすると、結果が記録に残ります。
        </p>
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

      {/* 解く前に読む記事（ページの最後。セットを選ぶ流れのじゃまにならないように、一覧より下に置く） */}
      <RelatedArticles
        heading="解く前に読む記事"
        lead="はじめて解くときは、先に読んでおくと進めやすくなります。"
        slugs={ARTICLES_BY_MODE[mode]}
      />
    </main>
  );
}
