/*
  ================================================================
  /words：用語の一覧（用語集）と、覚える画面への入口
  ================================================================
  共通テスト「情報Ⅰ」でよく使う用語を、指導要領の4つの分野 → 論点（重要度の順）の順に並べます。
  用語の名前から、その用語のページ（/words/<slug>）へ、論点の名前から論点のページ（/topics/<ID>）へ進めます。
  上には「カードで覚える」「4択で確かめる」への入口を置きます。

  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
  ビルドのときに1回だけ作られる静的なページになり、検索エンジンも中身をそのまま読めます。
  構造化データは用語集（DefinedTermSet。src/lib/seo.ts）です。
*/

import Link from "next/link";

import { AREAS, findTopic } from "@study-shiken/joho1-core/topics";
import { WORDS, WORDS_CHECKED, wordArea, type Word } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { definedTermSetJsonLd, pageMetadata, TERM_SET_NAME } from "@/lib/seo";
import { hasTopicPage } from "@/lib/topic-pages";

export const metadata = pageMetadata({
  title: "情報Ⅰの用語集（意味・例・覚え方）",
  description: `共通テスト「情報Ⅰ」でよく出る用語${WORDS.length}語の意味と例を、論点の重要度の順にまとめました。カードと4択で、間をあけてくり返して覚えられます。登録なし・無料。`,
  path: "/words",
  withImage: true,
});

/** リンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 用語を主な論点ごとにまとめる（並びは WORDS の順＝重要度の順のまま）。
 *
 * @param words 用語の並び
 * @returns 論点の ID と、その論点の用語の組の並び
 */
function groupByTopic(words: readonly Word[]): { topic: string; words: Word[] }[] {
  const groups: { topic: string; words: Word[] }[] = [];
  for (const w of words) {
    const t = w.topics[0] ?? "";
    const g = groups.find((x) => x.topic === t);
    if (g) g.words.push(w);
    else groups.push({ topic: t, words: [w] });
  }
  return groups;
}

/** 用語の一覧のページ */
export default function WordsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "用語集", href: "/words" }]} />
      <PageHeader
        title={TERM_SET_NAME}
        description={`よく出る用語${WORDS.length}語を、論点の重要度の順に並べました。意味は文部科学省の教員研修用教材などの公的な資料で確かめています。`}
      >
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <LinkButton href="/words/cards" size="lg" className="min-h-14">
            カードで覚える
          </LinkButton>
          <LinkButton href="/words/quiz" variant="secondary" size="lg" className="min-h-14">
            4択で確かめる
          </LinkButton>
        </div>
        <p className="mt-3 text-sm text-sub">
          「覚えた」用語は1日後・3日後・7日後に、「まだ」の用語はすぐにまた出ます。覚えた記録は、この端末のブラウザの中だけに残ります（登録は要りません）。
        </p>
      </PageHeader>

      {/* 分野への目次（長いページなので、すぐに飛べるように） */}
      <nav aria-label="分野" className="mb-8">
        <ul className="flex flex-wrap gap-2">
          {AREAS.map((a) => (
            <li key={a.id}>
              <a href={`#area-${a.id}`} className="inline-flex min-h-11 items-center rounded-md border border-line bg-paper px-3 text-sm font-bold text-navy hover:border-navy">
                ({a.id}) {a.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-10" data-testid="word-list">
        {AREAS.map((a) => {
          const groups = groupByTopic(WORDS.filter((w) => wordArea(w) === a.id));
          return (
            <section key={a.id} aria-labelledby={`area-${a.id}`} className="scroll-mt-4">
              <h2 id={`area-${a.id}`} className="mb-3 text-xl font-bold text-navy">
                ({a.id}) {a.name}
              </h2>
              <div className="space-y-4">
                {groups.map((g) => (
                  <Card key={g.topic}>
                    <h3 className="mb-2 font-bold">
                      {hasTopicPage(g.topic) ? (
                        <Link href={`/topics/${g.topic}`} className={LINK}>
                          {g.topic} {findTopic(g.topic)?.name}
                        </Link>
                      ) : (
                        `${g.topic} ${findTopic(g.topic)?.name ?? ""}`
                      )}
                    </h3>
                    <dl className="space-y-3">
                      {g.words.map((w) => (
                        <div key={w.slug}>
                          <dt>
                            <Link href={`/words/${w.slug}`} className={`${LINK} font-bold`}>
                              {w.term}
                            </Link>
                            <span className="ml-2 text-xs text-sub">{w.reading}</span>
                          </dt>
                          <dd className="mt-0.5 text-sm">{w.meaning}</dd>
                        </div>
                      ))}
                    </dl>
                  </Card>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <p className="mt-8 text-xs text-sub">
        用語の意味は、文部科学省「高等学校情報科『情報Ⅰ』教員研修用教材」・学習指導要領・大学入試センターの資料などで中身を確かめ、このサイトの言葉で短く書いたものです（確認日：{WORDS_CHECKED}）。出典は、それぞれの用語のページにあります。
      </p>

      <JsonLd data={definedTermSetJsonLd(WORDS)} />
    </main>
  );
}
