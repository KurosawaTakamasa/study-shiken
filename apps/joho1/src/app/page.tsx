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

import Link from "next/link";

import { TOPICS } from "@study-shiken/joho1-core/topics";
import { WORDS } from "@study-shiken/joho1-core/words";

import { JsonLd } from "@/components/JsonLd";
import { SetList } from "@/components/sets/SetList";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
import { EXAM_FACTS, FACTS_CHECKED } from "@/lib/exam-facts";
import { FAQ } from "@/lib/faq";
import { loadSets } from "@/lib/questions.server";
import { ARTICLES } from "@/lib/articles";
import { faqJsonLd, pageMetadata, WEBSITE } from "@/lib/seo";
import { topicsWithPage } from "@/lib/topic-pages";

/*
  題名・説明・正規の URL（canonical。layout.tsx の metadataBase の頭に付く）・SNS のカード。
  og:url（SNS で共有されたときの正規の URL）も入れるため、ほかのページと同じ pageMetadata で作ります。
  題名は「共通テスト 情報Ⅰ 模試｜無料の模擬試験と練習問題｜スタディしけん」（後ろのサイト名は pageMetadata が付ける）。
  アプリの名前のあとに、検索されそうな言葉（無料・模擬試験・練習問題）を足しています。
  画像は、同じ場所の opengraph-image.tsx・twitter-image.tsx が自動で使われます（withImage は要らない）。
*/
export const metadata = pageMetadata({ title: `${APP_NAME}｜無料の模擬試験と練習問題`, description: APP_DESCRIPTION, path: "/" });

/** リンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** トップに出す、よく出る論点の数（重要度の上から） */
const TOP_TOPICS = 8;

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
        {/* sm:flex-wrap ＝ ボタンが横に入りきらないときは折り返す（2026-11-30 に「1問ずつ解く」を足して4つになったため） */}
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <LinkButton href="/mock" size="lg">
            模擬試験を解く
          </LinkButton>
          <LinkButton href="/practice" variant="secondary" size="lg">
            論点ごとに練習する
          </LinkButton>
          {/* 1問ずつ解いて、すぐに正解と解説を見る（/single。2026-11-30） */}
          <LinkButton href="/single" variant="secondary" size="lg">
            1問ずつ解く
          </LinkButton>
          <LinkButton href="/words" variant="secondary" size="lg">
            用語を覚える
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

      {/*
        用語・論点・記事への入口（内部リンク。検索から来た人が、ほかのページにも進めるように。2026-11-29 の SEO の対策）
      */}
      <section aria-labelledby="home-words" className="mb-10">
        <h2 id="home-words" className="mb-3 text-lg font-bold text-navy">
          用語を覚える
        </h2>
        <Card>
          <p className="text-sm">
            よく出る用語{WORDS.length}語を、カードと4択で覚えられます。覚えた用語は1日後・3日後・7日後に、覚えていない用語はすぐにまた出ます。
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/words/cards">カードで覚える</LinkButton>
            <LinkButton href="/words/quiz" variant="secondary">
              4択で確かめる
            </LinkButton>
            <LinkButton href="/words" variant="secondary">
              用語集を見る
            </LinkButton>
          </div>
        </Card>
      </section>

      <section aria-labelledby="home-topics" className="mb-10">
        <h2 id="home-topics" className="mb-3 text-lg font-bold text-navy">
          よく出る論点
        </h2>
        <Card>
          <ul className="list-disc space-y-1 pl-5 text-sm" data-testid="home-topics">
            {topicsWithPage()
              .filter((t) => t.rank !== null)
              .slice(0, TOP_TOPICS)
              .map((t) => (
                <li key={t.id}>
                  <Link href={`/topics/${t.id}`} className={LINK}>
                    {t.id} {t.name}
                  </Link>
                </li>
              ))}
          </ul>
          <p className="mt-3 text-sm">
            <Link href="/topics" className={LINK}>
              論点の一覧（{TOPICS.length}論点）を見る
            </Link>
          </p>
        </Card>
      </section>

      <section aria-labelledby="home-articles" className="mb-10">
        <h2 id="home-articles" className="mb-3 text-lg font-bold text-navy">
          解説記事
        </h2>
        <Card>
          <ul className="list-disc space-y-1 pl-5 text-sm" data-testid="home-articles">
            {ARTICLES.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className={LINK}>
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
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
