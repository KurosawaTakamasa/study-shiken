/*
  ================================================================
  トップページ（/）：試験の説明と、出題モードへの入口
  ================================================================
  試験の数字（問題数・時間・合格点・分野の配点）は、AWS の公式の試験ガイドで確かめたもの
  （2026-11-28。docs/spec/10-multi-exam.md 3-1）。配点は packages/aif-core/src/domains.ts から読みます。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。

  2026-11-29 の SEO の対策：いちばん下に「よくある質問」（src/lib/faq.ts）を足し、
  検索エンジン向けの構造化データ（このサイト〈WebSite〉と、よくある質問〈FAQPage〉）を出すようにしました。
*/

import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
import { DOMAINS } from "@study-shiken/aif-core/domains";
import { MOCK_MINUTES, MOCK_TOTAL, PRACTICE_COUNT } from "@study-shiken/aif-core/exam-plan";

import { JsonLd } from "@/components/JsonLd";
import { FAQ } from "@/lib/faq";
import { faqJsonLd, pageMetadata, WEBSITE } from "@/lib/seo";

/*
  題名・説明・正規の URL（canonical）・SNS のカード（src/lib/seo.ts の pageMetadata）。
  題名は、検索されそうな言葉（試験の名前・AIF-C01・無料・模試）を前に置いた（2026-11-29 の SEO の点検）。
*/
export const metadata = pageMetadata({
  title: "AWS AI プラクティショナー（AIF-C01）無料模試",
  // 共通の説明（manifest にも使う APP_DESCRIPTION）に、トップだけの案内を足す（120字以内。E2E の seo.spec.ts で確かめる）
  description: `${APP_DESCRIPTION}第1回は登録なしで解けます。試験の解説記事もあります。`,
  path: "/",
});

/** トップページ */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <PageHeader
        title={APP_NAME}
        description="AWS 認定 AI プラクティショナー（AIF-C01）の対策を、本番と同じ問題数・時間の模擬試験と、分野別の練習でできます。"
      >
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/mock" size="lg">
            模擬試験を解く
          </LinkButton>
          <LinkButton href="/practice" variant="secondary" size="lg">
            分野別に練習する
          </LinkButton>
        </div>
        <p className="mt-3 text-sm text-sub">
          模擬試験の第1回と、各分野の練習の第1回は、ログインしなくても解けます（結果は保存されません）。ログインすると、すべての回を解けて、結果が記録に残ります（登録は無料。基本情報 科目B と同じアカウントです）。
        </p>
      </PageHeader>

      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="mb-3 text-lg font-bold text-navy">
          試験のかたち（AWS の試験ガイドより）
        </h2>
        <Card>
          <ul className="list-disc space-y-1 pl-6">
            <li>問題数は65問（うち15問は採点されない問題。どれかは分からない）、時間は90分。</li>
            <li>
              択一選択（4つから1つ）と、複数選択（5つ以上から2つ以上）が中心です（日本語の試験ガイドには、並べ替え・内容一致の形式も書かれています）。
            </li>
            <li>100〜1,000 のスコアで、700 以上が合格。分野ごとの合格点はありません。</li>
          </ul>
          <p className="mt-3 text-sm text-sub">
            このサイトの模擬試験は{MOCK_TOTAL}問・{MOCK_MINUTES}分で、すべての問題を採点し、正答率で示します
            （本番のスコアの計算方法は公開されていないため、スコアへの換算はしません）。
          </p>
        </Card>
      </section>

      <section aria-labelledby="home-domains" className="mb-10">
        <h2 id="home-domains" className="mb-3 text-lg font-bold text-navy">
          5つの分野と配点
        </h2>
        <Card>
          <ul className="space-y-2">
            {DOMAINS.map((d) => (
              // スマホでは折り返さずに「分野名（左。長いと文節で折り返す）｜配点（右）」に並べる（配点だけが次の行に落ちないように）
              <li key={d.id} className="flex flex-wrap items-baseline justify-between gap-x-3 max-sm:flex-nowrap">
                <span className="jp-phrase min-w-0">
                  分野{d.id}：{d.name}
                </span>
                <span className="font-bold tabular-nums text-navy max-sm:shrink-0">{d.weight}%</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-sub">分野別の練習では、1つの分野から{PRACTICE_COUNT}問を、時間の制限なしで解けます。</p>
        </Card>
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
