import Link from "next/link";
import { PageHeader, Card } from "@study-shiken/ui/Card";
import { buttonClass } from "@study-shiken/ui/Button";
import { Tabs } from "@study-shiken/ui/Tabs";
import { publicPage } from "@/lib/seo";
import { subjects, years } from "@/lib/sme-catalog.json";
import { RecordPanel } from "./RecordPanel";
export const metadata = publicPage(
  "/sme",
  "中小企業診断士 第1次試験の過去問・練習問題",
  "中小企業診断士第1次試験の全7科目を無料で演習。2007〜2026年度の過去問4,738問と分野別の練習問題3,500問を収録。採点後に解説を読み、間違えた問題を復習できます。",
);
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebApplication",
                name: "中小企業診断士 第1次試験の過去問・練習問題",
                url: "https://study-shiken.com/sme",
                description:
                  "中小企業診断士第1次試験の全7科目を無料で演習。2007〜2026年度の過去問4,738問と分野別の練習問題3,500問を収録。無料登録で全問に対応。採点後に解説を読み、間違えた問題を復習できます。",
                inLanguage: "ja",
                applicationCategory: "EducationalApplication",
                operatingSystem: "Web",
                offers: {
                  "@type": "Offer",
                  price: "0",
                  priceCurrency: "JPY",
                },
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "スタディしけん",
                    item: "https://study-shiken.com/",
                  },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "中小企業診断士 第1次試験",
                    item: "https://study-shiken.com/sme",
                  },
                ],
              },
            ],
          }),
        }}
      />
      <div className="home-top">
        <PageHeader
          variant="hero"
          art="portal"
          title={
            <>
              <span className="block text-sm font-normal text-sub">
                中小企業診断士 第1次試験の無料問題集
              </span>
              中小企業診断士の過去問・練習問題
            </>
          }
          description="7科目の練習問題3,500問と、2007〜2026年度の過去問4,738問を収録。採点後に解説を読み、間違えた問題を解き直せます。"
        >
          <div className="mb-3 flex flex-col gap-3 sm:flex-row">
            <a
              id="openKakomon"
              className={buttonClass("primary", "lg")}
              href={"/sme/study?year=2026"}
            >
              2026年度の過去問を解く（登録なし）
            </a>
            <a href="#home-start" className={buttonClass("secondary", "lg")}>
              科目を選んで練習する
            </a>
          </div>
          <p className="text-sm text-sub">
            各科目の練習50問と2026年度の過去問は登録不要です。無料ログインで全8,238問を解けます。
          </p>
        </PageHeader>
        <RecordPanel />
      </div>
      <section className="mb-10 scroll-mt-20" id="home-start">
        <h2 className="section-title mb-3">問題を解く</h2>
        <Card>
          <Tabs
            label="出題の入口"
            items={[
              {
                id: "practice",
                label: "科目別の練習",
                content: (
                  <div id="subjects" className="divide-y divide-line">
                    {subjects.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 py-4"
                      >
                        <div>
                          <Link
                            className="font-bold text-navy underline underline-offset-4"
                            href={"/sme/" + s.id}
                          >
                            {s.name}
                          </Link>
                          <p className="mt-1 text-sm text-sub">
                            500問・本試験 {s.minutes}分
                          </p>
                        </div>
                        <a
                          className={buttonClass(
                            "secondary",
                            "md",
                            "subj shrink-0",
                          )}
                          aria-label={s.name + "を練習する"}
                          href={"/sme/study?subject=" + s.id}
                        >
                          練習する
                        </a>
                      </div>
                    ))}
                  </div>
                ),
              },
              {
                id: "past",
                label: "年度別の過去問",
                content: (
                  <div className="grid gap-3 py-4 sm:grid-cols-2">
                    {years.map((y) => (
                      <Link
                        key={y.id}
                        href={"/sme/" + y.id}
                        className={buttonClass("secondary")}
                      >
                        {y.id.slice(0, 4)}年度（{y.name}）
                      </Link>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        </Card>
      </section>
      <section className="mb-10">
        <h2 className="section-title mb-3">試験対策の記事</h2>
        <Card>
          <div className="grid gap-4 font-bold text-navy underline underline-offset-4">
            <Link href="/sme/articles#week">
              7科目はどれから始める？ 最初の1週間の使い方
            </Link>
            <Link href="/sme/articles#past">年度別過去問の復習手順</Link>
            <Link href="/sme/articles#strategy">
              企業経営理論の例題｜市場開拓と製品開発
            </Link>
          </div>
        </Card>
      </section>
      <p className="text-sm text-sub">
        制度や統計は出題当時のものです。正答率は配点ではなく採点対象の解答数を基に計算します。
      </p>
    </main>
  );
}
