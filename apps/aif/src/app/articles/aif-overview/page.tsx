/*
  ================================================================
  /articles/aif-overview：AWS 認定 AI プラクティショナー（AIF-C01）とは？（2026-11-29 の SEO の対策 C）
  ================================================================
  試験の形式・出題範囲・合格の条件・受け方をまとめた記事。数字はすべて AWS の公式のページ（src/lib/aws-sources.ts）で
  確かめたものだけを書き、末尾に出典を載せる。部品の使い方は src/components/article/ArticlePage.tsx。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-overview";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "AWS 認定 AI プラクティショナーは日本語で受験できますか？",
    answerText: "受験できます。AWS の認定のページの「提供言語」に日本語が入っています。",
  },
  {
    question: "プログラミングができなくても合格できますか？",
    answerText:
      "試験ガイドは、AI や ML のモデルやアルゴリズムを作ること（コードを書くこと）を、受験者に求めない作業として挙げています。プログラミングよりも、AI・生成 AI の考え方と AWS のサービスの使い分けが問われる試験です。",
  },
  {
    question: "認定の有効期間は？",
    answerText: "3年です。更新するには、そのときの最新の版の試験に合格するか、AWS 認定 機械学習エンジニア - アソシエイトを取得します。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.certJa, SRC.certEn, SRC.guideJa, SRC.guideEn]}
      toc={[
        { id: "what", title: "どんな試験か" },
        { id: "format", title: "試験の形式" },
        { id: "domains", title: "出題範囲（5つの分野）" },
        { id: "pass", title: "合格の条件" },
        { id: "how", title: "受け方と費用" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 AI プラクティショナー（試験の番号は AIF-C01）は、AI・機械学習（ML）・生成 AI の基本と、それを AWS
        でどう使うかを問う、入門の位置づけの認定です。この記事では、試験の形式・出題範囲・合格の条件・受け方を、AWS
        の公式の資料をもとにまとめます。
      </p>

      <ArticleSection id="what" title="どんな試験か">
        <p>
          AWS の認定のページは、対象を「AWS での AI/ML と生成 AI の基礎知識を証明したい人」としています。試験ガイドによると、想定する受験者は
          AWS の AI/ML の技術に触れた経験が 6か月以下で、AI/ML のしくみを「作る」人ではなく「使う」人です。
        </p>
        <p>
          そのため、モデルのコードを書く・特徴量を作る・ハイパーパラメータを調整する・パイプラインを組む、といった作業は、
          試験ガイドで「受験者の範囲外」とされています。問われるのは、用語と考え方、使いどころ、AWS のサービスの選び方です。
        </p>
      </ArticleSection>

      <ArticleSection id="format" title="試験の形式">
        <ArticleTable
          caption="AIF-C01 の形式（AWS の認定のページと試験ガイドより）"
          head={["項目", "内容"]}
          rows={[
            ["問題数", "65問（採点される 50問＋採点されない 15問。どれが採点されないかは分からない）"],
            ["試験時間", "90分"],
            ["問題の形式", "択一選択（4つから1つ）、複数選択（5つ以上から2つ以上）など"],
            ["スコア", "100〜1,000 のスケールスコア"],
            ["合格の基準", "700 以上"],
          ]}
        />
        <p>
          問題の形式は、英語の試験ガイドには択一選択と複数選択の2つが、日本語の試験ガイドにはそれに加えて「並べ替え」と「内容一致」が書かれています。
          どちらの形でも慌てないよう、選択肢の意味を正確に理解しておくのが近道です。答えなかった問題は不正解になり、当て推量で答えても減点はありません。
        </p>
      </ArticleSection>

      <ArticleSection id="domains" title="出題範囲（5つの分野）">
        <ArticleTable
          caption="5つの分野と配点（採点される問題に占める割合）"
          head={["分野", "名前", "配点"]}
          rows={[
            ["分野1", "AI と ML の基礎", "20%"],
            ["分野2", "GenAI の基礎", "24%"],
            ["分野3", "基盤モデルの応用", "28%"],
            ["分野4", "責任ある AI に関するガイドライン", "14%"],
            ["分野5", "AI ソリューションのセキュリティ、コンプライアンス、ガバナンス", "14%"],
          ]}
        />
        <p>
          いちばん配点が大きいのは分野3（基盤モデルの応用）で、プロンプトエンジニアリング、RAG（検索拡張生成）、ファインチューニング、
          モデルの評価などが入ります。分野ごとの中身は「
          <Link href="/articles/aif-domains" className={LINK}>
            出題範囲の5つの分野で問われること
          </Link>
          」でくわしく説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="pass" title="合格の条件">
        <p>
          スコアは 100〜1,000 で、700 以上が合格です。分野ごとの合格点（足切り）はなく、試験全体で 700 に届けば合格する「補整型」の採点です。
          スコアの計算方法は公開されていないため、「何問正解で合格」とは言い切れません。くわしくは「
          <Link href="/articles/aif-passing-score" className={LINK}>
            合格点 700 の意味
          </Link>
          」をご覧ください。
        </p>
      </ArticleSection>

      <ArticleSection id="how" title="受け方と費用">
        <Bullets
          items={[
            "受け方：ピアソン VUE のテストセンターか、オンライン監督付きの試験（自宅などで受ける）",
            "言語：日本語を含む複数の言語",
            "受験料：AWS の認定のページの表記は 100 USD（日本円の金額は、AWS の試験の料金のページで確かめる）",
            "有効期間：3年",
          ]}
        />
        <ArticleCta title="まずは模擬試験で今の力を確かめる" href="/sets/aif-mock-01" label="模擬試験 第1回を解く（登録なし）">
          本番と同じ 65問・90分。終わると分野別の正答率が出るので、どの分野から勉強するかを決められます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
