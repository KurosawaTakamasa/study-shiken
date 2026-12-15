/*
  ================================================================
  ArticlePage など：解説記事（/articles/<名前>）の共通の部品（Python 3 実践試験。G検定のアプリの写し。2026-12-15 の PY-5）
  ================================================================
  G検定のアプリ（apps/gk/src/components/article/ArticlePage.tsx）と同じ部品を、このサイト用に直したものです。
  ほかのサイトと共有の部品（packages/cert-ui）には足さず、このアプリの中に置いています（共有の部品は別の担当も使うため）。

  ■ G検定の部品との違い
    - 題名の下の非公式の表示は「このサイトは Pythonエンジニア育成推進協会とは関係のない、個人の非公式な演習サイトです」
      （開発者の決定 Q2。src/lib/site.ts の UNOFFICIAL_NOTE）。検索から記事に直接来た人が、本文を読む前に気づけるようにするため
    - 出典の説明は「協会の公式のページ・Python の公式ドキュメント・PEP」
    - 最後の案内は、このサイトの模擬試験（本番と同じ 40問・75分）
    - 記事の中のコードを等幅のかたまりで出す ArticleCode を足した（中身は共有の部品 cert-ui の CodeBlockView。問題の画面と同じ見た目）
    - 「次のステップ」と PR の枠の試験は、道の図（packages/roadmap）の ID の "pyj"。まだ予定（planned）なので、
      公開（PY-6）で公開中（live）にするまでは、どちらも何も出さない（recommendNext は空、PR の候補もない）

  記事ごとに見た目がばらばらにならないよう、枠・見出し・表・出典などを部品にしています。
  記事のファイル（src/app/articles/<名前>/page.tsx）は、これらを並べて本文を書くだけにします。

    ArticlePage    … 記事の外枠（パンくず・題名・公開日・目次・本文・出典・ほかの記事・構造化データ）
    ArticleSection … 記事の中の1つの章（h2 の見出しと本文）
    Bullets        … 箇条書き
    ArticleTable   … 表（スマホの幅〈640px 未満〉では、1行を1枚のカードにする。2026-11-29）
    ArticleCta     … このサイトの模擬試験などへの案内の枠
    ArticleFaq     … よくある質問（画面と構造化データを同じ配列から作る）
    ArticleCode    … コードと、その実行の結果を、等幅のかたまりで出す（PY-5 で足した）
    Ext            … 外のサイト（Python の公式ドキュメントなど）へのリンク

  どれも、だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし）です。
  サーバーで HTML を作るので、検索エンジンは本文をそのまま読めます。

  ■ 記事に書いてよいこと（大事な決まり）
    - 試験の制度・数字は協会の公式のページ（pythonic-exam.com）、Python の言語と標準ライブラリは Python の公式ドキュメントと PEP で
      確かめたことだけを書き、出典と確認日を載せる（src/lib/sources.ts）。確かめられなかったことは書かないか、確かめられなかったと書く。
    - 公式の例題・市販の問題集・主教材（市販の本）の文・例・コードは載せない（例を出すときは、記事のために新しく作り、
      Python 3.14 で動かして出力を確かめる）。主教材は、書名と章・節の名前だけを使う。
    - 問題プールの問題（content/questions/）の正解・解説は、記事に書かない。
      記事はログインなしでだれでも読めるので、書くと、無料の模擬試験の正解が解く前に見えてしまうためです
      （CLAUDE.md の「絶対に守るルール」1）。例題が必要なときは、記事専用の問題を新しく作ります。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { recommendNext, stepHref } from "@study-shiken/roadmap/recommend";
import { NextSteps } from "@study-shiken/ui/NextSteps";
import { PromoSlot } from "@study-shiken/ui/PromoSlot";
import { analyzeTable, bodyCellClass, headCellClass, nodeText } from "@study-shiken/ui/table-layout";

import { CodeBlockView } from "@study-shiken/cert-ui/components/CodeBlockView";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { AUTHOR_TITLE, SITE_NAME } from "@study-shiken/cert-ui/site";
import { LinkButton } from "@study-shiken/ui/Button";
import { PageHeader } from "@study-shiken/ui/Card";

import { formatArticleDate, getArticle, splitRelatedArticles } from "@/lib/articles";
import { AUTHOR, ORGANIZATION } from "@/lib/seo";
import { SITE, UNOFFICIAL_NOTE } from "@/lib/site";

/**
 * 道の図（packages/roadmap の nodes.ts）での、この試験の ID。
 * Python 3 実践試験は、道の図の ID も回・API の ID も同じ "pyj"（G検定のような読みかえは要らない）。
 * 今は予定（planned）なので、「次のステップ」と PR の枠は何も出さない。公開（PY-6）で live にすると出るようになる。
 */
const ROADMAP_EXAM = "pyj";

/** 本文の中のリンクのクラス（下線つき。色だけでリンクだと伝えないため） */
const LINK_CLASS =
  "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** 目次の1行（章の id と見出し） */
export type TocItem = { id: string; title: string };

/** 出典の1行（資料の名前と URL） */
export type Source = { label: string; url: string };

/**
 * よくある質問（FAQ）の1問分。
 *
 * 画面に表示する答えと、検索エンジン向けの構造化データ（FAQPage）を同じ配列から作ることで、
 * 「画面の文と構造化データが食い違う」ことを防ぎます（Breadcrumbs.tsx と同じ考え方）。
 */
export type FaqItem = {
  /** 質問文（<h3> に出す） */
  question: string;
  /** 構造化データ（JSON-LD）に出すプレーンテキストの回答。answer を省略したときは画面にもこれが出る */
  answerText: string;
  /** 画面の中にリンクを入れたいときだけ指定する表示用の回答 */
  answer?: ReactNode;
};

/**
 * 記事の外枠。
 *
 * @param props.slug 記事の名前（src/lib/articles.ts の ARTICLES にあるもの）。題名・公開日などはここから読む
 * @param props.toc 目次（章の id と見出し。ArticleSection に渡す id と同じものを書く）
 * @param props.sources 出典（記事の末尾に並べる）
 * @param props.checked 出典を確かめた日（例：「2026年12月3日」）
 * @param props.children 本文（導入の文と ArticleSection を並べる）
 */
export function ArticlePage({
  slug,
  toc,
  sources,
  checked,
  children,
}: {
  slug: string;
  toc: TocItem[];
  sources: Source[];
  checked: string;
  children: ReactNode;
}) {
  const article = getArticle(slug);
  const url = `${SITE.siteOrigin}/articles/${article.slug}`;
  // この記事以外の記事を、関係の深い「関連する記事」と、それ以外の「ほかの記事」に分ける（決め方は splitRelatedArticles の説明）
  const { related, others } = splitRelatedArticles(slug);
  /*
    次のステップ（G-4。2026-12-06。docs/spec/17-growth.md 5-3）：記事の話題（tags）に合う練習の回・範囲の重なるほかの試験・
    この試験の「〜とは？」の記事から、最大3つ（packages/roadmap の recommendNext）。
    studied（もう勉強している試験）は渡さない。記事は、だれが見ても同じ HTML（静的・キャッシュ）にするので、人ごとのデータを使わないためです。
    今読んでいる記事そのもの（「〜とは？」の記事を読んでいるとき）は、exclude で外す。
  */
  const nextSteps = recommendNext({
    where: "article",
    exam: ROADMAP_EXAM,
    tags: article.tags,
    exclude: [stepHref(ROADMAP_EXAM, `/articles/${article.slug}`)],
  });

  /*
    構造化データ（src/components/JsonLd.tsx の説明を参照）。
    Article ＝ 「このページは記事で、題名・公開日・更新日はこれです」と検索エンジンに伝える。
    パンくず（トップ ＞ 解説記事 ＞ この記事）の構造化データは、共通の部品 Breadcrumbs が出す。
    著者（author）は記事の書き手（src/lib/seo.ts の AUTHOR。名前は出さず肩書きだけ。2026-11-23）、
    発行者（publisher）はこのサイトの運営者（ORGANIZATION。名前・URL・ロゴ）です。
    image は、SNS のカード（OGP）と同じ画像の「https:// から始まる完全な URL」です（2026-11-18 の SEO の更新）。
    Google は、記事の画像があると、検索結果やおすすめ（Discover）に記事を出しやすくなると案内しています。
  */
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    datePublished: article.published,
    dateModified: article.updated,
    inLanguage: "ja",
    mainEntityOfPage: url,
    image: `${SITE.siteOrigin}/opengraph-image`,
    author: AUTHOR,
    publisher: ORGANIZATION,
  };
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <JsonLd data={articleJsonLd} />

      {/* パンくず（今いる場所を、トップからの道のりで示す案内）と、その構造化データ（src/components/Breadcrumbs.tsx） */}
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "解説記事", href: "/articles" },
          { name: article.title, href: `/articles/${article.slug}` },
        ]}
      />

      {/* <article> ＝ 「ここからここまでが1本の記事」という意味の HTML の要素 */}
      <article>
        <PageHeader title={article.title}>
          {/* <time dateTime="..."> ＝ 日付を、機械にも読める形（2026-11-15）で伝える要素 */}
          <p className="text-sm text-sub">
            公開日：<time dateTime={article.published}>{formatArticleDate(article.published)}</time>
            {article.updated !== article.published && (
              <>
                　更新日：<time dateTime={article.updated}>{formatArticleDate(article.updated)}</time>
              </>
            )}
          </p>
          {/* 非公式の表示（開発者の決定 Q2）。検索から記事に直接来た人にも、本文より先に見えるように題名のすぐ下に置く */}
          <p className="mt-1 text-sm text-sub" data-testid="article-unofficial">
            {UNOFFICIAL_NOTE}
          </p>
        </PageHeader>

        {/* max-sm:p-3 ＝ スマホでは本文の枠の内側の余白を 12px にする（画面の端の余白と重なって、1行に入る文字が少なくなるため。2026-12-12 に 16px から詰めた） */}
        <div className="space-y-8 rounded-md border border-line bg-paper p-5 leading-relaxed max-sm:p-3 sm:p-8">
          {/* 目次。章の見出しへ、ページの中で移動できる（href="#id" ＝ 同じページの中の、その id の場所へ飛ぶ） */}
          <nav aria-labelledby="article-toc" className="rounded-md border border-line p-4 max-sm:p-3">
            <h2 id="article-toc" className="mb-2 font-bold">
              目次
            </h2>
            <ol className="list-decimal space-y-1 pl-6">
              {toc.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className={LINK_CLASS}>
                    {t.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {children}

          {/* 本文の最後に、このサイトの模擬試験への案内（記事を読んだ人が、そのまま解いてみられるように） */}
          <ArticleCta title="模擬試験で力を確かめる" href="/sets/pyj-mock-01" label="模擬試験 第1回を解く（登録なし）">
            本番と同じ40問・75分で、章ごとの問題数も公式の数どおりの模擬試験です。第1回と、各分野の練習の第1回は、登録しなくても解けます。
            全問に解説つきで、問題のコードは Python 3.14 で動かして確かめています。問題はこのサイトのオリジナルで、実際の試験問題ではありません。
          </ArticleCta>

          {/*
            この記事を書いた人。名前は出さず、肩書きだけ（2026-11-23 開発者の決定）。
            くわしくは入口のサイトの運営者のページへ。構造化データの著者（AUTHOR）と同じ内容にする。
          */}
          <section aria-labelledby="article-author" className="rounded-md border border-line p-4 max-sm:p-3">
            <h2 id="article-author" className="mb-1 font-bold">
              この記事を書いた人
            </h2>
            <p className="text-sm">
              {SITE_NAME} 運営者（{AUTHOR_TITLE}）。
              <a href={`${SITE.portalOrigin}/about`} className={LINK_CLASS}>
                運営者について
              </a>
            </p>
          </section>

          {/* 出典。制度や数字の根拠を、読んだ人が自分で確かめられるようにする */}
          <section aria-labelledby="article-sources">
            <h2 id="article-sources" className="section-title mb-2">
              出典
            </h2>
            <p className="mb-2 text-sm text-sub">
              試験の制度や数字は Pythonエンジニア育成推進協会の公式のページ、Python の言語と標準ライブラリは Python の公式ドキュメントと PEP で確かめました（確認日：{checked}）。
              試験の制度は変わることがあるので、受験の前に協会の最新の案内も確かめてください。
            </p>
            <ul className="list-disc space-y-1 pl-6 text-sm">
              {sources.map((s) => (
                <li key={s.url}>
                  <Ext href={s.url}>{s.label}</Ext>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </article>

      {/* 次のステップ（「関連する記事」の上。すすめるものがなければ何も出ない。packages/ui/src/NextSteps.tsx） */}
      <NextSteps steps={nextSteps} currentExam={ROADMAP_EXAM} className="mt-8" />

      {/*
        差し込む枠（G-5。2026-12-06。docs/spec/17-growth.md 6章・packages/ui/src/PromoSlot.tsx）：本・勉強の道具の紹介（PR）を1つだけ。
        「次のステップ」の後・「関連する記事」の前に置く（記事を読み終えて、次の勉強を考えるところ。本文や目次のじゃまをしない）。
        候補は、この試験に合うもの（記事のタグ〈tags〉に合うものがあれば、それだけ）。どれを出すかは、開くたびにブラウザで決まる。
        記事にタグがなければ、試験に合う候補の全部から選ぶ。候補がなければ、何も出さず場所も取らない。
      */}
      <PromoSlot placement="article-end" exam={ROADMAP_EXAM} tags={article.tags} className="mt-8" />

      {/*
        関連する記事への案内（2026-11-25 の SEO の更新）。関係の深い記事を先に出し、次に読む記事を見つけやすくする。
        どの記事とも分野が重ならない記事では、この欄は出さない。
      */}
      {related.length > 0 && (
        <section aria-labelledby="article-related" className="mt-8">
          <h2 id="article-related" className="section-title mb-2">
            関連する記事
          </h2>
          <ul className="list-disc space-y-1 pl-6">
            {related.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className={LINK_CLASS}>
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ほかの記事への案内（関連する記事に入らなかった残り。ARTICLES の順） */}
      {others.length > 0 && (
        <section aria-labelledby="article-others" className="mt-8">
          <h2 id="article-others" className="section-title mb-2">
            ほかの記事
          </h2>
          <ul className="list-disc space-y-1 pl-6">
            {others.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className={LINK_CLASS}>
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

/**
 * 記事の中の1つの章。
 *
 * @param props.id 章の id（目次のリンクの行き先。英小文字とハイフン）
 * @param props.title 章の見出し
 * @param props.children 章の本文
 */
export function ArticleSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    // scroll-mt-4 ＝ 目次から飛んできたとき、見出しが画面の上の端にくっつかないよう、少し余白を空ける
    <section aria-labelledby={id} className="scroll-mt-4">
      <h2 id={id} className="mb-3 border-b border-line pb-1 text-xl font-bold text-navy">
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

/**
 * 箇条書き。
 *
 * @param props.items 各項目
 */
export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1 pl-6">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/**
 * 表。
 * スマホ幅で表がはみ出すと、ページ全体が横に動いてしまうので、表の外側の枠（overflow-x-auto）の中だけで
 * 横にスクロールできるようにしています。
 *
 * @param props.caption 表の題（何の表かを、読み上げソフトにも伝える）
 * @param props.head 見出しの行
 * @param props.rows 中身の行（各行の1つ目は、行の見出しとして扱う）
 *
 * スマホの幅（640px 未満）では、表の代わりに「1行を1枚のカード」にして出します（2026-11-29）。
 * 3列・4列の表を 375px の幅に入れると、横にスクロールしないと読めず、見出しも「試験時／間」のように折れるためです。
 * カードの見出しが行の見出し（1列め）、その下に「列の名前｜中身」の組を並べます（解説の表 ExplanationView.tsx と同じ形）。
 * PC では今までどおりの表です。どちらか片方だけを CSS で出すので、読み上げソフトにも見えている方だけが読まれます。
 *
 * PC の表の列の並べ方は、どのサイトの表とも同じ共通のルール（packages/ui/src/table-layout.ts。2026-12-03）で決めます。
 * 「配点」「24%」のような短い列は折り返さず・中央に、「試験コード」のような行の名前の列は折り返さず・左寄せにして、
 * 「認定の有効／期間」のように短い言葉が途中で折れたり、「24%」がマスの左に寄ったりしないようにします。
 */
export function ArticleTable({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  // マスには <Link> なども入るので、字数を数えるために、まず文字だけを取り出す（nodeText）
  const textRows = rows.map((row) => row.map(nodeText));
  const layout = analyzeTable(head, textRows);
  return (
    <>
      {/* スマホ：行ごとのカード（sm:hidden ＝ 640px 以上では隠す） */}
      <div className="sm:hidden" role="group" aria-label={caption}>
        <p className="mb-1 text-sm font-bold">{caption}</p>
        <ul className="space-y-2">
          {rows.map((row, i) => (
            <li key={i} className="rounded-md border border-line p-2.5 text-sm">
              <p className="mb-1 font-bold">{row[0]}</p>
              {/*
                2列の表（「項目｜内容」など）は、列の名前を出さずに中身だけ（毎回「内容」と出ても読む手間が増えるだけのため）。
                3列以上は dl ＝ 「項目名（dt）と中身（dd）」の組の一覧にする。
                項目名は中身の文の頭に小さく添える（dt も dd もインライン）。2026-12-12 までは「項目名の列｜中身の列」の2列の格子で、
                項目名の列の幅だけ中身が細くなり、項目名が長い表では、390px の画面で中身の幅が 77px しかなかった（AIB の記事）
              */}
              {row.length === 2 ? (
                <p>{row[1]}</p>
              ) : (
                <dl className="space-y-1">
                  {row.slice(1).map((cell, j) => (
                    <div key={j}>
                      <dt className="mr-1.5 inline text-xs text-sub">{head[j + 1]}</dt>
                      <dd className="inline">{cell}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          ))}
        </ul>
      </div>
      {/* PC：表。tabIndex={0} ＝ キーボードでもこの枠を選べるようにする（選んでから矢印キーで横にスクロールできる） */}
      <div className="overflow-x-auto max-sm:hidden" tabIndex={0} role="group" aria-label={caption}>
        <table className="w-full min-w-[28rem] border-collapse text-sm">
          <caption className="mb-1 text-left font-bold">{caption}</caption>
          <thead>
            <tr>
              {head.map((h, i) => (
                // scope="col" ＝ 「この見出しは、下の列の見出しです」という印
                <th key={h} scope="col" className={`border border-line bg-[#f3f6fb] px-3 py-2 ${headCellClass(layout, i, h)}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) =>
                  j === 0 ? (
                    // scope="row" ＝ 「この見出しは、右の行の見出しです」という印
                    <th key={j} scope="row" className={`border border-line px-3 py-2 font-bold ${bodyCellClass(layout, j, textRows[i][j])}`}>
                      {cell}
                    </th>
                  ) : (
                    <td key={j} className={`border border-line px-3 py-2 ${bodyCellClass(layout, j, textRows[i][j])}`}>
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * このサイトの模擬試験・練習への案内の枠。
 *
 * @param props.title 案内の見出し
 * @param props.children 説明の文
 * @param props.href ボタンの行き先（例："/sets/aib-mock-01"）
 * @param props.label ボタンの文字
 */
export function ArticleCta({
  title,
  children,
  href,
  label,
}: {
  title: string;
  children: ReactNode;
  href: string;
  label: string;
}) {
  return (
    // max-sm:p-3 ＝ スマホでは内側の余白を詰める（本文の枠の中の枠なので、余白が重なって文の幅が狭くなるため。2026-12-12）
    <aside className="rounded-lg border-2 border-navy/40 bg-[#f3f6fb] p-4 max-sm:p-3">
      <p className="font-bold text-navy">{title}</p>
      <div className="mt-1 text-sm">{children}</div>
      <LinkButton href={href} variant="primary" className="mt-3 w-full sm:w-auto">
        {label}
      </LinkButton>
    </aside>
  );
}

/**
 * よくある質問（FAQ）の並びと、検索エンジン向けの構造化データ（FAQPage）。
 * 画面に出す <h3>・<p> と、JSON-LD の Question・Answer を同じ items から作ります。
 *
 * @param props.items 質問と回答の配列
 */
export function ArticleFaq({ items }: { items: readonly FaqItem[] }) {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answerText,
      },
    })),
  };

  return (
    <>
      <JsonLd data={faqJsonLd} />
      {items.map((item) => (
        <div key={item.question} className="space-y-2">
          <h3 className="font-bold">{item.question}</h3>
          <p>{item.answer ?? item.answerText}</p>
        </div>
      ))}
    </>
  );
}

/**
 * 記事の中のコードと、その実行の結果を、等幅のかたまりで出す（2026-12-15 の PY-5）。
 *
 * 見た目は、問題の画面のコードと同じ共有の部品 CodeBlockView（packages/cert-ui）を使います。
 * 等幅の文字・折り返さない・かたまりの中だけ横にスクロール、なので、スマホでもページ全体がはみ出しません。
 * 記事のコードは、記事のために新しく書いたものだけです（主教材や公式の例題のコードは写さない）。
 * 出力（output）は、Python 3.14 で実際に動かして確かめたものを、そのまま書きます。
 *
 * @param props.code Python のコード（またはコマンド）
 * @param props.caption コードの説明（かたまりの上に小さく出る。読み上げソフトにも伝わる）
 * @param props.output 実行の結果（省略すると出さない）
 * @param props.lang コードの言語（省略すると python。コマンドの例は text）
 */
export function ArticleCode({
  code,
  caption,
  output,
  lang = "python",
}: {
  code: string;
  caption: string;
  output?: string;
  lang?: "python" | "text";
}) {
  return (
    <div className="space-y-2">
      <CodeBlockView code={{ lang, text: code, caption }} />
      {output !== undefined && <CodeBlockView code={{ lang: "text", text: output, caption: "実行の結果（Python 3.14）" }} />}
    </div>
  );
}

/**
 * 外のサイトへのリンク（新しいタブで開く）。
 * rel="noopener noreferrer" ＝ 開いた先のページから、このサイトのタブを操作されないようにするための指定です
 * （新しいタブで開くリンクに付ける、セキュリティ上の決まり）。
 *
 * @param props.href リンク先の URL
 * @param props.children リンクの文字
 */
export function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
      {children}
      <span className="text-xs">（新しいタブで開きます）</span>
    </a>
  );
}
