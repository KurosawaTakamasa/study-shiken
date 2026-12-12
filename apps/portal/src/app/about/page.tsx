/*
  ================================================================
  /about：運営者について（入口のサイト）
  ================================================================
  基本情報のアプリの /about と同じ方針で書きます（2026-11-23 開発者の決定）。
    ・名前は出さず、肩書き（src/lib/brand.ts の AUTHOR_TITLE）だけを出す
    ・実際にしていることだけを書く
  運営責任者の氏名は、法律の決まりに沿ってプライバシーポリシーに書いています（今は基本情報のアプリのページ）。
*/

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/Card";
import { AUTHOR_TITLE, CONTACT_EMAIL, LEGAL_LINKS, SITE_NAME, SITE_ORIGIN } from "@/lib/brand";
import { EXAMS, examHref, statusLabel } from "@/lib/exams";
import { AUTHOR, ORGANIZATION, publicPage } from "@/lib/seo";

// 2026-11-29 の SEO の点検で、ページに載っていること（扱っている試験・問い合わせ先）も説明に足した
const DESCRIPTION = `資格試験の無料の学習サイト「${SITE_NAME}」の運営者について。${AUTHOR_TITLE}が個人で運営しています。扱っている試験と問い合わせ先も載せています。`;

// 題名・説明・正規の URL・SNS のカード（src/lib/seo.ts）
export const metadata = publicPage("/about", "運営者について", DESCRIPTION);

/** 本文のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/**
 * 運営者のページ。
 * 構造化データは AboutPage（「このページは、サイトや運営者についての説明です」）。
 */
export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: `${SITE_ORIGIN}/about`,
    name: `運営者について｜${SITE_NAME}`,
    description: DESCRIPTION,
    inLanguage: "ja",
    mainEntity: AUTHOR,
    publisher: ORGANIZATION,
  };
  const privacy = LEGAL_LINKS.find((l) => l.label === "プライバシーポリシー")!;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <JsonLd data={jsonLd} />
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "運営者について", href: "/about" },
        ]}
      />
      <PageHeader title="運営者について" />
      {/* max-sm:p-3 ＝ スマホでは本文の枠の内側の余白を 12px にする（画面の端の余白と重なって、1行に入る文字が少なくなるため。2026-12-12 に 20px から詰めた） */}
      <div className="space-y-8 rounded-md border border-line bg-paper p-5 leading-relaxed max-sm:p-3 sm:p-8">
        <section aria-labelledby="about-who">
          <h2 id="about-who" className="section-title mb-2">
            運営者
          </h2>
          <p>
            {SITE_NAME}は、{AUTHOR_TITLE}が個人で運営しています。
            資格試験を、本番に近い形で、時間を測って練習できる場所として作っています。
          </p>
        </section>

        <section aria-labelledby="about-exams">
          <h2 id="about-exams" className="section-title mb-2">
            扱っている試験
          </h2>
          <ul className="list-disc space-y-1 pl-6">
            {/*
              公開中の試験は、試験の名前をそのサイトへのリンクにする（2026-11-29 の SEO の点検。
              検索エンジンが、入口と各試験のサイトのつながりをたどれるようにするため）。
              別のサイト（サブドメイン）なので、Next.js の Link ではなく、ふつうの <a> を使う。
            */}
            {EXAMS.map((e) => {
              const href = examHref(e);
              return (
                <li key={e.id}>
                  {href ? (
                    <a href={href} className={LINK}>
                      {e.name}
                    </a>
                  ) : (
                    e.name
                  )}
                  （{statusLabel(e.status)}）
                </li>
              );
            })}
          </ul>
          <p className="mt-2">問題はすべてこのサイトのオリジナルで、実際の試験問題ではありません。すべて無料で使えます。</p>
        </section>

        <section aria-labelledby="about-contact">
          <h2 id="about-contact" className="section-title mb-2">
            お問い合わせ
          </h2>
          <p>
            メール：
            <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>
              {CONTACT_EMAIL}
            </a>
          </p>
          <p className="mt-2 text-sm text-sub">
            運営責任者と個人情報の扱いは、
            <a href={privacy.href} className={LINK}>
              {privacy.label}
            </a>
            に書いています。
          </p>
        </section>
      </div>
    </main>
  );
}
