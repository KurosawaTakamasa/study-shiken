/*
  ================================================================
  /articles/aib-overview：AIB-C01 とは？ 対象の人・試験の形式・4つの分野・合格点
  ================================================================
  数字（問題数・時間・合格点・分野と配点・受験料・有効期間・言語）は、AWS の公式のページ（src/lib/aws-sources.ts）で
  2026-12-03 に確かめたものだけを書く（docs/research/aws-aib/official-facts.md）。トップの「よくある質問」（src/lib/faq.ts）と食い違わないようにする。
  2026-12-03 の時点でベータ試験の最中なので、ベータの値であることを必ず添える（標準版が出たら直す）。
  問題プールの問題の正解・解説は書かない（記事はだれでも読めるため）。

  サイトを先に公開するため、まずはこの1本だけを短めに置いた。ほかの記事は別の担当があとで足す（docs/spec/16-aws-aib.md 4章）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aib-overview";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "AIB-C01 は、AI や AWS の技術の経験がなくても受けられますか？",
    answerText:
      "受験の条件はありません。コーディングや AWS の構築の経験、ほかの AWS 認定は不要とされています。AI を使うチームで（または一緒に）6か月ほど働いた経験がおすすめとされています。",
  },
  {
    question: "AWS 認定 AI Practitioner（AIF-C01）とはどう違いますか？",
    answerText:
      "AIF-C01 は AI・機械学習・生成 AI の考え方と AWS の AI サービスの知識を確かめる試験です。AIB-C01 は、AI に関わるビジネスの判断を確かめる試験で、AWS のサービスの知識そのものは問いません。両方を取ることもできます。",
  },
  {
    question: "ベータ試験で落ちたら、すぐに受け直せますか？",
    answerText:
      "AWS の受験の前のポリシーでは、ベータ試験は1回だけ受けられ、不合格のときは標準版が出るまで受け直せないとされています。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.certJa, SRC.certEn, SRC.guideJa, SRC.beforeTesting, SRC.blog]}
      toc={[
        { id: "what", title: "どんな試験か" },
        { id: "format", title: "試験の形式（問題数・時間・合格点・受験料）" },
        { id: "domains", title: "4つの分野と配点" },
        { id: "scope", title: "問われること・問われないこと" },
        { id: "practice", title: "このサイトでの練習のしかた" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 AI Business Strategist（試験コード AIB-C01）は、2026年9月に発表された、新しい「Business」の区分の認定です。
        この記事では、対象の人・試験の形式・出題範囲・合格の条件を、AWS の認定のページと試験ガイドをもとにまとめます。
      </p>

      <ArticleSection id="what" title="どんな試験か">
        <p>
          AI の取り組みを評価し、進め、組織全体に広げる立場のビジネスの担当者のための認定です。
          技術チームと一緒に働くものの、自分では AI を作らない人を対象にしています。認定のページでは、次のような職種が例に挙がっています。
        </p>
        <Bullets
          items={[
            "プロダクトマネージャー・プログラムマネージャー",
            "営業・事業開発・マーケティングの担当",
            "事業部門の管理職",
            "コンサルタント・ビジネスアナリスト",
          ]}
        />
        <p>
          公式ブログによると、問題は実際のビジネスの場面をもとにした形で出ます。AWS のサービスは場面の背景として出てきますが、
          サービスの細かい知識そのものは問われません。
        </p>
      </ArticleSection>

      <ArticleSection id="format" title="試験の形式（問題数・時間・合格点・受験料）">
        <p>2026年12月3日の時点では、ベータ試験の最中です。下の問題数・時間・受験料は、ベータ試験の値です。</p>
        <ArticleTable
          caption="AIB-C01 の試験の形式（2026年12月3日の時点）"
          head={["項目", "内容"]}
          rows={[
            ["区分", "Business（ビジネス）"],
            ["問題数", "85問（ベータ試験）"],
            ["試験時間", "170分（ベータ試験。試験ガイドには 130分と書かれている）"],
            ["問題の形", "択一選択（正解1つ・不正解3つ）と、複数選択（5つ以上の選択肢から正解が2つ以上）"],
            ["合格の基準", "100〜1,000 のスコアで 700 以上（分野ごとの足切りはない）"],
            ["受験料", "ベータ試験は 50 USD（標準の受験料は 100 USD、日本円では 15,000円）"],
            ["受け方", "ピアソン VUE のテストセンター、またはオンライン監督付きの試験"],
            ["言語", "英語・日本語"],
            ["認定の有効期間", "3年（ベータ試験で合格した場合も同じ）"],
          ]}
        />
        <p>
          答えなかった問題は不正解になり、当て推量で答えても減点はありません。2027年2月15日までに認定を取ると、
          「Early Adopter」のデジタルバッジももらえると案内されています。試験の内容や受験料は変わることがあるので、
          申し込みの前に AWS の認定のページで最新の案内を確かめてください。
        </p>
      </ArticleSection>

      <ArticleSection id="domains" title="4つの分野と配点">
        <p>出題は4つの分野に分かれていて、配点（採点される問題のうちの割合）は次のとおりです。いちばん大きいのは分野2です。</p>
        <ArticleTable
          caption="AIB-C01 の分野と配点"
          head={["分野", "配点"]}
          rows={[
            ["分野1：AI の基礎とリテラシー", "24%"],
            ["分野2：AI 戦略とビジネス価値の創造", "28%"],
            ["分野3：AI ガバナンスと責任ある AI リーダーシップ", "24%"],
            ["分野4：ビジネス準備状況、リーダーシップ、AI トランスフォーメーション", "24%"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="scope" title="問われること・問われないこと">
        <p>試験ガイドの各分野には、たとえば次のような内容が挙がっています。</p>
        <Bullets
          items={[
            "AI・機械学習・生成 AI の違い、ルールベースの自動化で足りる場面と AI を使うべき場面の見分け",
            "部門ごとの使い道を見つけ、作る・買う・組む（build-buy-partner）を判断し、KPI・ベースライン・ROI で価値を示す",
            "公平性・説明可能性・透明性などの責任ある AI の観点、ガバナンスの体制、リスクに応じた統制",
            "準備状況と成熟度の評価、データと基盤の整備、人材の育成、試行から全社展開への広げ方",
          ]}
        />
        <p>
          一方で、モデルの開発やコーディング、データの前処理、AWS の設定・構築・管理などの技術の作業は、受験者に求めないとされています。
          出てくる AWS のサービスも、Amazon Bedrock・Amazon SageMaker AI・Amazon Quick などを、戦略のレベルで知っていればよいとされています。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトでの練習のしかた">
        <p>
          このサイトでは、ベータ試験と同じ 85問・170分の模擬試験と、1つの分野だけを解く「
          <Link href="/practice" className={LINK}>
            分野別の練習
          </Link>
          」、1問ずつ解いてすぐに解説を読める「1問ずつ」で練習できます。問題はこのサイトのオリジナルで、本番の試験問題ではありません。
        </p>
        <ArticleCta title="まずは分野別の練習から" href="/practice" label="分野別の練習の一覧へ">
          1つの分野から10問を、時間の制限なしで解けます。各分野の第1回は、登録しなくても解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
