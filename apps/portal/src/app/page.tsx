/*
  ================================================================
  入口のトップページ（study-shiken.com/）
  ================================================================
  サイトの名前と一言の説明、試験を選ぶカード、お知らせを並べます（docs/spec/10-multi-exam.md の MX-5）。

    ・試験のカードは src/lib/exams.ts の EXAMS から作る。公開中の試験だけアプリへリンクし、
      準備中の試験には「準備中」の印を出す（色だけでなく文字で）。
    ・お知らせは src/lib/news.ts の NEWS から作る。

  だれが見ても同じ内容なので、ビルドのときに HTML を作る静的なページです。
*/

import { JsonLd } from "@/components/JsonLd";
import { buttonClass } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";
import { EXAMS, examHref, statusLabel, type ExamEntry } from "@/lib/exams";
import { formatNewsDate, NEWS } from "@/lib/news";
import { ORGANIZATION, publicPage } from "@/lib/seo";

// 題名は layout.tsx の既定の題名、説明・正規の URL・SNS のカードはここで（src/lib/seo.ts）
export const metadata = publicPage("/", null, TAGLINE);

/**
 * 構造化データ。WebSite ＝「このサイトの名前と URL」、Organization ＝「このサイトの運営者」。
 * "@context" は「schema.org の言葉で書いています」という印。
 */
const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  inLanguage: "ja",
  description: TAGLINE,
  publisher: { "@id": ORGANIZATION["@id"] },
};
const ORGANIZATION_JSON_LD = { "@context": "https://schema.org", ...ORGANIZATION };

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
        // 別のサイト（サブドメイン）へ移るので、Next.js の Link ではなく、ふつうの <a> を使う
        <a href={href} className={buttonClass("primary", "md", "mt-4 w-full")}>
          {exam.name}の演習へ
        </a>
      ) : (
        <p className="mt-4 text-sm text-sub">公開まで、もうしばらくお待ちください。</p>
      )}
    </Card>
  );
}

/** トップページ */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <JsonLd data={WEBSITE_JSON_LD} />
      <JsonLd data={ORGANIZATION_JSON_LD} />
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
