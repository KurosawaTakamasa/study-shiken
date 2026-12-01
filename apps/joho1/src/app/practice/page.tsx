/*
  ================================================================
  /practice：論点の練習の回の一覧（時間の制限なし）
  ================================================================
  小問を、主な論点（P01 配列と添字 など。packages/joho1-core/src/topics.ts）ごとにまとめた回を、
  指導要領の4つの分野ごとに並べます。論点の並びは、重要度の順（YouTube のロードマップの順位）です。
  回のない論点は出しません（問題が増えたら、自動で増える）。
*/

import Link from "next/link";

import { AREAS, findTopic } from "@study-shiken/joho1-core/topics";
import { wordsForTopic } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SetList } from "@/components/sets/SetList";
import { PageHeader } from "@/components/ui/Card";
import { loadSets } from "@/lib/questions.server";
import { pageMetadata } from "@/lib/seo";

// 題名・説明・正規の URL・SNS のカード（og:url も入れるため pageMetadata で作る。src/lib/seo.ts）
export const metadata = pageMetadata({
  title: "共通テスト情報Ⅰの論点別練習問題",
  description: "共通テスト「情報Ⅰ」の論点（配列と添字・箱ひげ図・情報セキュリティなど）ごとに、短い問題を時間の制限なしで練習できます。登録なしで解けます。",
  path: "/practice",
  withImage: true,
});

/** 論点の練習の回の一覧のページ */
export default function PracticePage() {
  const sets = loadSets().filter((s) => s.mode === "topic");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "論点の練習", href: "/practice" }]} />
      <PageHeader
        // 見出し（h1）に試験の名前を入れる（検索エンジンが「何の試験の論点の練習か」を読み取るため。2026-12-01）。
        // 見た目を短く保つため、試験の名前だけを小さい1行にする
        title={
          <>
            <span className="block text-sm font-normal text-sub">共通テスト 情報Ⅰ</span>
            論点の練習の一覧
          </>
        }
        description="1つの論点の短い問題（第1問の小問の形）を、時間の制限なしで解きます。苦手な論点をくり返し練習できます。"
      />
      <div className="space-y-8">
        {AREAS.map((a) => {
          const inArea = sets.filter((s) => s.topic && findTopic(s.topic)?.area === a.id);
          const topicIds = [...new Set(inArea.map((s) => s.topic as string))];
          return (
            <section key={a.id} aria-labelledby={`area-${a.id}`}>
              <h2 id={`area-${a.id}`} className="mb-3 text-lg font-bold text-navy">
                ({a.id}) {a.name}
              </h2>
              {topicIds.length === 0 ? (
                <p className="text-sm text-sub">準備中です。</p>
              ) : (
                <div className="space-y-4">
                  {topicIds.map((t) => (
                    <div key={t}>
                      <h3 className="mb-2 font-bold">
                        {t}　{findTopic(t)?.name}
                      </h3>
                      {/* この論点の用語へ（解く前に用語を確かめたい人のため。内部リンク） */}
                      {wordsForTopic(t).length > 0 && (
                        <p className="mb-2 text-sm">
                          <Link href={`/topics/${t}`} className="text-navy underline underline-offset-4 hover:no-underline">
                            この論点の用語（{wordsForTopic(t).length}語）を見る
                          </Link>
                        </p>
                      )}
                      <SetList sets={inArea.filter((s) => s.topic === t)} testId={`topic-sets-${t}`} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
