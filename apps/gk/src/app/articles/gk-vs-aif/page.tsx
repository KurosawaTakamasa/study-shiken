/*
  ================================================================
  /articles/gk-vs-aif：G検定と AWS 認定 AI プラクティショナー（AIF-C01）の違い
  ================================================================
  G検定の数字は JDLA の公式のページ、AIF-C01 の数字は AWS の認定のページと試験ガイド（日本語）で、どちらも 2026-12-13 に確かめた
  （src/lib/sources.ts）。AIF-C01 の練習は、同じスタディしけんの AWS AI のサイト（aif.study-shiken.com）へ、
  AWS 認定 AI Business Strategist（AIB-C01）は AIB のサイト（aib.study-shiken.com）へ案内する。

  ■ 書かないこと
    - G検定の合格の有効期限（今回開いた JDLA のページで確かめていない）
    - AIB-C01 の問題数・受験料（ベータ試験の最中で変わるので、AIB のサイトの記事に任せる）
    - 「どちらが簡単か」のような、公式に根拠のない比べ
*/

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, Ext, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/sources";

const SLUG = "gk-vs-aif";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 同じスタディしけんの、AWS 認定 AI プラクティショナーの演習サイト */
const AIF_SITE = "https://aif.study-shiken.com";
/** 同じスタディしけんの、AWS 認定 AI Business Strategist の演習サイト */
const AIB_SITE = "https://aib.study-shiken.com";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "G検定と AIF-C01 は、どちらから受けるとよいですか？",
    answerText:
      "決まった順番はありません。AI のしくみや歴史、数理、法律まで広く学びたいなら G検定から始めるとよいでしょう。AWS のサービスを使って AI を活用する立場なら、AIF-C01 から始めると、勉強したことを仕事にすぐ使えます。",
  },
  {
    question: "G検定の勉強は AIF-C01 に役立ちますか？",
    answerText:
      "機械学習・ディープラーニング・生成 AI の考え方や、責任ある AI の考え方は、両方の試験に出てきます。ただし、AIF-C01 では AWS のサービス（Amazon Bedrock や Amazon SageMaker AI など）の知識も問われるので、その分の勉強が別に要ります。",
  },
  {
    question: "AIF-C01 にも計算の問題は出ますか？",
    answerText:
      "AIF-C01 の試験ガイドでは、AI/ML モデルの数学的または統計的な分析をすることは、受験者に求めないとされています。G検定は、シラバスに数理・統計の大項目があり、計算の問題も出ます。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.jdlaGeneral, SRC.jdlaStart, SRC.jdlaSyllabus, SRC.aifCertJa, SRC.aifGuideJa]}
      toc={[
        { id: "short", title: "ひとことで言うと" },
        { id: "basics", title: "試験の基本の比べ" },
        { id: "scope", title: "出題範囲の違い" },
        { id: "who", title: "向いている人" },
        { id: "aib", title: "ビジネスの判断を問う AIB-C01 という選び方" },
        { id: "practice", title: "このサイトとスタディしけんでの練習" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AI の資格として、G検定と AWS 認定 AI プラクティショナー（AIF-C01）を比べる人は多いと思います。
        この記事では、問われる力・出題範囲・試験の形式の違いを、JDLA と AWS の公式のページ（2026年12月13日に確認）をもとにまとめます。
      </p>

      <ArticleSection id="short" title="ひとことで言うと">
        <Bullets
          items={[
            "G検定：ディープラーニングを中心に、AI の歴史・しくみ・応用から、数理・統計、法律・倫理まで、特定の会社の製品によらない知識を広く問う検定（JDLA）",
            "AIF-C01：AI・機械学習・生成 AI の考え方と、AWS の AI サービスを使った活用の知識を問う認定（AWS）",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="basics" title="試験の基本の比べ">
        <ArticleTable
          caption="G検定と AIF-C01 の比べ（2026年12月13日の時点）"
          head={["比べること", "G検定", "AI プラクティショナー（AIF-C01）"]}
          rows={[
            ["実施", "一般社団法人日本ディープラーニング協会（JDLA）", "AWS"],
            ["問題数", "145問程度", "65問（うち15問は採点されない）"],
            ["時間", "オンライン 100分・会場 120分", "90分"],
            ["出題の形", "知識問題（多肢選択式）", "択一・複数選択・並べ替え・内容一致"],
            ["合格の基準", "公開されていない", "100〜1,000 の換算スコアで 700 以上"],
            ["受験料", "一般 13,200円・学生 5,500円（税込）", "100 USD"],
            ["受け方", "自宅などのオンライン、またはテストセンター", "ピアソン VUE のテストセンター、またはオンライン監督付きの試験"],
            ["認定の有効期間", "このサイトでは確かめていない（JDLA の案内で確かめてください）", "3年"],
          ]}
        />
        <p>
          G検定は問題数が多く、1問にかけられる時間が短い（オンライン試験で1問あたり平均約41秒）のが特徴です。
          AIF-C01 は、AWS のほかの認定と同じく、換算スコアで合否が決まります。
        </p>
      </ArticleSection>

      <ArticleSection id="scope" title="出題範囲の違い">
        <ArticleTable
          caption="出題範囲の比べ"
          head={["内容", "G検定", "AIF-C01"]}
          rows={[
            ["AI・機械学習・ディープラーニングの考え方", "出る（大項目 1〜6）", "出る（分野1・2）"],
            ["モデルのしくみ（活性化関数・CNN・Attention など）", "出る（大項目 4・5）", "モデルの開発やハイパーパラメータの調整は、受験者に求めない"],
            ["数理・統計の計算", "出る（大項目 8）", "モデルの数学的・統計的な分析は、受験者に求めない"],
            ["法律と契約", "日本の法律（個人情報保護法・著作権法など）と AI の契約（大項目 9）", "分野5で、セキュリティ・コンプライアンス・ガバナンスを扱う"],
            ["責任ある AI・倫理・ガバナンス", "出る（大項目 10）", "出る（分野4・5）"],
            ["AWS のサービス（Amazon Bedrock・Amazon SageMaker AI など）", "シラバスにない", "出る"],
          ]}
        />
        <p>AIF-C01 の分野と配点は、試験ガイドで次のように公開されています（G検定は、分野ごとの配点が公開されていません）。</p>
        <ArticleTable
          caption="AIF-C01 の分野と配点（採点対象の問題のうちの割合）"
          head={["分野", "配点"]}
          rows={[
            ["分野1：AI と ML の基礎", "20%"],
            ["分野2：GenAI の基礎", "24%"],
            ["分野3：基盤モデルの応用", "28%"],
            ["分野4：責任ある AI に関するガイドライン", "14%"],
            ["分野5：AI ソリューションのセキュリティ、コンプライアンス、ガバナンス", "14%"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="who" title="向いている人">
        <ArticleTable
          caption="向いている試験の目安（このサイトの考え方）"
          head={["こんな人", "向いている試験"]}
          rows={[
            ["AI のしくみ・歴史・数理から法律まで、広く体系的に学びたい人", "G検定"],
            ["AI を仕事に取り入れる企画・管理の立場で、日本の法律や倫理も押さえたい人", "G検定"],
            ["AWS を使っている、またはこれから AWS で AI を使う人", "AIF-C01"],
            ["生成 AI のサービスの選び方や使い方を、クラウドの実際に近い形で学びたい人", "AIF-C01"],
          ]}
        />
        <p>
          AIF-C01 の試験ガイドでは、AWS の AI/ML の技術に携わった経験が6か月以下の人が対象とされています。
          どちらの試験にも、機械学習・生成 AI・責任ある AI の考え方は共通して出てくるので、片方の勉強はもう片方の土台にもなります。
        </p>
      </ArticleSection>

      <ArticleSection id="aib" title="ビジネスの判断を問う AIB-C01 という選び方">
        <p>
          AWS には、AI に関わるビジネスの判断（使い道の選び方・価値の測り方・ガバナンスなど）を問う、AWS 認定 AI Business Strategist（AIB-C01）もあります。
          試験の形式や AIF-C01 との違いは、同じスタディしけんの
          <a href={`${AIB_SITE}/articles/aib-vs-aif`} className={LINK}>
            AIB-C01 と AIF-C01 の違いの記事
          </a>
          にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトとスタディしけんでの練習">
        <p>
          このサイトでは、G検定のオンライン試験と同じ 145問・100分の模擬試験と、10の分野ごとの練習を解けます。
          AIF-C01 の練習は、同じスタディしけんの
          <a href={AIF_SITE} className={LINK}>
            AWS 認定 AI プラクティショナーの演習（aif.study-shiken.com）
          </a>
          で、AIB-C01 の練習は
          <a href={AIB_SITE} className={LINK}>
            AWS 認定 AI Business Strategist の演習（aib.study-shiken.com）
          </a>
          でできます。どのサイトの問題もオリジナルで、実際の試験問題ではありません。
        </p>
        <p>
          試験の最新の案内は、<Ext href={SRC.jdlaGeneral.url}>JDLA の公式のページ（G検定）</Ext>と
          <Ext href={SRC.aifCertJa.url}>AWS の認定のページ（AIF-C01）</Ext>で確かめてください。
        </p>
        <ArticleCta title="G検定の分野別の練習から" href="/practice" label="分野別の練習の一覧へ">
          10の分野ごとに10問ずつ。各分野の第1回は、登録しなくても解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
