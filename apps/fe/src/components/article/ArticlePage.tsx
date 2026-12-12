/*
  ================================================================
  ArticlePage など：解説記事（/articles/<名前>）の共通の部品
  ================================================================
  記事ごとに見た目がばらばらにならないよう、枠・見出し・表・出典などを部品にしています。
  記事のファイル（src/app/articles/<名前>/page.tsx）は、これらを並べて本文を書くだけにします。

    ArticlePage    … 記事の外枠（パンくず・題名・公開日・目次・本文・出典・ほかの記事・構造化データ）
    ArticleSection … 記事の中の1つの章（h2 の見出しと本文）
    Bullets        … 箇条書き
    ArticleTable   … 表（スマホ幅では、行ごとのカード。2026-12-12 から）
    ArticleCta     … このサイトの模擬試験などへの案内の枠
    ArticleDailyQuestions … 本文の最後の「今日の1問」（配信した問題へのリンク。ArticlePage が出す）
    Ext            … 外のサイト（IPA など）へのリンク

  どれも、だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし）です。
  サーバーで HTML を作るので、検索エンジンは本文をそのまま読めます。

  ■ 記事に書いてよいこと（大事な決まり）
    - 試験の制度や数字は、IPA の公式資料で確かめたこと（docs/research/ の事実集）だけを書き、出典を載せる。
    - 問題プールの問題（content/questions/）の正解・解説は、記事に書かない。
      記事はログインなしでだれでも読めるので、書くと、無料の模擬試験の正解が解く前に見えてしまうためです
      （CLAUDE.md の「絶対に守るルール」1）。例題が必要なときは、記事専用の問題を新しく作ります。
*/

import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { recommendNext, stepHref } from "@study-shiken/roadmap/recommend";
import { NextSteps } from "@study-shiken/ui/NextSteps";
import { PromoSlot } from "@study-shiken/ui/PromoSlot";
import { analyzeTable, bodyCellClass, headCellClass, nodeText } from "@study-shiken/ui/table-layout";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { formatArticleDate, getArticle, splitRelatedArticles } from "@/lib/articles";
import { AUTHOR_TITLE, SITE_NAME, SITE_ORIGIN } from "@/lib/brand";
import { AUTHOR, ORGANIZATION, SITE_OG_IMAGE_PATH } from "@/lib/seo";
import { listLatestDeliveredSnsQuestions } from "@/lib/sns-explanations";
import { snsQuestionLabel } from "@/lib/sns-questions";
import { SUB_CATEGORY_LABELS, type SubCategory } from "@/types/question";

import { jstDate } from "../../../shared/date";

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
 * @param props.checked 出典を確かめた日（例：「2026年11月14日」）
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
  const url = `${SITE_ORIGIN}/articles/${article.slug}`;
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
    exam: "fe",
    tags: article.tags,
    exclude: [stepHref("fe", `/articles/${article.slug}`)],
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
    image: `${SITE_ORIGIN}${SITE_OG_IMAGE_PATH}`,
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
        </PageHeader>

        {/* max-sm:p-3 ＝ スマホでは本文の枠の内側の余白を 12px にする（画面の端の余白と重なって、1行に入る文字が少なくなるため。2026-12-12 に 20px から詰めた） */}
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

          {/*
            本文の最後に、配信した「今日の1問」へのリンクを並べる（2026-11-18 の SEO の更新：内部リンク）。
            記事の本文はビルドのときに作るが、配信した問題は日によって増えるので、この部分だけ <Suspense> で分け、
            見に来たときに作る（src/app/q/page.tsx と同じ考え方）。読み込み中は何も出さない。
            並べる問題の分野は、記事の一覧（src/lib/articles.ts の relatedSubCategories）に書いておく。
          */}
          <Suspense fallback={null}>
            <ArticleDailyQuestions subCategories={article.relatedSubCategories} />
          </Suspense>

          {/*
            この記事を書いた人（2026-11-23 の SEO の更新）。名前は出さず、肩書きだけ（開発者の決定）。
            くわしくは運営者のページ（/about）へ。構造化データの著者（AUTHOR）と同じ内容にする。
          */}
          <section aria-labelledby="article-author" className="rounded-md border border-line p-4 max-sm:p-3">
            <h2 id="article-author" className="mb-1 font-bold">
              この記事を書いた人
            </h2>
            <p className="text-sm">
              {SITE_NAME} 運営者（{AUTHOR_TITLE}）。
              <Link href="/about" className={LINK_CLASS}>
                運営者について
              </Link>
            </p>
          </section>

          {/* 出典。制度や数字の根拠を、読んだ人が自分で確かめられるようにする */}
          <section aria-labelledby="article-sources">
            <h2 id="article-sources" className="section-title mb-2">
              出典
            </h2>
            <p className="mb-2 text-sm text-sub">
              試験の制度や数字は、次の資料で確かめました（確認日：{checked}）。制度は変わることがあるので、受験の前に
              IPA の最新の案内を確認してください。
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
      <NextSteps steps={nextSteps} currentExam="fe" className="mt-8" />

      {/*
        差し込む枠（G-5。2026-12-06。docs/spec/17-growth.md 6章・packages/ui/src/PromoSlot.tsx）：本・勉強の道具の紹介（PR）を1つだけ。
        「次のステップ」の後・「関連する記事」の前に置く（記事を読み終えて、次の勉強を考えるところ。本文や目次のじゃまをしない）。
        候補は、この試験に合うもの（記事のタグ〈tags〉に合うものがあれば、それだけ）。どれを出すかは、開くたびにブラウザで決まる。
        記事にタグがなければ、試験に合う候補の全部から選ぶ。候補がなければ、何も出さず場所も取らない。
      */}
      <PromoSlot placement="article-end" exam="fe" tags={article.tags} className="mt-8" />

      {/*
        関連する記事への案内（2026-11-25 の SEO の更新）。関係の深い記事を先に出し、次に読む記事を見つけやすくする。
        どの記事とも分野が重ならない記事（情報セキュリティ）では、この欄は出さない。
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
 * 列の並べ方は、どのサイトの表とも同じ共通のルール（packages/ui/src/table-layout.ts。2026-12-03）で決めます。
 * 「100分」のような短い列は折り返さず・中央に、「試験時間」のような行の名前の列は折り返さず・左寄せにして、
 * 短い言葉が途中で折れたり、短い値がマスの左に寄ったりしないようにします。
 *
 * スマホの幅（640px 未満）では、表の代わりに「1行を1枚のカード」にして出します（2026-12-12。ほかの試験のサイトの記事と同じ形）。
 * 横にスクロールする表のままだと、列が細く（390px の画面で 66〜216px）、文を読むたびに横へ動かす手間もあったためです。
 * カードの見出しが行の見出し（1列め）、その下に、列の名前を小さく添えた中身を並べます。
 * PC では今までどおりの表です。どちらか片方だけを CSS で出すので、読み上げソフトにも見えている方だけが読まれます。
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
                項目名は中身の文の頭に小さく添える（dt も dd もインライン＝文の中の一部として並べる）。
                2行めからは項目名の下にも文が回り込むので、カードの幅いっぱいに文が並ぶ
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
      {/*
        PC：表。tabIndex={0} ＝ キーボードでもこの枠を選べるようにする（選んでから矢印キーで横にスクロールできる）。
        max-sm:hidden ＝ スマホでは隠す（上のカードを出すため）
      */}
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
 * @param props.href ボタンの行き先（例："/sets/mock-01"）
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

/** 記事の最後に並べる「今日の1問」の数 */
const DAILY_QUESTION_COUNT = 3;

/**
 * 本文の最後の「今日の1問」：配信した問題（今日の分まで）へのリンクを、新しい順に数件並べる。
 *
 * ■ なぜ付けるのか
 *   記事を読んだ人が、そのまま1問解いてみられるようにするため。検索エンジンにとっても、
 *   記事から問題ページへのリンクがあると、問題ページを見つけやすく、記事と問題のつながりも伝わる。
 * ■ リンクだけ（正解・解説は出さない）
 *   出すのは、番号・分野・難易度（snsQuestionLabel）だけ。解くのは問題ページで行う。
 *   まだ配信していない問題は並べない（これから投稿する問題を前もって見せないため。shared/sns.ts の deliveredSnsItems）。
 *
 * ■ 指定した分野の問題がまだ配信されていないとき
 *   分野を問わず、新しく配信したものを並べる（見出しも「最近の今日の1問」にする）。
 *   たとえば情報セキュリティの記事は、セキュリティの問題が配信されるまで、この部分が空になってしまう。
 *   記事から問題ページへのリンクを切らさないため（読んだ人が1問解けるように）、ほかの分野で埋める。
 *
 * @param props.subCategories 出す細かい分野。省略したときは、分野を問わず新しいものから
 */
async function ArticleDailyQuestions({ subCategories }: { subCategories?: readonly SubCategory[] }) {
  // ここから先は、見に来た人がいるときに動かす（ビルドのときの日付で決めると、次のビルドまで新しい問題が出ないため）
  await connection();
  const today = jstDate(new Date());
  const matched = subCategories ? listLatestDeliveredSnsQuestions(today, DAILY_QUESTION_COUNT, subCategories) : [];
  // 分野で選べた問題があればそれを、なければ（分野を指定していない記事も）分野を問わず新しいものを使う
  const byField = matched.length > 0;
  const questions = byField ? matched : listLatestDeliveredSnsQuestions(today, DAILY_QUESTION_COUNT);
  if (questions.length === 0) return null;

  // 分野で選べたときは「この分野の」、そうでないときは「最近の」（新しく配信した）問題だと、見出しで分かるようにする
  // 説明の文に出す分野は、記事に設定した分野ぜんぶではなく、「実際に並べた問題」の分野だけにする。
  // （たとえば「再帰」を設定していても、再帰の問題がまだ配信されていなければ、リストに再帰の問題はない。
  //   そのまま「…・再帰の問題です。」と書くと、説明とリストが食い違ってしまうため）
  // 並べる順は、記事に設定した subCategories の順（filter は元の配列の順を保つので、重複も出ない）。
  const fields = byField
    ? subCategories
        ?.filter((s) => matched.some((q) => q.body.subCategory === s))
        .map((s) => SUB_CATEGORY_LABELS[s])
        .join("・")
    : undefined;
  return (
    <section aria-labelledby="article-daily-questions" data-testid="article-daily-questions">
      <h2 id="article-daily-questions" className="section-title mb-2">
        {fields ? "この分野の今日の1問" : "最近の今日の1問"}
      </h2>
      <p className="mb-2 text-sm text-sub">
        {fields ? `${fields}の問題です。` : "X で毎朝配信している問題です。"}
        ログインなしで解けて、答えを選ぶと正解と解説が見られます。
      </p>
      <ul className="list-disc space-y-1 pl-6">
        {questions.map((q) => (
          <li key={q.id}>
            <Link href={`/q/${q.id}`} className={LINK_CLASS}>
              今日の1問 {snsQuestionLabel(q.body)}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm">
        <Link href="/q" className={LINK_CLASS}>
          今日の1問の一覧を見る
        </Link>
      </p>
    </section>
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
