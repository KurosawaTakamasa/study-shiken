/*
  ================================================================
  /mock：模擬試験の回の一覧（生物基礎。50点・30分が目安）
  ================================================================
  回の一覧は content/sets/sets.json（scripts/build-sets.ts が作る）から読みます。
  押すと、その回の開始画面（/sets/bio-kiso-mock-01 など）へ進みます。
*/

import { MOCK_MINUTES, MOCK_TOTAL_POINTS } from "@study-shiken/bio-core/sets";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SetList } from "@/components/sets/SetList";
import { PageHeader } from "@/components/ui/Card";
import { loadSets } from "@/lib/questions.server";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（og:url など）をまとめて作る（src/lib/seo.ts の pageMetadata）
export const metadata = pageMetadata({
  title: "生物基礎 模擬試験（共通テスト形式・無料）",
  description: "共通テスト「生物基礎」の形の模擬試験（3大問・各 A・B、50点）。30分を目安に、登録なしで解けます。全問に解説つき。",
  path: "/mock",
});

/** 模擬試験の回の一覧のページ */
export default function MockPage() {
  const sets = loadSets().filter((s) => s.mode === "mock");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "模擬試験", href: "/mock" }]} />
      <PageHeader
        title="生物基礎 模擬試験"
        description={`共通テストの「生物基礎」と同じく、3つの大問（各 A・B）で${MOCK_TOTAL_POINTS}点満点です。${MOCK_MINUTES}分を目安に解きます（60分も選べます）。回ごとに問題が違います。`}
      />
      <SetList sets={sets} testId="mock-sets" />
    </main>
  );
}
