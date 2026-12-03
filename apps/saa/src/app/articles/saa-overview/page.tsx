/*
  ================================================================
  /articles/saa-overview：SAA-C03 とは？ 試験の形式・4つの分野・合格点・受け方（2026-12-03 の AWS-9）
  ================================================================
  数字は AWS の公式のページ（src/lib/aws-sources.ts。2026-12-03 に確かめた）に書かれていることだけを書く。
  トップのよくある質問（src/lib/faq.ts）と同じ事実なので、片方を直したら、もう片方も見直す。
  問題プールの問題の正解・解説は書かない（記事はだれでも読めるため）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, Ext, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "saa-overview";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "SAA-C03 の問題数と試験時間は？",
    answerText: "65問で、試験時間は130分です。65問のうち15問は採点されない問題ですが、どれが採点されないかは受験者には分かりません。",
  },
  {
    question: "受験料はいくらですか？",
    answerText: "150 USD（日本円では 20,000 円）です。1回の受験の料金で、税がかかる場合があります。",
  },
  {
    question: "日本語で受験できますか？",
    answerText: "できます。日本語のほか、英語・韓国語・中国語（簡体字・繁体字）などで受けられます。テストセンターでも、オンライン監督でも受けられます。",
  },
  {
    question: "認定の有効期間は？",
    answerText: "3年です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.certJa, SRC.certEn, SRC.guideJa, SRC.fees]}
      toc={[
        { id: "what", title: "どんな試験か" },
        { id: "format", title: "試験の形式（問題数・時間・出題の形）" },
        { id: "domains", title: "4つの分野と配点" },
        { id: "score", title: "合格の条件" },
        { id: "how", title: "受け方・受験料・有効期間" },
        { id: "next", title: "次に読む記事" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 ソリューションアーキテクト アソシエイト（試験コード SAA-C03）は、AWS のサービスを組み合わせて、
        要件に合うシステムの形（アーキテクチャ）を設計できるかを確かめる、アソシエイト（中級）の認定です。
        この記事では、試験の形式・出題範囲・合格の条件・受け方を、AWS の公式のページをもとにまとめます。
      </p>

      <ArticleSection id="what" title="どんな試験か">
        <p>
          試験ガイドによると、この試験は「ソリューションアーキテクトの役割を担う方」を対象に、AWS Well-Architected
          フレームワーク（AWS が示す、よい設計の考え方）に基づいて設計する力を確かめます。あわせて、次のことも問われます。
        </p>
        <Bullets
          items={[
            "今の要件と、これから見込まれる必要を満たすように、AWS のサービスを組み合わせて設計する",
            "安全で、障害に強く、速く、コストのむだが少ない設計にする",
            "今あるしくみを見直して、よくする点を見つける",
          ]}
        />
        <p>
          受験の対象として想定されているのは、AWS のサービスを使ったクラウドの設計の実務が1年以上ある人です。
          ただし、受験の条件ではありません。
        </p>
      </ArticleSection>

      <ArticleSection id="format" title="試験の形式（問題数・時間・出題の形）">
        <ArticleTable
          caption="SAA-C03 の形式（AWS の公式のページより）"
          head={["項目", "内容"]}
          rows={[
            ["問題数", "65問（採点される 50問＋採点されない 15問。どれが採点されないかは分からない）"],
            ["試験時間", "130分"],
            ["出題の形", "択一選択（4つから正解1つ）と、複数選択（5つ以上から正解2つ以上）"],
            ["答えなかった問題", "不正解。当て推量で答えても減点はない"],
            ["レベル", "アソシエイト"],
          ]}
        />
        <p>
          選択肢のまちがいは、「知識が足りないと選んでしまいそうな、もっともらしい答え」になっていると試験ガイドに書かれています。
          どれも動きそうに見える選択肢から、問題の条件にいちばん合うものを選ぶ試験です（読み方は「
          <Link href="/articles/saa-study-method" className={LINK}>
            勉強の進め方
          </Link>
          」の記事）。
        </p>
      </ArticleSection>

      <ArticleSection id="domains" title="4つの分野と配点">
        <ArticleTable
          caption="SAA-C03 の分野と配点（採点される問題に占める割合）"
          head={["分野", "配点"]}
          rows={[
            ["分野1：セキュアなアーキテクチャの設計", "30%"],
            ["分野2：レジリエントなアーキテクチャの設計", "26%"],
            ["分野3：高パフォーマンスなアーキテクチャの設計", "24%"],
            ["分野4：コストを最適化したアーキテクチャの設計", "20%"],
          ]}
        />
        <p>
          それぞれの分野で何が問われるかは、「
          <Link href="/articles/saa-domains" className={LINK}>
            SAA-C03 の出題範囲
          </Link>
          」の記事にまとめました。
        </p>
      </ArticleSection>

      <ArticleSection id="score" title="合格の条件">
        <p>
          結果は 100〜1,000 の換算スコアで示され、720 以上で合格です。分野ごとの合格点（足切り）はなく、試験全体のスコアで合否が決まります。
          換算のしかたは公開されていないため、「何問正解なら合格」とは言えません。くわしくは「
          <Link href="/articles/saa-passing-score" className={LINK}>
            合格点 720 の意味
          </Link>
          」の記事で説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="how" title="受け方・受験料・有効期間">
        <Bullets
          items={[
            "受け方：ピアソン VUE のテストセンター、またはオンライン監督（自宅などで、監督者がオンラインで見守る形）",
            "受験料：150 USD（日本円では 20,000 円。1回の受験の料金で、税がかかる場合がある）",
            "言語：日本語・英語・韓国語・中国語（簡体字・繁体字）など10の言語（イタリア語は 2026年12月31日のあとに終わると案内されている）",
            "英語で受けるとき：英語が母語でない人は、申し込むと試験時間が30分のびる（ESL +30）",
            "有効期間：3年",
          ]}
        />
        <p>
          申し込みは、AWS の認定のページから行います（
          <Ext href={SRC.certJa.url}>AWS の認定のページ</Ext>）。
        </p>
      </ArticleSection>

      <ArticleSection id="next" title="次に読む記事">
        <Bullets
          items={[
            <Link key="d" href="/articles/saa-domains" className={LINK}>
              SAA-C03 の出題範囲：4つの分野で問われること
            </Link>,
            <Link key="s" href="/articles/saa-study-method" className={LINK}>
              AWS SAA の勉強の進め方
            </Link>,
          ]}
        />
        <ArticleCta title="まず1つの分野から解いてみる" href="/sets/saa-p1-01" label="分野1の練習 第1回を解く（登録なし）">
          分野別の練習は、1つの分野から10問を、時間の制限なしで解けます。各分野の第1回は登録しなくても解けて、全問に解説があります。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
