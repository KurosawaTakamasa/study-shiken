import { PageHeader, Card } from "@study-shiken/ui/Card";
import { buttonClass } from "@study-shiken/ui/Button";
import { Modes } from "./Modes";
import { publicPage } from "@/lib/seo";
import { subjects, years } from "@/lib/sme-catalog.json";
import { RecordPanel } from "./RecordPanel";
import { Tile } from "./Tile";
import { Icon } from "@study-shiken/ui/icons";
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
          art="fe"
          memberLead="今日も、続きから進めましょう。"
          title={
            <>
              <span className="block text-sm font-normal text-sub">
                スタディしけん
              </span>
              中小企業診断士 第1次試験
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
            <a href="#practice" className={buttonClass("secondary", "lg")}>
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
        <h2 className="section-title mb-3">3つの出題モード</h2>
        <Modes
          items={[
            {
              id: "mock",
              label: "模擬試験",
              content: (
                <Card>
                  <h3 className="font-bold text-navy">模擬試験</h3>
                  <p className="mt-2">
                    年度別の過去問を本試験の順に解き、最後にまとめて採点します。
                  </p>
                  <p className="mt-2 text-sm text-sub">
                    2026年度は登録なしで解けます。ほかの年度は無料ログインで利用できます。
                  </p>
                  <div className="my-5 grid gap-3 sm:grid-cols-2">
                    {years.slice(0, 4).map((y, n) => (
                      <Tile
                        key={y.id}
                        plain
                        href={"/sme/study?year=" + y.id + "&mock=1"}
                        badge={<Icon name="exam" size={20} />}
                        title={"模擬試験 " + y.id + "年度"}
                        meta={
                          n
                            ? "7科目・無料ログインで利用"
                            : "7科目・登録なしで解ける"
                        }
                      />
                    ))}
                  </div>
                  <a href="#years" className={buttonClass("primary", "lg")}>
                    年度別過去問の一覧へ
                  </a>
                </Card>
              ),
            },
            ...["practice", "single"].map((id, i) => ({
              id,
              label: i ? "1問ずつ" : "練習",
              content: (
                <Card>
                  <h3 className="font-bold text-navy">
                    {i ? "1問ずつ" : "練習"}
                  </h3>
                  <p className="my-3">
                    {i
                      ? "科目を選ぶと、ランダムに1問出題します。"
                      : "分野・難易度・問題数を選んで練習できます。"}
                  </p>
                  <div
                    id={i ? "singles" : "subjects"}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    {subjects.map((s, n) => (
                      <Tile
                        key={s.id}
                        plain
                        className="subj"
                        href={
                          "/sme/study?subject=" + s.id + (i ? "&single=1" : "")
                        }
                        badge={n + 1}
                        title={s.name}
                        meta={
                          i
                            ? "ランダムに1問・すぐ解説"
                            : "500問・本試験 " + s.minutes + "分"
                        }
                      />
                    ))}
                  </div>
                </Card>
              ),
            })),
          ]}
        />
      </section>
      <section className="mb-10">
        <h2 className="section-title mb-3">このサイトの特長</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            [
              "本試験の順に挑戦",
              "年度と科目を選び、問題番号を行き来しながら最後にまとめて採点できます。",
            ],
            [
              "7科目の練習問題",
              "各科目500問。分野と難易度を絞り、解説で選択肢の根拠を確認できます。",
            ],
            [
              "苦手な科目を復習",
              "解答履歴から苦手な科目を確認し、間違えた問題にもう一度取り組めます。",
            ],
            [
              "学習履歴をアカウントに保存",
              "ログインして解いた問題は別の端末からも復習できます。登録前の記録はブラウザ内に残ります。",
            ],
          ].map(([title, desc]) => (
            <Card key={title}>
              <h3 className="font-bold">
                <span className="text-ok">✓ </span>
                {title}
              </h3>
              <p className="mt-1 text-sm text-sub">{desc}</p>
            </Card>
          ))}
        </div>
      </section>
      <section id="years" className="mb-10">
        <h2 className="section-title mb-3">年度別の過去問</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {years.map((y) => (
            <Tile
              key={y.id}
              href={"/sme/" + y.id}
              title={y.id.slice(0, 4) + "年度"}
              meta={
                (y.id.endsWith("r") ? "再試験・" : "") +
                (y.id === "2026" ? "登録なし" : "7科目")
              }
            />
          ))}
        </div>
      </section>
      <section className="mb-10">
        <h2 className="section-title mb-3">科目別の学習ガイド</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {subjects.map((s, n) => (
            <Tile
              key={s.id}
              href={"/sme/" + s.id}
              badge={n + 1}
              title={s.name}
              meta={"出題範囲と学習の進め方・本試験 " + s.minutes + "分"}
            />
          ))}
        </div>
      </section>
      <section className="mb-10">
        <h2 className="section-title mb-3">試験対策の記事</h2>
        <div className="grid gap-3">
          {[
            ["week", "7科目はどれから始める？ 最初の1週間の使い方", "学習計画"],
            ["past", "年度別過去問の復習手順", "過去問の使い方"],
            [
              "strategy",
              "企業経営理論の例題｜市場開拓と製品開発",
              "例題と解説",
            ],
          ].map(([id, title, meta]) => (
            <Tile
              key={id}
              href={"/sme/articles#" + id}
              badge={<Icon name="article" size={20} />}
              title={title}
              meta={meta}
            />
          ))}
        </div>
      </section>
      <p className="text-sm text-sub">
        制度や統計は出題当時のものです。正答率は配点ではなく採点対象の解答数を基に計算します。
      </p>
    </main>
  );
}
