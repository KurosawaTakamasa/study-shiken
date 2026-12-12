/*
  ================================================================
  /about：運営者について（2026-11-23 の SEO の更新）
  ================================================================
  このサイトをだれが、どんな考えで作っているかを説明するページです。
  解説記事の「この記事を書いた人」と、記事の構造化データの著者（src/lib/seo.ts の AUTHOR）が、このページを指します。

  ■ なぜこのページを作るのか
    Google は、ページの信頼性を判断するときに、書いた人の経験や専門性、運営者がはっきりしているかを見ています。
    試験の勉強のように、読んだ人の判断に影響する話題では、とくに重く見られます。

  ■ 名前は出さない（2026-11-23 開発者の決定）
    出すのは肩書き（shared/brand.ts の AUTHOR_TITLE）だけです。
    運営責任者の氏名は、法律の決まりに沿ってプライバシーポリシーに書いています。

  ■ 書いてよいこと
    実際にしていることだけを書きます（問題はオリジナルで IPA の過去問ではない、制度の説明は IPA の公式資料で確かめる、など）。
*/

import Link from "next/link";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { AUTHOR_TITLE, CONTACT_EMAIL, PRIVACY_URL, SITE_NAME, SITE_ORIGIN } from "@/lib/brand";
import { AUTHOR, ORGANIZATION, publicPage } from "@/lib/seo";

const DESCRIPTION = `基本情報技術者試験 科目Bの無料模試サイト「${SITE_NAME}」の運営者について。${AUTHOR_TITLE}が、本番のCBTに近い画面で練習できる場所として作っています。`;

// 題名・説明・正規の URL（src/lib/seo.ts）
export const metadata = publicPage("/about", "運営者について", DESCRIPTION);

/** 本文のリンクの見た目（記事と同じ） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/**
 * 運営者のページ。
 * 構造化データは AboutPage（「このページは、サイトや運営者についての説明です」）で、
 * 主な対象（mainEntity）を書き手（AUTHOR）、発行者をサイトの運営者（ORGANIZATION）にしています。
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
            基本情報技術者試験の科目Bを、本番の CBT に近い画面で、時間を測って練習できる場所として作りました。
          </p>
        </section>

        <section aria-labelledby="about-site">
          <h2 id="about-site" className="section-title mb-2">
            このサイトでできること
          </h2>
          <ul className="list-disc space-y-1 pl-6">
            <li>本番の CBT に近い画面で、模擬試験（20問・100分）と練習（5問）を解く</li>
            <li>分野と難易度を選んで、1問ずつ解いて解説を読む</li>
            <li>擬似言語のプログラムをブラウザで動かして、変数の値の移り変わり（トレース表）を確かめる</li>
            <li>試験の形式や勉強のしかたを、解説記事で読む</li>
          </ul>
          <p className="mt-2">すべて無料で使えます。</p>
        </section>

        <section aria-labelledby="about-content">
          <h2 id="about-content" className="section-title mb-2">
            問題と記事について
          </h2>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              問題は、すべてこのサイトのオリジナルです。IPA（情報処理推進機構）の過去問ではありません。
              IPA が公開している問題は、
              <Link href="/articles/kamoku-b-past-questions" className={LINK}>
                過去問の記事
              </Link>
              で案内しています。
            </li>
            <li>全問に、出題のねらいと選択肢ごとの解説を付けています。アルゴリズムの問題のほとんどには、トレース表も付いています。</li>
            <li>
              解説記事の、試験の制度や数字（試験時間・問題数・合格の基準など）は、IPA の公式資料で確かめて、記事の末尾に出典と確認日を載せています。
            </li>
            <li>
              問題や解説の誤りに気づいたときは、解説の下の「誤りを報告する」（ログインが必要です）か、下のメールアドレスで教えてください。
            </li>
          </ul>
        </section>

        <section aria-labelledby="about-contact">
          <h2 id="about-contact" className="section-title mb-2">
            お問い合わせ
          </h2>
          <p>
            メール：<a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>{CONTACT_EMAIL}</a>
          </p>
          <p className="mt-2 text-sm text-sub">
            運営責任者と個人情報の扱いは、
            {/* 規約・ポリシーは、すべてのサイトで共通の文書として入口のサイトにある（2026-11-29） */}
            <a href={PRIVACY_URL} className={LINK}>
              プライバシーポリシー
            </a>
            に書いています。
          </p>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <LinkButton href="/mock">模擬試験を解く</LinkButton>
        <LinkButton href="/articles" variant="secondary">
          解説記事を読む
        </LinkButton>
      </div>
    </main>
  );
}
