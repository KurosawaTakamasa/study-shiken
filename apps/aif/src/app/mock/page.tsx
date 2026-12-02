/*
  ================================================================
  /mock：模擬試験の回の一覧（65問・90分）
  ================================================================
  2026-11-29（MX-7 後半）から、模擬試験は決まった回（第1回〜）で出します（開発者の決定）。
  回の一覧は scripts/build-sets.ts が作ったもの（src/lib/questions.server.ts の loadSets。ビルドのときにプログラムへ取り込む）を使います。
  押すと、その回の開始画面（/sets/aif-mock-01 など）へ進みます。
*/

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader } from "@/components/ui/Card";
import { SetList } from "@/components/sets/SetList";
import { MOCK_MINUTES, MOCK_TOTAL } from "@study-shiken/aif-core/exam-plan";
import { loadSets } from "@/lib/questions.server";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（src/lib/seo.ts の pageMetadata）
export const metadata = pageMetadata({
  title: `AWS AI プラクティショナー模擬試験（${MOCK_TOTAL}問・${MOCK_MINUTES}分）`,
  description: `AWS 認定 AI プラクティショナー（AIF-C01）の無料の模擬試験。本番と同じ${MOCK_TOTAL}問・${MOCK_MINUTES}分で、分野の配点どおりに出題します。全問に解説つきで、第1回は登録なしで解けます。`,
  path: "/mock",
});

/** 模擬試験の回の一覧のページ */
export default function MockPage() {
  const sets = loadSets().filter((s) => s.mode === "mock");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "模擬試験", href: "/mock" }]} />
      {/*
        見出し（h1）に試験の名前を入れる（2026-12-01 の SEO の点検。検索から来た人と検索エンジンに、何の試験のページかを伝えるため）。
        見た目を短く保つため、試験の名前は h1 の中の小さい行にする
      */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">AWS 認定 AI プラクティショナー（AIF-C01）</span>
            模擬試験（全{sets.length}回）
          </>
        }
        description={`本番と同じ${MOCK_TOTAL}問・${MOCK_MINUTES}分です。分野の配点どおりに出題します。回ごとに問題が違います（同じ問題は、ほかの回には出ません）。第1回は登録なしで解けます。`}
      />
      <SetList sets={sets} testId="mock-sets" />
    </main>
  );
}
