/*
  ================================================================
  /practice：章別の練習の回の一覧（授業資料の第1〜6章）
  ================================================================
  定期テスト・授業の復習向けに、章（＝分野）ごとに回を並べます。時間の制限はありません。
  回がまだない章は「準備中」と出します（11-biology.md 0章：最初の公開は生物基礎の模擬試験と第1章）。
*/

import { FIELDS } from "@study-shiken/bio-core/fields";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SetList } from "@/components/sets/SetList";
import { PageHeader } from "@/components/ui/Card";
import { loadSets } from "@/lib/questions.server";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（og:url など）をまとめて作る（src/lib/seo.ts の pageMetadata）
export const metadata = pageMetadata({
  title: "生物基礎の章別練習問題（第1〜6章）",
  description: "高校生物（生物基礎）の授業の章ごとの練習。生物の特徴・遺伝子・体の調節・免疫・植生と遷移・生態系。登録なしで解けて、全問に解説つき。",
  path: "/practice",
});

/** 章別の練習の一覧のページ */
export default function PracticePage() {
  const sets = loadSets().filter((s) => s.mode === "chapter");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "章別の練習", href: "/practice" }]} />
      {/* 見出し（h1）に試験名を入れる（2026-12-01 の SEO の点検）。見た目を短く保つため、試験名の行だけ小さくする */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">共通テスト「生物基礎」</span>
            章別の練習問題（第1〜6章）
          </>
        }
        description="授業の章ごとに、時間の制限なしで解けます。定期テストの前の復習にも使えます。"
      />
      <div className="space-y-8">
        {FIELDS.map((f) => (
          <section key={f.id} aria-labelledby={`ch-${f.id}`}>
            <h2 id={`ch-${f.id}`} className="mb-3 font-bold text-navy">
              第{f.id}章 {f.name}
            </h2>
            <SetList sets={sets.filter((s) => s.chapter === f.id)} testId={`practice-sets-${f.id}`} />
          </section>
        ))}
      </div>
    </main>
  );
}
