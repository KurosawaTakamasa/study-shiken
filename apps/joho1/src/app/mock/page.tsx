/*
  ================================================================
  /mock：模擬試験の回の一覧（60分・100点）
  ================================================================
  回の一覧は content/sets/sets.json（scripts/build-sets.ts が作る）から読みます。
  押すと、その回の開始画面（/sets/j1-mock-01 など）へ進みます。
*/

import { MOCK_MINUTES, MOCK_POINTS } from "@study-shiken/joho1-core/sets";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SetList } from "@/components/sets/SetList";
import { PageHeader } from "@/components/ui/Card";
import { loadSets } from "@/lib/questions.server";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（og:url も入れるため pageMetadata で作る。src/lib/seo.ts）
export const metadata = pageMetadata({
  title: "共通テスト情報Ⅰの模擬試験（60分・100点）",
  description: "共通テスト「情報Ⅰ」の模擬試験。本番と同じ60分・100点、第1問〜第4問の形で出題します。登録なしで解けて、空欄ごとに解説つき。",
  path: "/mock",
  withImage: true,
});

/** 模擬試験の回の一覧のページ */
export default function MockPage() {
  const sets = loadSets().filter((s) => s.mode === "mock");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "模擬試験", href: "/mock" }]} />
      <PageHeader
        // 見出し（h1）に試験の名前を入れる（検索エンジンが「何の試験の模擬試験か」を読み取るため。2026-12-01）。
        // 見た目を短く保つため、試験の名前だけを小さい1行にする
        title={
          <>
            <span className="block text-sm font-normal text-sub">共通テスト 情報Ⅰ</span>
            模擬試験の一覧
          </>
        }
        description={`本番と同じ${MOCK_MINUTES}分・${MOCK_POINTS}点で、第1問（小問集合）・第2問A・B・第3問（プログラミング）・第4問（データの活用）を出題します。回ごとに問題が違います。時間になると、それまでの解答で自動的に提出されます。`}
      />
      <SetList sets={sets} testId="mock-sets" />
    </main>
  );
}
