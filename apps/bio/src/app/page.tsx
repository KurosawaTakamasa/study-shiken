/*
  ================================================================
  トップページ（/）：共通テスト「生物基礎」の概要・回の一覧・よくある質問
  ================================================================
  試験の事実は、大学入試センターの公式の資料で確かめたものだけを、出典と確認日つきで出します（src/lib/exam-facts.ts）。
  「3大問・各 A・B」のような問題の形は、公式の決まりではなく、これまでの出題の傾向なので、分けて書きます。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。

  ■ 出題の入口をタブにする（2026-12-01 開発者の決定。参考：過去問道場の「試験回を指定／分野を指定／模擬試験形式」のタブ）
    前は「模擬試験・章別の練習・1問ずつ・用語」のボタンが横に並ぶだけでした。どれを選べばよいか分かりやすいよう、
    「模擬試験」「章別の練習」「1問ずつ」をタブ（共通の部品 packages/ui/src/Tabs.tsx）にして、
    各パネルに、短い説明・回の一覧の一部（模擬試験は最初の数件、章別の練習は各章の第1回）・その一覧のページへの大きなボタンを置きます。
    用語は「解く」ではなく「覚える」ためのものなので、タブにはせず、下の「用語を覚える」の節から入ります。
    Tabs は "use client"（押したタブを覚える）の部品ですが、パネルの中身はこのサーバーの部品で作って渡します。
    Tabs はすべてのパネルを HTML に入れる（選んでいないものは hidden）ので、検索エンジンはどのパネルのリンクも読めます。
    一覧のページ（/mock・/practice・/single）の URL は変えていません。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { FIELDS } from "@study-shiken/bio-core/fields";
import { TERMS, termsOfField } from "@study-shiken/bio-core/terms";
import { MOCK_MINUTES, MOCK_TOTAL_POINTS } from "@study-shiken/bio-core/sets";
import { Tabs } from "@study-shiken/ui/Tabs";

import { HomeRecordPanel } from "@/components/HomeRecordPanel";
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

/** 模擬試験のパネルに出す、回の一覧の最初の件数（全部は、一覧のページで見る。トップが長くなりすぎないように） */
const PREVIEW_SETS = 4;

/**
 * タブのパネル1つ分の中身（短い説明・回の一覧の最初の数件・一覧のページへの大きなボタン）。
 *
 * @param props.description パネルの上に出す短い説明
 * @param props.children 回の一覧などのリンク
 * @param props.href 一覧のページ（大きなボタンの行き先）
 * @param props.button 大きなボタンの文字
 */
function EntryPanel({ description, children, href, button }: { description: string; children: ReactNode; href: string; button: string }) {
  return (
    <div className="space-y-4">
      <p className="leading-relaxed">{description}</p>
      {children}
      {/* 一覧のページへの大きなボタン。スマホでは親指で押しやすいよう幅いっぱいにする（max-sm:w-full） */}
      <LinkButton href={href} size="lg" className="max-sm:w-full">
        {button}
      </LinkButton>
    </div>
  );
}

/** トップページ */
export default function Home() {
  const sets = loadSets();
  const mocks = sets.filter((s) => s.mode === "mock");
  // 章別の練習のパネルに出す、各章の最初の回（回がまだない章は出さない）
  const firstOfChapters = FIELDS.flatMap((f) => sets.find((s) => s.mode === "chapter" && s.chapter === f.id) ?? []);
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      {/*
        見出し（h1）に試験名とテーマ名を入れる（2026-12-01 の SEO の点検）。
        検索エンジンは h1 を「このページが何のページか」の手がかりにするので、アプリの名前だけでなく
        「共通テスト 生物基礎」「無料の模擬試験・問題」の言葉を入れる。見た目を短く保つため、試験名の行だけ小さくする。
      */}
      {/* トップのいちばん上の枠（ヒーロー）。白からごく薄い紺へ変わる枠に、大きめの見出し（packages/ui/src/Card.tsx の PageHeader。2026-12-05 docs/design/brand.md） */}
      {/*
        home-top ＝ ヒーローと「あなたの欄」を包む箱。ブラウザに記録がある人には、欄をヒーローより上に出し、
        ヒーローは題名と memberLead の一文だけにする（札・ボタン・注記は出さない。packages/ui/src/mobile.css の 7章。2026-12-06）
      */}
      <div className="home-top">
        <PageHeader
          variant="hero"
          art="bio"
          memberLead="共通テスト「生物基礎」の対策を、続けていきましょう。"
          title={
            <>
              <span className="block text-sm font-normal text-sub">共通テスト「生物基礎」の無料の模擬試験・問題集</span>
              {APP_NAME}
            </>
          }
          description="高校生物（生物基礎）の問題を、共通テストの形の模擬試験と、授業の章ごとの練習で解けます。すべて無料です。"
        >
          {/*
            主なボタンは、模擬試験の第1回のページへ直接つなぐ（2026-12-01 の UI の点検。fe のトップが見本）。
            一覧のページを1つ通らずに解き始められるようにするためです。一覧へは2番めのリンクにする。
            スマホ幅では縦に並べ（flex-col）、640px 以上で横に並べる（sm:flex-row）。
          */}
          <div className="mb-3 flex flex-col gap-3 sm:flex-row">
            <LinkButton href={mocks[0] ? `/sets/${mocks[0].id}` : "/mock"} size="lg" data-testid="home-first-mock">
              模擬試験 第1回を解く（登録なし）
            </LinkButton>
            <LinkButton href="/mock" variant="secondary" size="lg">
              模擬試験の一覧を見る
            </LinkButton>
          </div>
          {/*
            「登録しなくても解ける」の案内は、上のボタンの「（登録なし）」の1か所だけにする（2026-12-06 開発者の決定。
            前は説明の文・ボタン・この注記のいくつかに同じ案内が重なっていた。基本情報のトップと同じ直し）
          */}
          <p className="text-sm text-sub">
            解いた結果は、この端末（ブラウザ）の中にだけ記録されます。
          </p>
        </PageHeader>

        {/*
          あなたの欄（記録があれば「次の回を解く」と最近の結果、なければはじめての人向けの案内）。
          記録はこの端末のブラウザの中にしかないので、ブラウザで読む部品（src/components/HomeRecordPanel.tsx）。
          渡すのは、だれが見ても同じ回の ID と名前だけ。
        */}
        <HomeRecordPanel mocks={mocks.map((m) => ({ id: m.id, title: m.title }))} />
      </div>

      {/* 出題の入口（タブ）。ファイルの先頭の説明を参照 */}
      <section aria-labelledby="home-start" className="mb-10" data-testid="home-entry">
        <h2 id="home-start" className="section-title mb-3">
          問題を解く
        </h2>
        <Card>
          <Tabs
            label="出題の入口"
            items={[
              {
                id: "mock",
                label: "模擬試験",
                content: (
                  <EntryPanel
                    description={`共通テストの「生物基礎」と同じ形（3大問・各 A・B、${MOCK_TOTAL_POINTS}点満点）で、${MOCK_MINUTES}分を目安に解きます。終わると、分野別の正答率と全問の解説が出ます。`}
                    href="/mock"
                    button="模擬試験の一覧へ"
                  >
                    <SetList sets={mocks.slice(0, PREVIEW_SETS)} testId="home-tab-mock-sets" scroll />
                  </EntryPanel>
                ),
              },
              {
                id: "practice",
                label: "章別の練習",
                content: (
                  <EntryPanel
                    description="授業の第1章〜第6章ごとに、時間の制限なしで解けます。定期テストの前の復習にも使えます。"
                    href="/practice"
                    button="章別の練習の一覧へ"
                  >
                    {/*
                      各章の第1回を1件ずつ（6章なら6件）。回の名前は「第1章 生物の特徴 練習 第1回」の形なので、どの章の回かが分かる。
                      前は並びの最初の4件を出していたが、それだとすべて第1章の回になり、ほかの章があることが伝わらないため（2026-12-01 開発者の決定）。
                    */}
                    <SetList sets={firstOfChapters} testId="home-tab-practice-sets" scroll />
                  </EntryPanel>
                ),
              },
              {
                id: "single",
                label: "1問ずつ",
                content: (
                  <EntryPanel
                    description="分野（章）を選んで、1問ずつ解きます。1問解くごとに、すぐに正解と解説を確かめられます。前に間違えた問題だけを解き直すこともできます。"
                    href="/single"
                    button="1問ずつ解く"
                  >
                    {/* 分野1つだけで始めるリンク（/single?field=3 など。1問ずつの画面で、その分野だけを選んだ状態で開く） */}
                    <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2" data-testid="home-tab-single-fields">
                      {FIELDS.map((f) => (
                        <li key={f.id}>
                          <Link href={`/single?field=${f.id}`} className={`${LINK_CLASS} inline-flex min-h-11 items-center`}>
                            第{f.id}章 {f.name}を1問ずつ
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </EntryPanel>
                ),
              },
            ]}
          />
        </Card>
      </section>

      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="section-title mb-3">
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
        <h2 id="home-mock" className="section-title mb-3">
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
        <h2 id="home-sets" className="section-title mb-3">
          回の一覧
        </h2>
        <SetList sets={sets} testId="home-sets" />
      </section>

      {/*
        用語と記事への入口（2026-11-29）。章ごとの用語の一覧へのリンクは、検索エンジンが用語のページをたどれるようにするためでもある（内部リンク）。
      */}
      <section aria-labelledby="home-words" className="mb-10">
        <h2 id="home-words" className="section-title mb-3">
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
        <h2 id="home-articles" className="section-title mb-3">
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
        <h2 id="home-faq" className="section-title mb-3">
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
