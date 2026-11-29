/*
  ================================================================
  トップページ（/）：試験の概要・回の一覧・よくある質問
  ================================================================
  試験の事実（日付・時間・配点・プログラムの表記）は、大学入試センターの公式の資料で確かめたものだけを出し、
  出典と確認日を一緒に出します（src/lib/exam-facts.ts）。
  大問の形（第1問〜第4問）は公式の発表ではないので、「これまでの試験の形」として分けて書きます（docs/spec/12-joho1.md 3-2）。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import { MOCK_MINUTES, MOCK_PLAN, MOCK_POINTS } from "@study-shiken/joho1-core/sets";

import { JsonLd } from "@/components/JsonLd";
import { SetList } from "@/components/sets/SetList";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { APP_NAME } from "@/lib/brand";
import { EXAM_FACTS, FACTS_CHECKED } from "@/lib/exam-facts";
import { FAQ } from "@/lib/faq";
import { loadSets } from "@/lib/questions.server";
import { faqJsonLd, WEBSITE } from "@/lib/seo";

// 正規の URL（canonical）。layout.tsx の metadataBase の頭に付く
export const metadata = { alternates: { canonical: "/" } };

/** 過去の試験の大問の形（開発者の過去問の分析。2025年・2026年の本試験・追再試験と試作問題で同じ形） */
const PAST_FORM: Record<string, string> = {
  "1": "小問集合（4つの分野から1問ずつ）",
  "2A": "身近な技術・情報システムのしくみを、図や会話から読み取る",
  "2B": "シミュレーション・データの表し方",
  "3": "プログラミング（プログラムを読む・空欄を埋める・改良する）",
  "4": "データの活用（散布図・箱ひげ図・回帰など）",
};

/** トップページ */
export default function Home() {
  const sets = loadSets();
  const mocks = sets.filter((s) => s.mode === "mock");
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <PageHeader
        title={APP_NAME}
        description="大学入学共通テスト「情報Ⅰ」の対策を、本番と同じ60分・100点の模擬試験と、論点ごとの短い練習でできます。"
      >
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/mock" size="lg">
            模擬試験を解く
          </LinkButton>
          <LinkButton href="/practice" variant="secondary" size="lg">
            論点ごとに練習する
          </LinkButton>
        </div>
        <p className="mt-3 text-sm text-sub">
          すべて無料で、登録しなくても解けます。答えはマークシートと同じく、空欄（ア・イ…）ごとに番号や数字を選びます。解いた結果は、この端末のブラウザの中だけに残ります。
        </p>
      </PageHeader>

      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="mb-3 text-lg font-bold text-navy">
          2027年（令和9年度）の試験の概要
        </h2>
        <Card>
          <dl className="space-y-3" data-testid="exam-facts">
            {EXAM_FACTS.map((f) => (
              <div key={f.label}>
                <dt className="font-bold">{f.label}</dt>
                <dd className="mt-0.5">
                  {f.value}
                  <span className="ml-1 text-xs text-sub">
                    （出典：
                    <a href={f.source.url} className="underline underline-offset-4 hover:no-underline" rel="noopener noreferrer" target="_blank">
                      {f.source.title}
                    </a>
                    ）
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-sub">確認日：{FACTS_CHECKED}。変わることがあるので、受験の前に大学入試センターの発表を確かめてください。</p>
        </Card>
      </section>

      <section aria-labelledby="home-form" className="mb-10">
        <h2 id="home-form" className="mb-3 text-lg font-bold text-navy">
          これまでの試験の形と、このサイトの模擬試験
        </h2>
        <Card>
          <p className="mb-3 text-sm">
            これまでの試験（2025年・2026年の本試験・追再試験と試作問題）は、どれも次の形でした。このサイトの模擬試験も、同じ形・{MOCK_MINUTES}分・{MOCK_POINTS}点で作っています。2027年の大問の形は、公式には発表されていません。
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  <th scope="col" className="border border-line bg-bg px-2 py-1 whitespace-nowrap">大問</th>
                  <th scope="col" className="border border-line bg-bg px-2 py-1">中身</th>
                  <th scope="col" className="border border-line bg-bg px-2 py-1 whitespace-nowrap">配点</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_PLAN.map((p) => (
                  <tr key={p.slot}>
                    <td className="border border-line px-2 py-1 whitespace-nowrap">{p.title}</td>
                    <td className="border border-line px-2 py-1">{PAST_FORM[p.slot]}</td>
                    <td className="border border-line px-2 py-1 tabular-nums whitespace-nowrap">{p.points}点</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <section aria-labelledby="home-sets" className="mb-10">
        <h2 id="home-sets" className="mb-3 text-lg font-bold text-navy">
          模擬試験の回
        </h2>
        <SetList sets={mocks} testId="home-sets" />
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
