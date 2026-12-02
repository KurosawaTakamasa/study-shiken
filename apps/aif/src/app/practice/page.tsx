/*
  ================================================================
  /practice：分野別の練習の回の一覧（1回10問・時間なし）
  ================================================================
  5つの分野ごとに、決まった回（第1回〜）を並べます（2026-11-29 MX-7 後半。開発者の決定）。
  回の一覧は scripts/build-sets.ts が作ったもの（src/lib/questions.server.ts の loadSets）を使います。各分野の第1回は登録なしで解けます。
*/

import { DOMAINS } from "@study-shiken/aif-core/domains";
import { PRACTICE_COUNT } from "@study-shiken/aif-core/exam-plan";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SetList } from "@/components/sets/SetList";
import { PageHeader } from "@/components/ui/Card";
import { loadSets } from "@/lib/questions.server";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（src/lib/seo.ts の pageMetadata）
export const metadata = pageMetadata({
  title: "AWS AI プラクティショナー分野別の練習問題",
  description: `AWS 認定 AI プラクティショナー（AIF-C01）の5つの分野ごとに、${PRACTICE_COUNT}問ずつ時間の制限なしで練習できる無料の問題集です。全問に解説つきで、各分野の第1回は登録なしで解けます。`,
  path: "/practice",
});

/** 分野別の練習の回の一覧のページ */
export default function PracticeIndexPage() {
  const sets = loadSets().filter((s) => s.mode === "practice");

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "分野別の練習", href: "/practice" }]} />
      {/*
        見出し（h1）に試験の名前を入れる（2026-12-01 の SEO の点検。検索から来た人と検索エンジンに、何の試験のページかを伝えるため）。
        見た目を短く保つため、試験の名前は h1 の中の小さい行にする
      */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">AWS 認定 AI プラクティショナー（AIF-C01）</span>
            分野別の練習
          </>
        }
        description={`1つの分野から${PRACTICE_COUNT}問を、時間の制限なしで解きます。苦手な分野をくり返し練習できます。各分野の第1回は登録なしで解けます。`}
      />
      <div className="space-y-8">
        {DOMAINS.map((d) => (
          <section key={d.id} aria-labelledby={`domain-${d.id}`}>
            <h2 id={`domain-${d.id}`} className="mb-1 text-lg font-bold text-navy">
              分野{d.id}：{d.name}
            </h2>
            <p className="mb-3 text-sm text-sub">配点 {d.weight}%</p>
            <SetList sets={sets.filter((s) => s.domain === d.id)} testId={`practice-sets-${d.id}`} />
          </section>
        ))}
      </div>
    </main>
  );
}
