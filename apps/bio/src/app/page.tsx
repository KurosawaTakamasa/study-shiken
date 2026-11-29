/*
  ================================================================
  トップページ（/）：共通テスト「生物基礎」の概要・回の一覧・よくある質問
  ================================================================
  試験の事実は、大学入試センターの公式の資料で確かめたものだけを、出典と確認日つきで出します（src/lib/exam-facts.ts）。
  「3大問・各 A・B」のような問題の形は、公式の決まりではなく、これまでの出題の傾向なので、分けて書きます。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import { FIELDS } from "@study-shiken/bio-core/fields";
import { MOCK_MINUTES, MOCK_TOTAL_POINTS } from "@study-shiken/bio-core/sets";

import { JsonLd } from "@/components/JsonLd";
import { SetList } from "@/components/sets/SetList";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { APP_NAME } from "@/lib/brand";
import { EXAM_FACTS, FACT_SOURCES, FACTS_CHECKED } from "@/lib/exam-facts";
import { FAQ } from "@/lib/faq";
import { loadSets } from "@/lib/questions.server";
import { faqJsonLd, WEBSITE } from "@/lib/seo";

// 正規の URL（canonical）。layout.tsx の metadataBase の頭に付く
export const metadata = { alternates: { canonical: "/" } };

/** トップページ */
export default function Home() {
  const sets = loadSets();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <PageHeader
        title={APP_NAME}
        description="高校生物（生物基礎）の問題を、共通テストの形の模擬試験と、授業の章ごとの練習で解けます。登録なしで、すべて無料です。"
      >
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/mock" size="lg">
            模擬試験を解く
          </LinkButton>
          <LinkButton href="/practice" variant="secondary" size="lg">
            章別に練習する
          </LinkButton>
        </div>
        <p className="mt-3 text-sm text-sub">
          解いた結果は、この端末（ブラウザ）の中にだけ記録されます。名前やメールアドレスの登録は要りません。
        </p>
      </PageHeader>

      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="mb-3 text-lg font-bold text-navy">
          共通テスト「生物基礎」のしくみ
        </h2>
        <Card>
          <ul className="list-disc space-y-1 pl-6" data-testid="exam-facts">
            {EXAM_FACTS.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <div className="mt-3 text-xs text-sub">
            <p>出典（{FACTS_CHECKED} に確認）：</p>
            <ul className="mt-1 space-y-1">
              {FACT_SOURCES.map((s) => (
                <li key={s.url}>
                  <a href={s.url} className="break-all underline underline-offset-4 hover:no-underline" rel="noopener noreferrer" target="_blank">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </section>

      <section aria-labelledby="home-mock" className="mb-10">
        <h2 id="home-mock" className="mb-3 text-lg font-bold text-navy">
          このサイトの模擬試験
        </h2>
        <Card>
          <p>
            これまでの共通テストの「生物基礎」は、3つの大問がそれぞれ A・B に分かれる形で出題されてきました（公式の決まりではなく、過去の出題の傾向です）。
            このサイトの模擬試験も同じ形で、{MOCK_TOTAL_POINTS}点満点・{MOCK_MINUTES}分を目安にしています（60分も選べます）。
          </p>
          <ul className="mt-3 space-y-1 text-sm">
            {FIELDS.map((f) => (
              <li key={f.id} className="flex flex-wrap justify-between gap-x-3">
                <span>
                  第{f.daimon}問 {f.chuumon}：{f.name}
                </span>
                <span className="tabular-nums text-sub">{f.mockPoints}点</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-sub">章別の練習は、授業の第1章〜第6章（上の6つの分野）ごとに、時間の制限なしで解けます。</p>
        </Card>
      </section>

      <section aria-labelledby="home-sets" className="mb-10">
        <h2 id="home-sets" className="mb-3 text-lg font-bold text-navy">
          回の一覧
        </h2>
        <SetList sets={sets} testId="home-sets" />
      </section>

      <section aria-labelledby="home-faq" className="mb-10">
        <h2 id="home-faq" className="mb-3 text-lg font-bold text-navy">
          よくある質問
        </h2>
        <div className="space-y-3">
          {FAQ.map((item) => (
            <Card key={item.q}>
              <h3 className="font-bold text-navy">{item.q}</h3>
              <p className="mt-2">{item.a}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 検索エンジン向けの構造化データ（画面には出ない） */}
      <JsonLd data={WEBSITE} />
      <JsonLd data={faqJsonLd(FAQ)} />
    </main>
  );
}
