/*
  ================================================================
  /articles/aib-study-method：AIB-C01 の勉強方法（おすすめの順番と公式の教材）
  ================================================================
  公式の教材の名前と、試験の形式は、AWS の公式のページ（src/lib/aws-sources.ts）で 2026-12-03 に確かめたものだけを書く。
  下書きと確かめたことの記録は docs/research/aws-aib/articles/aib-study-method.md。

  ■ 書かないこと（公式に書かれていない・確かめられなかったため）
    - 勉強時間の目安（AWS は示していない）
    - Skill Builder の教材ごとの料金と中身（ページが画面を読み込む作りで、一覧まで読めなかった）
  「判断の型」は、公式のサンプル問題の傾向（docs/research/aws-aib/sample-trends-2026-12-03.md）を自分の言葉にしたもの。
  サンプルの問題文・場面は写さない（AWS の問題をそのまま載せないため）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aib-study-method";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "AWS のサービスの知識はどのくらい必要ですか？",
    answerText:
      "試験ガイドの対象は Amazon Bedrock、Amazon SageMaker AI、Amazon Quick、AWS CAF、料金とコストの道具などで、どれも基本的な使い方や戦略のレベルです。設定や構築のしかたは問われません。",
  },
  {
    question: "AI プラクティショナー（AIF-C01）を先に取ったほうがよいですか？",
    answerText:
      "必須ではありません。試験ガイドでは、ほかの AWS 認定は不要とされています。AI の用語にまだなじみがない人は、AIF-C01 の勉強が分野1の土台になります。",
  },
  {
    question: "勉強時間はどのくらい必要ですか？",
    answerText:
      "AWS は勉強時間の目安を示していません。AI を使うチームで（または一緒に）6か月ほど働いた経験がおすすめとされているので、経験がない人は、分野1の用語と分野4の組織の変え方に時間を多めにとるとよいでしょう。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.certJa, SRC.guideJa, SRC.guideInScope, SRC.skillBuilder, SRC.blog]}
      toc={[
        { id: "features", title: "まず知っておきたい試験の特徴" },
        { id: "steps", title: "おすすめの勉強の順番" },
        { id: "official", title: "公式の教材" },
        { id: "site", title: "このサイトの使い方" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 AI Business Strategist（AIB-C01）は、AI の技術ではなく「AI に関わるビジネスの判断」を問う試験です。
        そのため、用語を覚えるだけの勉強では点がとりにくく、場面を読んで判断する練習が欠かせません。
        この記事では、おすすめの勉強の順番と、公式の教材、このサイトの使い方を紹介します。
      </p>

      <ArticleSection id="features" title="まず知っておきたい試験の特徴">
        <Bullets
          items={[
            "場面の問題が中心：AWS の公式ブログによると、問題は実際のビジネスの場面を使った形です。",
            "AWS のサービスの設定は問われない：Amazon Bedrock などは出てきますが、戦略のレベルの理解で足ります。",
            "4つの分野がほぼ同じ重さ：分野2（AI 戦略とビジネス価値）が 28%、ほかは 24% ずつです。",
          ]}
        />
        <p>
          くわしい範囲は、記事「
          <Link href="/articles/aib-domains" className={LINK}>
            出題範囲：4つの分野と配点
          </Link>
          」で説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="steps" title="おすすめの勉強の順番">
        <h3 className="font-bold">1. 試験ガイドを読む</h3>
        <p>
          最初に、AWS の試験ガイドを通して読みます。日本語版があります。各分野の「タスク」と「スキル」の一覧が、そのまま出題範囲です。
          読みながら、知らない言葉に印を付けておくと、あとの勉強の地図になります。
        </p>

        <h3 className="font-bold">2. 分野1の用語を固める</h3>
        <p>
          分野1（AI の基礎とリテラシー）は、ほかの分野の問題を読むときの土台です。AI・機械学習・生成 AI の違い、学習と推論、
          RAG とファインチューニング、コンテキストウィンドウ、ドリフト、シャドー AI などを、「ビジネスの人に一文で説明できるか」で確かめます。
          AI プラクティショナー（AIF-C01）を勉強したことがある人は、この部分の多くを知っているはずです。
        </p>

        <h3 className="font-bold">3. 分野2〜4は「判断の型」で学ぶ</h3>
        <p>分野2〜4は、知識よりも判断の筋道が問われます。たとえば次のような考え方です。</p>
        <Bullets
          items={[
            "技術から入らず、事業の課題と価値から入る",
            "一度に全社へ広げず、小さく試して効果を測ってから広げる",
            "データに問題があるときは、モデルを変える前にデータを直す",
            "リスクの大きさに合った統制を選ぶ（すべてを止める・すべてを人が見る、は多くの場合やりすぎ）",
            "測る指標は、その業務の成果を表すものにする",
          ]}
        />
        <p>
          テーマ別に、「
          <Link href="/articles/aib-responsible-ai" className={LINK}>
            責任ある AI とガバナンス
          </Link>
          」「
          <Link href="/articles/aib-roi-kpi" className={LINK}>
            AI の価値の測り方（KPI・ROI）
          </Link>
          」の記事も用意しています。
        </p>

        <h3 className="font-bold">4. 場面の問題を解いて、まちがいの理由を確かめる</h3>
        <p>
          ある程度わかったら、問題を解きます。大事なのは正解の数よりも、まちがえた問題で「なぜその選択肢がよくないのか」を言葉にすることです。
          誤りの選択肢には、「順番を飛ばしている」「別の観点の対策になっている」「やりすぎ」などの型があります。
          型で覚えると、初めて見る場面でも判断しやすくなります。
        </p>

        <h3 className="font-bold">5. 時間を計って通しで解く</h3>
        <p>
          ベータ試験は 85問・170分で、1問あたり2分ほどです。場面の文を読む時間がかかるので、本番の前に、時間を計って通しで解く練習をしておくと安心です。
        </p>
      </ArticleSection>

      <ArticleSection id="official" title="公式の教材">
        <p>AWS が用意している教材は、次のとおりです（2026年12月3日の時点）。</p>
        <ArticleTable
          caption="AIB-C01 の公式の教材（2026年12月3日の時点）"
          head={["教材", "内容"]}
          rows={[
            ["試験ガイド", "出題範囲・形式・採点のしくみ。日本語版あり"],
            ["AWS Skill Builder の試験準備プラン（Exam Prep Plan）", "AIB-C01 向けの教材をまとめたページ"],
            ["公式の練習問題集（Official Practice Question Set）", "認定のページで紹介されている"],
            ["例題の解説（Walk-through Questions）・Meeting Simulator", "認定のページ・公式ブログで紹介されている"],
            ["AI Business Strategist 向けのデジタルコース", "公式ブログによると、4つの分野に対応する 13のモジュール"],
            ["公式の模擬試験（Official Practice Exam）", "ベータの間は提供されない"],
          ]}
        />
        <p>教材ごとの料金や受け方は、この記事では確かめていません。Skill Builder のページで確かめてください。</p>
      </ArticleSection>

      <ArticleSection id="site" title="このサイトの使い方">
        <p>
          このサイトでは、AIB-C01 の4つの分野に合わせた問題を、すべて無料で解けます。問題はこのサイトのオリジナルで、本番の問題や AWS の公式の問題ではありません。
        </p>
        <Bullets
          items={[
            <>
              <Link href="/practice" className={LINK}>
                分野別の練習
              </Link>
              ：苦手な分野だけをくり返し解けます
            </>,
            <>
              <Link href="/mock" className={LINK}>
                模擬試験
              </Link>
              ：ベータ試験と同じ 85問・170分で通しで解き、分野ごとの正答率を確かめられます
            </>,
            "解説：正解の理由と、ほかの選択肢がなぜよくないかを読めます",
          ]}
        />
        <ArticleCta title="まずは分野1から" href="/sets/aib-p1-01" label="分野1の練習 第1回を解く（登録なし）">
          場面の問題に慣れるために、土台になる分野1から始めるのがおすすめです。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
