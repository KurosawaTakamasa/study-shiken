/*
  ================================================================
  入口のトップページ（study-shiken.com/）
  ================================================================
  サイトの名前と一言の説明、試験を選ぶカード、お知らせを並べます（docs/spec/10-multi-exam.md の MX-5）。

    ・試験のカードは src/lib/exams.ts の EXAMS から作る。公開中の試験だけアプリへリンクし、
      準備中の試験には「準備中」の印を出す（色だけでなく文字で）。
    ・お知らせは src/lib/news.ts の NEWS から作る。
    ・2026-11-29 の SEO の対策で、このサイトの特長・2つの試験の比べ方・解説記事へのリンク・よくある質問を足した
      （本文は src/lib/home-content.ts。理由もそこに書いた）。構造化データに、試験の一覧（ItemList）とよくある質問（FAQPage）も足した。

  だれが見ても同じ内容なので、ビルドのときに HTML を作る静的なページです。
*/

import { JsonLd } from "@/components/JsonLd";
import { buttonClass } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";
import { EXAMS, examHref, statusLabel, type ExamEntry } from "@/lib/exams";
import { formatNewsDate, NEWS } from "@/lib/news";
import { ARTICLE_LINKS, COMPARE_HEAD, COMPARE_ROWS, COMPARE_TITLE, FAQ, FEATURES } from "@/lib/home-content";
import { faqJsonLd, ORGANIZATION, publicPage } from "@/lib/seo";

// 題名は layout.tsx の既定の題名、説明・正規の URL・SNS のカードはここで（src/lib/seo.ts）
export const metadata = publicPage("/", null, TAGLINE);

/**
 * 構造化データ。WebSite ＝「このサイトの名前と URL」、Organization ＝「このサイトの運営者」。
 * "@context" は「schema.org の言葉で書いています」という印。
 */
const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  // @id ＝ このデータを、ほかの構造化データから指すための名前（運営者の Organization の "#organization" と同じ書き方）
  "@id": `${SITE_ORIGIN}/#website`,
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  inLanguage: "ja",
  description: TAGLINE,
  publisher: { "@id": ORGANIZATION["@id"] },
};
const ORGANIZATION_JSON_LD = { "@context": "https://schema.org", ...ORGANIZATION };

/**
 * 構造化データ「試験の一覧」（ItemList）。公開中の試験のサイトを、カードと同じ順に並べる。
 * 検索エンジンに「このページは、これらのサイトへの入口です」と伝えるため。
 */
const EXAM_LIST_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "スタディしけんで解ける試験",
  itemListElement: EXAMS.filter((e) => examHref(e) !== null).map((e, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: `${e.name}の模擬試験・練習問題`,
    url: e.url,
  })),
};

/** 記事のリンクの見た目（下線つき。マウスを乗せると下線を消す） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/**
 * 空白で区切った語ごとに、途中で折り返さないように並べる（ボタンの文字用）。
 * 日本語は、ブラウザがどの文字の間でも折り返してよいと考えるため、
 * スマホの細い画面では「AWS 認定 AI プラク／ティショナーの演習へ」のように、語の途中で折れてしまいます。
 * 語を1つずつ white-space: nowrap（折り返さない）の箱に入れ、折り返しを空白の位置だけにします。
 *
 * @param props.text 表示する文字（空白で語を区切る）
 * @returns 語ごとの <span> を空白でつないだもの
 */
function NoBreakWords({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <span className="whitespace-nowrap">{w}</span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}

/**
 * 試験のカード1枚。
 * 公開中ならカードの下にアプリへのボタンを出し、準備中なら印だけ出す（リンクは出さない）。
 *
 * @param props.exam 試験の情報
 */
function ExamCard({ exam }: { exam: ExamEntry }) {
  const href = examHref(exam);
  const open = href !== null;
  return (
    <Card as="article" className="flex h-full flex-col" data-testid={`exam-${exam.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-lg font-bold text-navy">{exam.name}</h3>
        {/* 状態の印。色（緑・灰色）だけでなく、記号と文字でも伝える */}
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold ${
            open ? "border-ok text-ok" : "border-sub text-sub"
          }`}
          data-testid="exam-status"
        >
          <span aria-hidden="true">{open ? "● " : "○ "}</span>
          {statusLabel(exam.status)}
        </span>
      </div>
      <p className="mt-1 text-sm text-sub">{exam.sub}</p>
      <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm">
        {exam.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {open ? (
        // 別のサイト（サブドメイン）へ移るので、Next.js の Link ではなく、ふつうの <a> を使う。
        <a href={href} className={buttonClass("primary", "md", "mt-4 w-full")}>
          <NoBreakWords text={`${exam.name}の演習へ`} />
        </a>
      ) : (
        <p className="mt-4 text-sm text-sub">公開まで、もうしばらくお待ちください。</p>
      )}
    </Card>
  );
}

/**
 * 2つの試験の比べ方を、スマホ用に「試験ごとのカード」の形で出す（スマホの幅だけ。PC では表を出す）。
 * 表（COMPARE_HEAD・COMPARE_ROWS）の列を、試験ごとに縦に並べ直したものです。
 * <dl> ＝ 「項目名（dt）と中身（dd）」の組を並べる HTML の要素。読み上げソフトにも組として伝わります。
 *
 * sm:hidden で PC では隠すので、PC の見た目は変わりません。
 * 表と同じ内容が HTML に2回入りますが、どちらか一方は display: none で、画面にも読み上げにも1つしか出ません。
 */
function CompareCards() {
  // COMPARE_HEAD の1つめは空（行の見出しの列）なので、2つめ・3つめが試験の名前
  const exams = COMPARE_HEAD.slice(1).map((name, col) => ({ name, col: col + 1 }));
  return (
    <div className="space-y-4 sm:hidden" data-testid="compare-cards">
      {exams.map((exam) => (
        <section key={exam.name} aria-label={exam.name} className="rounded-md border border-line">
          <h3 className="rounded-t-md bg-bg px-3 py-2 font-bold text-navy">{exam.name}</h3>
          <dl className="divide-y divide-line text-sm">
            {COMPARE_ROWS.map((row) => (
              <div key={row[0]} className="px-3 py-2">
                <dt className="text-xs font-bold text-sub">{row[0]}</dt>
                <dd className="mt-0.5">{row[exam.col]}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** トップページ */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <JsonLd data={WEBSITE_JSON_LD} />
      <JsonLd data={ORGANIZATION_JSON_LD} />
      <JsonLd data={EXAM_LIST_JSON_LD} />
      <JsonLd data={faqJsonLd(FAQ)} />
      <PageHeader title={SITE_NAME} description={TAGLINE} />

      <section aria-labelledby="home-exams" className="mb-10">
        <h2 id="home-exams" className="mb-3 text-lg font-bold text-navy">
          試験を選ぶ
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {EXAMS.map((e) => (
            <li key={e.id}>
              <ExamCard exam={e} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-features" className="mb-10">
        <h2 id="home-features" className="mb-3 text-lg font-bold text-navy">
          スタディしけんの特長
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <Card className="h-full">
                <h3 className="font-bold text-navy">
                  <span aria-hidden="true">✓ </span>
                  {f.title}
                </h3>
                <p className="mt-1 text-sm">{f.text}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-compare" className="mb-10">
        <h2 id="home-compare" className="mb-3 text-lg font-bold text-navy">
          {COMPARE_TITLE}
        </h2>
        <Card>
          {/*
            スマホ（640px 未満）では、表のかわりに試験ごとのカードの形で出す（CompareCards）。
            表のままだと、3つめの列が画面の外に出て横に動かさないと読めず、
            列の幅も狭くなって「合格の条／件」のように見出しが言葉の途中で折れていたため（2026-11-29）。
            中身は同じ COMPARE_ROWS から作るので、表とカードで内容がずれることはない。
          */}
          <CompareCards />
          {/* PC：表。表が画面の幅より広いときは、表の中だけ横に動かせる（ページ全体ははみ出さない） */}
          <div className="overflow-x-auto max-sm:hidden">
            <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
              <thead>
                <tr>
                  {COMPARE_HEAD.map((h, i) => (
                    <th key={i} scope="col" className="border border-line bg-bg px-3 py-2 font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map(([label, fe, aif]) => (
                  <tr key={label}>
                    <th scope="row" className="border border-line bg-bg px-3 py-2 align-top font-bold">
                      {label}
                    </th>
                    <td className="border border-line px-3 py-2 align-top">{fe}</td>
                    <td className="border border-line px-3 py-2 align-top">{aif}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-sub">
            基本情報は IPA、AWS AI は AWS の公式の資料で確かめた内容です。試験の決まりは変わることがあるので、受ける前に公式のページもご確認ください。
          </p>
        </Card>
      </section>

      <section aria-labelledby="home-articles" className="mb-10">
        <h2 id="home-articles" className="mb-3 text-lg font-bold text-navy">
          試験の解説記事
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {ARTICLE_LINKS.map((group) => (
            <Card key={group.exam}>
              <h3 className="mb-2 font-bold text-navy">{group.exam}</h3>
              {/* 別のサイト（サブドメイン）の記事なので、ふつうの <a> を使う */}
              <ul className="list-disc space-y-2 pl-5 text-sm">
                {group.items.map((a) => (
                  <li key={a.slug}>
                    <a href={`${group.base}/articles/${a.slug}`} className={LINK}>
                      {a.title}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm">
                <a href={`${group.base}/articles`} className={LINK}>
                  記事の一覧を見る
                </a>
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="home-faq" className="mb-10">
        <h2 id="home-faq" className="mb-3 text-lg font-bold text-navy">
          よくある質問
        </h2>
        <div className="space-y-3">
          {FAQ.map((item) => (
            <Card key={item.q}>
              <h3 className="font-bold text-navy">{item.q}</h3>
              <p className="mt-2 text-sm">{item.a}</p>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="home-news">
        <h2 id="home-news" className="mb-3 text-lg font-bold text-navy">
          お知らせ
        </h2>
        <Card>
          <ul className="space-y-2 text-sm" data-testid="news">
            {NEWS.map((n) => (
              <li key={n.date + n.text} className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
                <time dateTime={n.date} className="shrink-0 text-sub">
                  {formatNewsDate(n.date)}
                </time>
                <span>{n.text}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </main>
  );
}
