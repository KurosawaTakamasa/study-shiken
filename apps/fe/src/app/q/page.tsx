/*
  ================================================================
  /q：今日の1問の一覧（これまでに配信した問題）
  ================================================================
  X で毎朝配信している「今日の1問」のうち、配信した問題（今日の分まで）を、分野ごとに並べるページです
  （2026-11-16 の SEO の更新。開発者の了承）。

  ■ なぜ作るのか
    問題ページ（/q/[問題ID]）は、X の投稿のリンクか sitemap.xml からしかたどれませんでした。
    一覧ページから全部の問題ページにリンクを張ると、検索エンジンが問題ページを見つけやすくなり、
    利用者も「配列の問題だけ解きたい」のように、分野で選んで解けるようになります。

  ■ 並べるもの
    配信の予定（content/sns/queue.json）で承認済みで、配信の日が今日までの問題だけです
    （shared/sns.ts の deliveredSnsItems）。まだ配信していない問題は並べません。
    一覧に出すと、これから投稿する問題を前もって見せてしまうためです。
    配信の翌日からは、問題ページに解説も載っているので（isSnsExplanationPublic）、「解説つき」の印を付けます。

  ■ 「今日」は、見に来たときに決める
    日がたつと並ぶ問題が増えるので、一覧の部分は <Suspense> で分け、connection() のあとで今日の日付を読みます
    （src/app/q/[questionId]/page.tsx の PastExplanation と同じ考え方）。見出しと説明は、ビルドのときに作っておきます。

  ■ 解説記事へのリンク
    一覧の下に、勉強法・アルゴリズム・情報セキュリティの解説記事へのリンクを置きます（RelatedArticles。2026-11-21 の SEO の更新）。
    日付で変わらないので、<Suspense> の外（ビルドのときに作る部分）に置きます。

  正解・解説は、このページには入れません（並べるのは、番号・分野・難易度・配信の日だけ）。
*/

import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { RelatedArticles } from "@/components/article/RelatedArticles";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, PageHeader } from "@/components/ui/Card";
import { publicPage } from "@/lib/seo";
import { listDeliveredSnsQuestions } from "@/lib/sns-explanations";
import { snsQuestionNumber } from "@/lib/sns-questions";
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  SUB_CATEGORIES_BY_CATEGORY,
  SUB_CATEGORY_LABELS,
  type Category,
} from "@/types/question";

import { jstDate } from "../../../shared/date";

// 題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）
export const metadata = publicPage(
  "/q",
  "科目B 今日の1問 一覧（分野別・解説つき）",
  "基本情報技術者試験 科目Bの「今日の1問」でこれまでに配信した問題を、配列・探索・再帰・情報セキュリティなどの分野ごとにまとめました。ログインなしで解けて、正解と解説が見られます。",
);

/** 分野の並び（アルゴリズム → 情報セキュリティ） */
const CATEGORY_ORDER: Category[] = ["algorithm", "security"];

/** リンクの見た目 */
const LINK_CLASS =
  "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** 一覧のページ（見出しはビルドのときに作り、一覧の部分は見に来たときに作る） */
export default function SnsQuestionListPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "今日の1問", href: "/q" },
        ]}
      />
      <PageHeader
        title="今日の1問 一覧"
        description="X で毎朝配信している「今日の1問」を、分野ごとにまとめました。ログインなしで解けます。配信の翌日からは、解説もページに載っています。"
      />
      {/*
        読み込み中の文には、画面の高さ（min-h-screen）を取っておく（2026-11-29 SEO の点検）。
        一覧は見に来たときに作るので、少し遅れて届きます。読み込み中の文が1行だけだと、PC の広い画面では
        フッターが一度画面に見えてから、届いた一覧に押し下げられて、画面がガクッと動いていました
        （CLS ＝ 表示の途中で画面の中身がずれる量。Lighthouse の Performance で 0.33）。
        届く一覧は画面の高さより長いので、読み込みが終わったあとの見た目は変わりません。
      */}
      <Suspense fallback={<p className="min-h-screen text-sub">読み込んでいます…</p>}>
        <DeliveredList />
      </Suspense>

      <RelatedArticles
        heading="科目Bの解説記事"
        lead="1問ずつ解きながら、解き方や勉強の進め方も読んでみてください。"
        slugs={["kamoku-b-study-method", "kamoku-b-algorithm", "kamoku-b-security"]}
      />
    </main>
  );
}

/**
 * 配信した問題を、分野（アルゴリズム・情報セキュリティ）→ 細かい分野（配列・探索など）の順にまとめて並べる。
 * 細かい分野の中は、配信の新しい順です。
 */
async function DeliveredList() {
  // ここから先は、見に来た人がいるときに動かす（ビルドのときの日付で決めないため。ファイル先頭の説明）
  await connection();
  const delivered = listDeliveredSnsQuestions(jstDate(new Date()));

  if (delivered.length === 0) {
    return <p className="text-sub">まだ配信した問題がありません。</p>;
  }

  return (
    <div className="space-y-8">
      <p className="text-sm text-sub">これまでに配信した問題：{delivered.length}問</p>
      {CATEGORY_ORDER.map((category) => {
        const inCategory = delivered.filter((q) => q.body.category === category);
        if (inCategory.length === 0) return null;
        return (
          <section key={category} aria-labelledby={`q-${category}`}>
            <h2 id={`q-${category}`} className="mb-3 text-lg font-bold text-navy">
              {CATEGORY_LABELS[category]}
            </h2>
            <div className="space-y-4">
              {SUB_CATEGORIES_BY_CATEGORY[category].map((sub) => {
                const items = inCategory.filter((q) => q.body.subCategory === sub);
                if (items.length === 0) return null;
                return (
                  <Card key={sub} as="section" aria-labelledby={`q-${sub}`}>
                    <h3 id={`q-${sub}`} className="mb-2 font-bold">
                      {SUB_CATEGORY_LABELS[sub]}（{items.length}問）
                    </h3>
                    <ul className="space-y-1">
                      {items.map((q) => (
                        <li key={q.body.id} className="flex flex-wrap items-baseline gap-x-3">
                          <Link href={`/q/${q.body.id}`} className={`inline-flex min-h-11 items-center ${LINK_CLASS}`}>
                            No.{snsQuestionNumber(q.body.id)}（{DIFFICULTY_LABELS[q.body.difficulty]}）
                          </Link>
                          <span className="text-sm text-sub">
                            <time dateTime={q.date}>{q.date.replaceAll("-", "/")}</time> 配信
                            {/* 色ではなく文字で伝える */}
                            {q.hasExplanation ? "・解説つき" : "・今日の問題"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
