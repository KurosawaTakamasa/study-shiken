/*
  ================================================================
  /articles/dva-overview：DVA-C03 とは？ 試験の形式・4つの分野・合格点・受け方（2026-12-21 の DVA-5）
  ================================================================
  数字は AWS の公式のページ（src/lib/aws-sources.ts。2026-12-21 に確かめた）に書かれていることだけを書く。
  トップのよくある質問（src/lib/faq.ts）と同じ事実なので、片方を直したら、もう片方も見直す。
  問題プールの問題の正解・解説は書かない（記事はだれでも読めるため）。
  SAA の同じ記事（apps/saa/src/app/articles/saa-overview/page.tsx）と同じ組み立てにしている。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, Ext, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "dva-overview";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "DVA-C03 の問題数と試験時間は？",
    answerText: "65問で、試験時間は130分です。65問のうち15問は採点されない問題ですが、どれが採点されないかは受験者には分かりません。",
  },
  {
    question: "受験料はいくらですか？",
    answerText: "150 USD（日本円では 20,000 円）です。アソシエイトの試験の1回分の料金です。",
  },
  {
    question: "日本語で受験できますか？",
    answerText:
      "できます。英語・日本語・韓国語・ポルトガル語（ブラジル）・中国語（簡体字）・スペイン語（ラテンアメリカ）で受けられます。テストセンターでも、オンライン監督でも受けられます。",
  },
  {
    question: "認定の有効期間は？",
    answerText:
      "3年です。有効期限の前に、この試験の最新の版に合格するか、AWS Certified DevOps Engineer - Professional を取ると、再認定されます。",
  },
  {
    question: "DVA-C02 で勉強した内容は使えますか？",
    answerText:
      "ほとんど使えます。分野の名前や多くの内容は同じです。ただし配点が変わり、AI を使った開発や AI のサービスを安全に使う内容が新しく入りました。違いは「DVA-C02 と DVA-C03 の違い」の記事にまとめました。",
    answer: (
      <>
        ほとんど使えます。分野の名前や多くの内容は同じです。ただし配点が変わり、AI を使った開発や AI のサービスを安全に使う内容が新しく入りました。違いは「
        <Link href="/articles/dva-c02-c03" className={LINK}>
          DVA-C02 と DVA-C03 の違い
        </Link>
        」の記事にまとめました。
      </>
    ),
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
        AWS 認定 デベロッパー アソシエイト（試験コード DVA-C03）は、AWS の上で動くアプリを作り、テストし、デプロイし、
        直す力を確かめる、アソシエイト（中級）の認定です。2026年12月1日から、新しい版の DVA-C03 になりました。
        この記事では、試験の形式・出題範囲・合格の条件・受け方を、AWS の公式のページをもとにまとめます。
      </p>

      <ArticleSection id="what" title="どんな試験か">
        <p>
          試験ガイドによると、この試験は「デベロッパーの役割を担う方」を対象に、AWS のクラウドで動くアプリの開発・テスト・デプロイ・デバッグ
          （まちがいを見つけて直すこと）の力を確かめます。DVA-C03 からは、AI を使った開発の道具も含まれます。あわせて、次のことも問われます。
        </p>
        <Bullets
          items={[
            "AWS の上でアプリを作り、速く・安く動くようにする",
            "AI の道具を使ってアプリを作る",
            "CI/CD（コードの変更を自動でテストし、届けるしくみ）でアプリをまとめて、デプロイする",
            "アプリのコードとデータを守る",
            "アプリの問題を見つけて直す",
          ]}
        />
        <p>
          受験の対象として想定されているのは、AWS のサービスを使ったアプリの開発と保守の実務が1年以上ある人です。ただし、受験の条件ではありません。
          反対に、システム全体の設計（マイクロサービスやデータベースの設計など）、CI/CD のパイプラインの設計、IAM のユーザーとグループの管理、
          サーバーの管理などは、この試験の範囲の外だと書かれています。設計を問うのは
          ソリューションアーキテクト アソシエイト（SAA）のほうで、DVA は「コードを書いて動かす人」の目線の試験です。
        </p>
      </ArticleSection>

      <ArticleSection id="format" title="試験の形式（問題数・時間・出題の形）">
        <ArticleTable
          caption="DVA-C03 の形式（AWS の公式のページより）"
          head={["項目", "内容"]}
          rows={[
            ["問題数", "65問（採点される 50問＋採点されない 15問。どれが採点されないかは分からない）"],
            ["試験時間", "130分"],
            ["出題の形", "択一選択（4つから正解1つ）と、複数選択（5つ以上から正解2つ以上。全部当てて点になる）"],
            ["答えなかった問題", "不正解。当て推量で答えても減点はない"],
            ["レベル", "アソシエイト"],
          ]}
        />
        <p>
          130分で65問なので、1問にかけられるのは2分ほどです。DVA では、コードや設定、エラーのログを読んで答える問題がよく出ます。
          読み方のこつは「
          <Link href="/articles/dva-study-method" className={LINK}>
            勉強の進め方
          </Link>
          」の記事で説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="domains" title="4つの分野と配点">
        <ArticleTable
          caption="DVA-C03 の分野と配点（採点される問題に占める割合）"
          head={["分野", "配点"]}
          rows={[
            ["分野1：AWS のサービスによる開発", "30%"],
            ["分野2：セキュリティ", "26%"],
            ["分野3：テストとデプロイ", "22%"],
            ["分野4：トラブルシューティングと最適化", "22%"],
          ]}
        />
        <p>
          それぞれの分野で何が問われるかは、「
          <Link href="/articles/dva-domains" className={LINK}>
            DVA-C03 の出題範囲
          </Link>
          」の記事にまとめました。前の版（DVA-C02）からの変化は「
          <Link href="/articles/dva-c02-c03" className={LINK}>
            DVA-C02 と DVA-C03 の違い
          </Link>
          」の記事にあります。
        </p>
      </ArticleSection>

      <ArticleSection id="score" title="合格の条件">
        <p>
          結果は 100〜1,000 の換算スコアで示され、720 以上で合格です。分野ごとの合格点（足切り）はなく、試験全体のスコアで合否が決まります。
          換算のしかたは公開されていないため、「何問正解なら合格」とは言えません。このサイトの模擬試験では、正答率 72% を目安にしています。
        </p>
      </ArticleSection>

      <ArticleSection id="how" title="受け方・受験料・有効期間">
        <Bullets
          items={[
            "受け方：ピアソン VUE のテストセンター、またはオンライン監督（自宅などで、監督者がオンラインで見守る形）",
            "受験料：150 USD（日本円では 20,000 円）",
            "言語：英語・日本語・韓国語・ポルトガル語（ブラジル）・中国語（簡体字）・スペイン語（ラテンアメリカ）",
            "英語で受けるとき：英語が母語でない人は、申し込むと試験時間が30分のびる（ESL +30）",
            "有効期間：3年（最新の版に合格するか、DevOps Engineer - Professional を取ると再認定）",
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
            <Link key="d" href="/articles/dva-domains" className={LINK}>
              DVA-C03 の出題範囲：4つの分野で問われること
            </Link>,
            <Link key="c" href="/articles/dva-c02-c03" className={LINK}>
              DVA-C02 と DVA-C03 の違い
            </Link>,
            <Link key="s" href="/articles/dva-study-method" className={LINK}>
              AWS DVA の勉強の進め方
            </Link>,
          ]}
        />
        <ArticleCta title="まず1つの分野から解いてみる" href="/sets/dva-p1-01" label="分野1の練習 第1回を解く（登録なし）">
          分野別の練習は、1つの分野から10問を、時間の制限なしで解けます。各分野の第1回は登録しなくても解けて、全問に解説があります。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
