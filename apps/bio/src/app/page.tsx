/*
  ================================================================
  トップページ（/）：共通テスト「生物基礎」の概要・回の一覧・よくある質問
  ================================================================
  試験の事実は、大学入試センターの公式の資料で確かめたものだけを、出典と確認日つきで出します（src/lib/exam-facts.ts）。
  「3大問・各 A・B」のような問題の形は、公式の決まりではなく、これまでの出題の傾向なので、分けて書きます。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import Link from "next/link";

import { FIELDS } from "@study-shiken/bio-core/fields";
import { TERMS, termsOfField } from "@study-shiken/bio-core/terms";
import { MOCK_MINUTES, MOCK_TOTAL_POINTS } from "@study-shiken/bio-core/sets";

import { JsonLd } from "@/components/JsonLd";
import { SetList } from "@/components/sets/SetList";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { ARTICLES } from "@/lib/articles";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
import { EXAM_FACTS, FACT_SOURCES, FACTS_CHECKED } from "@/lib/exam-facts";
import { FAQ } from "@/lib/faq";
import { loadSets } from "@/lib/questions.server";
import { faqJsonLd, pageMetadata, WEBSITE } from "@/lib/seo";
import { chapterPath } from "@/lib/words";

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK_CLASS = "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/*
  トップの題名・説明・正規の URL・SNS のカード（src/lib/seo.ts の pageMetadata）。
  題名は title.absolute（layout.tsx の「｜高校生物 演習」を後ろに付けない書き方）で、
  検索されそうな言葉（生物基礎・無料・共通テスト・模擬試験）を前に置き、アプリの名前を後ろに置く（全角で約30字）。
*/
const HOME_TITLE = `生物基礎の無料問題・共通テスト模擬試験｜${APP_NAME}`;
export const metadata = { ...pageMetadata({ title: HOME_TITLE, description: APP_DESCRIPTION, path: "/" }), title: { absolute: HOME_TITLE } };

/** トップページ */
export default function Home() {
  const sets = loadSets();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <PageHeader
        title={APP_NAME}
        description="高校生物（生物基礎）の問題を、共通テストの形の模擬試験と、授業の章ごとの練習で解けます。登録なしで、すべて無料です。"
      >
        {/* sm:flex-wrap ＝ ボタンが横に入りきらないときは折り返す（2026-11-30 に「1問ずつ解く」を足して4つになったため） */}
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <LinkButton href="/mock" size="lg">
            模擬試験を解く
          </LinkButton>
          <LinkButton href="/practice" variant="secondary" size="lg">
            章別に練習する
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

      {/*
        用語と記事への入口（2026-11-29）。章ごとの用語の一覧へのリンクは、検索エンジンが用語のページをたどれるようにするためでもある（内部リンク）。
      */}
      <section aria-labelledby="home-words" className="mb-10">
        <h2 id="home-words" className="mb-3 text-lg font-bold text-navy">
          用語を覚える（{TERMS.length}語）
        </h2>
        <Card>
          <p>授業の章ごとの用語を、カードと4択クイズで覚えられます。覚えていない用語ほど早く、覚えた用語は間をあけて、また出てきます。</p>
          <ul className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-2" data-testid="home-word-chapters">
            {FIELDS.map((f) => (
              <li key={f.id}>
                <Link href={chapterPath(f.id)} className={`${LINK_CLASS} inline-flex min-h-11 items-center`}>
                  第{f.id}章 {f.name}の用語（{termsOfField(f.id).length}語）
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <LinkButton href="/words/cards">カードで覚える</LinkButton>
            <LinkButton href="/words/quiz" variant="secondary">
              4択クイズで確かめる
            </LinkButton>
          </div>
        </Card>
      </section>

      <section aria-labelledby="home-articles" className="mb-10">
        <h2 id="home-articles" className="mb-3 text-lg font-bold text-navy">
          解説記事
        </h2>
        <Card>
          <ul className="space-y-2" data-testid="home-articles">
            {ARTICLES.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className={LINK_CLASS}>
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
