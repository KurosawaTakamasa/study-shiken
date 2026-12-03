/*
  ================================================================
  /articles/aib-vs-aif：AI Business Strategist（AIB-C01）と AI プラクティショナー（AIF-C01）の違い
  ================================================================
  2つの試験の数字（問題数・時間・合格点・分野と配点・受験料・問題の形式）は、どちらも AWS の公式のページ
  （src/lib/aws-sources.ts。AIF は aifCertJa・aifGuideJa）で 2026-12-03 に確かめたものだけを書く。
  下書きと確かめたことの記録は docs/research/aws-aib/articles/aib-vs-aif.md。

  「どちらから受けるか」は公式に決まりがないので、このサイトの考え方として書き、公式の決まりのように書かない。
  AIF-C01 の練習は、同じスタディしけんの AWS AI のサイト（aif.study-shiken.com）へ案内する。
  別のサイトなので、記事の中の <Link>（このサイトの中の移動）ではなく、ふつうの <a> で書く。
*/

import { ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aib-vs-aif";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** AWS 認定 AI プラクティショナーの演習のサイト（同じスタディしけんの別のサイト） */
const AIF_SITE = "https://aif.study-shiken.com";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "AI プラクティショナーを持っていないと、AI Business Strategist は受けられませんか？",
    answerText: "受けられます。AIB-C01 の試験ガイドでは、ほかの AWS 認定は不要とされています。",
  },
  {
    question: "両方とる意味はありますか？",
    answerText:
      "AWS の認定のページと公式ブログでは、2つは両方とることができ、組み合わせると役に立つと説明されています。AIF-C01 は技術の理解、AIB-C01 はビジネスの判断と、確かめる力が違うためです。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.certJa, SRC.guideJa, SRC.guideInScope, SRC.guideOutOfScope, SRC.beforeTesting, SRC.blog, SRC.aifCertJa, SRC.aifGuideJa]}
      toc={[
        { id: "short", title: "ひとことで言うと" },
        { id: "basics", title: "試験の基本の比べ" },
        { id: "skills", title: "問われる力の違い" },
        { id: "who", title: "向いている人" },
        { id: "order", title: "どちらから受けるとよいか" },
        { id: "aif", title: "AI プラクティショナーの練習もできます" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS には、AI に関わる認定として、AWS 認定 AI プラクティショナー（AIF-C01）と、2026年9月に始まった AWS 認定 AI Business Strategist（AIB-C01）があります。
        名前が似ているので、「何が違うのか」「どちらから受けるとよいか」で迷う人もいると思います。この記事では、AWS の公式の情報をもとに、2つの違いを整理します。
      </p>

      <ArticleSection id="short" title="ひとことで言うと">
        <Bullets
          items={[
            "AI プラクティショナー（AIF-C01）：AI・機械学習・生成 AI の考え方と、AWS の AI サービスの知識を確かめる認定",
            "AI Business Strategist（AIB-C01）：AI に関わるビジネスの判断を確かめる認定。AWS のサービスの知識そのものは問わない",
          ]}
        />
        <p>
          AWS の認定のページと公式ブログでは、2つは両方とることができ、組み合わせると役に立つ、と説明されています。
          公式ブログには、AIF-C01 をすでに持つ人から「毎日の仕事には、別の確かめ方が要る」という声があったことが、AIB-C01 を作った理由の一つだと書かれています。
        </p>
      </ArticleSection>

      <ArticleSection id="basics" title="試験の基本の比べ">
        <ArticleTable
          caption="AIF-C01 と AIB-C01 の比べ（2026年12月3日の時点）"
          head={["比べること", "AI プラクティショナー（AIF-C01）", "AI Business Strategist（AIB-C01）"]}
          rows={[
            ["区分", "基礎（Foundational）", "Business（新しい区分）"],
            ["問題数", "65問（うち15問は採点されない）", "ベータ試験は 85問（採点されない問題の数は書かれていない）"],
            ["時間", "90分", "ベータ試験は 170分"],
            ["合格点", "換算スコア 700 以上", "換算スコア 700 以上"],
            ["問題の形式", "択一・複数選択・並べ替え・内容一致", "択一・複数選択"],
            ["受験料", "100 USD", "ベータは 50 USD、標準は 100 USD（15,000円）"],
            ["言語", "日本語を含む多くの言語", "英語・日本語（ベータの時点）"],
            ["状況", "提供中", "ベータ試験の最中"],
          ]}
        />
        <p>どちらも、分野ごとの足切りはなく、試験全体のスコアで合否が決まる「補整型」の採点です。</p>
      </ArticleSection>

      <ArticleSection id="skills" title="問われる力の違い">
        <p>AIF-C01 は5つ、AIB-C01 は4つの分野に分かれています。</p>
        <ArticleTable
          caption="AI プラクティショナー（AIF-C01）の分野と配点"
          head={["分野", "配点"]}
          rows={[
            ["AI と ML の基礎", "20%"],
            ["GenAI の基礎", "24%"],
            ["基盤モデルの応用", "28%"],
            ["責任ある AI に関するガイドライン", "14%"],
            ["AI ソリューションのセキュリティ、コンプライアンス、ガバナンス", "14%"],
          ]}
        />
        <ArticleTable
          caption="AI Business Strategist（AIB-C01）の分野と配点"
          head={["分野", "配点"]}
          rows={[
            ["AI の基礎とリテラシー", "24%"],
            ["AI 戦略とビジネス価値の創造", "28%"],
            ["AI ガバナンスと責任ある AI リーダーシップ", "24%"],
            ["ビジネス準備状況、リーダーシップ、AI トランスフォーメーション", "24%"],
          ]}
        />
        <p>
          AIF-C01 は、基盤モデルの使い方や AWS のサービスの選び方など、技術の中身に重みがあります。
          AIB-C01 は、AI の使い道の優先順位、価値の測り方、ガバナンスの体制、組織の変え方といった、経営やプロジェクトの判断に重みがあります。
        </p>
        <p>
          AWS のサービスの扱いも違います。AIF-C01 の試験ガイドでは、Amazon EC2・Amazon S3・AWS Lambda・Amazon Bedrock・Amazon SageMaker AI などの主要なサービスや、
          IAM、料金の形に精通していることが「推奨される知識」として書かれています。AIB-C01 で対象になるのは、Amazon Bedrock・Amazon SageMaker AI・Amazon Quick・
          AWS CAF・料金とコストの道具などに限られ、どれも基本的な使い方や戦略のレベルです。EC2 や S3、IAM のポリシーの書き方などは対象外です。
        </p>
        <p>
          AI・機械学習・生成 AI の違い、プロンプト、RAG とファインチューニング、責任ある AI の考え方は、どちらの試験にも出てきます。
          ただし、AIF-C01 では「どの技術・サービスを使うか」、AIB-C01 では「その技術を使う判断がビジネスとして正しいか」に重みがあります。
        </p>
      </ArticleSection>

      <ArticleSection id="who" title="向いている人">
        <ArticleTable
          caption="向いている認定の目安（このサイトの考え方）"
          head={["こんな人", "向いている認定"]}
          rows={[
            ["エンジニアをめざしている人、AWS の AI サービスを使う立場の人", "AIF-C01"],
            ["AI のしくみをまず広く知りたい学生", "AIF-C01"],
            ["プロダクトマネージャー、事業部門の管理職、コンサルタント、営業・事業開発、マーケティングの担当", "AIB-C01"],
            ["AI の取り組みを社内で進める・広げる立場の人", "AIB-C01"],
          ]}
        />
        <p>AIB-C01 の対象者は、認定のページで「技術チームと一緒に働くが、自分では AI を作らないビジネスの担当者」と説明されています。</p>
      </ArticleSection>

      <ArticleSection id="order" title="どちらから受けるとよいか">
        <p>公式には「この順番で受ける」という決まりはありません。そのうえで、次のように考えるとよいでしょう。</p>
        <Bullets
          items={[
            "AI の用語にまだなじみがない人：AIF-C01 から始めると、AIB-C01 の分野1（AI の基礎とリテラシー）の多くを先に学べます。",
            "AI のプロジェクトにすでに関わっている人：AIB-C01 から受けても無理はありません。仕事の経験がそのまま場面の問題に生きます。",
            "エンジニアの人：AIF-C01 を先に。そのあと、企画や提案の力を示したくなったら AIB-C01 を足す、という順番が自然です。",
          ]}
        />
        <p>
          AIB-C01 は 2026年12月3日の時点でベータ試験の最中で、ベータは1回だけ受けられ、不合格のときは標準版が出るまで受け直せません。
          すぐに受けるか、標準版を待つかも、あわせて考えておくとよいでしょう。
        </p>
      </ArticleSection>

      <ArticleSection id="aif" title="AI プラクティショナーの練習もできます">
        <p>
          スタディしけんでは、AI プラクティショナー（AIF-C01）の模擬試験と分野別の練習も、無料で公開しています。
        </p>
        <p>
          <a href={AIF_SITE} className={LINK}>
            AWS 認定 AI プラクティショナーの演習（aif.study-shiken.com）
          </a>
          では、本番と同じ 65問・90分の模擬試験と、5つの分野ごとの練習を解けます。
        </p>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
