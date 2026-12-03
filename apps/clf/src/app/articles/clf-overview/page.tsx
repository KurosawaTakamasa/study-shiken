/*
  ================================================================
  /articles/clf-overview：CLF-C02 とは？ 試験の形式・4つの分野・合格点・受け方（AWS-9）
  ================================================================
  数字（問題数・時間・合格点・分野と配点・受験料・有効期間・言語）は、AWS の公式のページ（src/lib/aws-sources.ts）で
  2026-12-03 に確かめたものだけを書く。トップの「よくある質問」（src/lib/faq.ts）と食い違わないようにする。
  問題プールの問題の正解・解説は書かない（記事はだれでも読めるため）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "clf-overview";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "CLF-C02 は、AWS を使ったことがなくても受けられますか？",
    answerText:
      "受験の条件はありません。試験ガイドでは、AWS クラウドの設計・実装・運用の経験が 6か月以下の人を対象としています。コーディングや設計、トラブルシューティングは試験の範囲外です。",
  },
  {
    question: "日本語で受けられますか？",
    answerText:
      "受けられます。日本語を含む12の言語で提供されています（イタリア語とドイツ語は 2026年12月31日をもって終了と案内されています）。",
  },
  {
    question: "英語で受けると時間は延びますか？",
    answerText:
      "英語が母語でない人が英語で受けるときは、申請すると試験時間を 30分延ばせます（ESL +30）。申請は受験の登録の前に1回だけ行えば、その後の受験にも使われます。",
  },
  {
    question: "認定はいつまで有効ですか？",
    answerText: "認定の有効期間は3年です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.certJa, SRC.certEn, SRC.guideJa, SRC.beforeTesting]}
      toc={[
        { id: "what", title: "どんな試験か" },
        { id: "format", title: "試験の形式（問題数・時間・合格点・受験料）" },
        { id: "domains", title: "4つの分野と配点" },
        { id: "how", title: "受け方" },
        { id: "practice", title: "このサイトでの練習のしかた" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 クラウドプラクティショナー（試験コード CLF-C02）は、AWS の認定のうち、いちばん基礎のレベル（Foundational）の試験です。
        この記事では、試験の形式・出題範囲・合格の条件・受け方を、AWS の認定のページと試験ガイドをもとにまとめます。
      </p>

      <ArticleSection id="what" title="どんな試験か">
        <p>
          試験ガイドによると、この試験は、職務を問わず、AWS クラウドの全体を理解していることを示すためのものです。
          対象は、AWS クラウドの設計・実装・運用の経験が 6か月以下の人で、クラウドの仕事を始めたばかりの人や、
          クラウドの担当者といっしょに働く人も含まれます。
        </p>
        <p>試験ガイドでは、たとえば次のことができるかを確かめるとしています。</p>
        <Bullets
          items={[
            "AWS クラウドの価値を説明できる",
            "責任共有モデル（AWS と利用者の、セキュリティの責任の分け方）を説明できる",
            "AWS Well-Architected フレームワークと、セキュリティのよい進め方を理解している",
            "AWS のコスト・経済性・請求のしくみを理解している",
            "コンピューティング・ネットワーク・データベース・ストレージなどの主なサービスと、その使いどころが分かる",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="format" title="試験の形式（問題数・時間・合格点・受験料）">
        <ArticleTable
          caption="CLF-C02 の試験の形式"
          head={["項目", "内容"]}
          rows={[
            ["レベル", "Foundational（基礎）"],
            ["問題数", "65問（スコアに影響する 50問と、採点されない 15問。どれが採点されないかは分からない）"],
            ["試験時間", "90分"],
            ["問題の形", "択一選択（正解1つ・不正解3つ）と、複数選択（5つ以上の選択肢から正解が2つ以上）"],
            ["合格の基準", "100〜1,000 のスコアで 700 以上"],
            ["受験料", "100 USD（日本円では 15,000円。税がかかる場合があります）"],
            ["受け方", "ピアソン VUE のテストセンター、またはオンライン監督付きの試験"],
            ["言語", "日本語を含む12の言語"],
            ["認定の有効期間", "3年"],
          ]}
        />
        <p>
          答えなかった問題は不正解になり、当て推量で答えても減点はありません。合格点と採点のしくみは「
          <Link href="/articles/clf-passing-score" className={LINK}>
            CLF-C02 の合格点 700 の意味
          </Link>
          」でくわしく説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="domains" title="4つの分野と配点">
        <p>出題は4つの分野に分かれていて、配点（採点される問題のうちの割合）は次のとおりです。</p>
        <ArticleTable
          caption="CLF-C02 の分野と配点"
          head={["分野", "配点"]}
          rows={[
            ["分野1：クラウドのコンセプト", "24%"],
            ["分野2：セキュリティとコンプライアンス", "30%"],
            ["分野3：クラウドテクノロジーとサービス", "34%"],
            ["分野4：請求、料金、サポート", "12%"],
          ]}
        />
        <p>
          分野3と分野2で、あわせて6割をこえます。分野ごとに問われることは「
          <Link href="/articles/clf-domains" className={LINK}>
            CLF-C02 の出題範囲
          </Link>
          」にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="how" title="受け方">
        <p>
          受験の申し込みは、AWS の認定のページから行います。会場は、ピアソン VUE のテストセンターか、自宅などで受けるオンライン監督付きの試験から選べます。
          英語が母語でない人が英語で受けるときは、申請すると試験時間を 30分延ばせます（ESL +30）。
        </p>
        <p>
          試験の内容や受験料は変わることがあります。申し込みの前に、AWS の認定のページで最新の案内を確かめてください。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトでの練習のしかた">
        <p>
          このサイトでは、本番と同じ 65問・90分の模擬試験と、1つの分野だけを解く「
          <Link href="/practice" className={LINK}>
            分野別の練習
          </Link>
          」、1問ずつ解いてすぐに解説を読める「1問ずつ」で練習できます。問題はこのサイトのオリジナルで、本番の試験問題ではありません。
          勉強の順番は「
          <Link href="/articles/clf-study-method" className={LINK}>
            勉強の進め方
          </Link>
          」で提案しています。
        </p>
        <ArticleCta title="まずは分野別の練習から" href="/sets/clf-p1-01" label="分野1の練習 第1回を解く（登録なし）">
          1つの分野から10問を、時間の制限なしで解けます。各分野の第1回は、登録しなくても解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
