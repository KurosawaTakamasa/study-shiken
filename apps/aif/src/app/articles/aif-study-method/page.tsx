/*
  ================================================================
  /articles/aif-study-method：AWS 認定 AI プラクティショナーの勉強の進め方（2026-11-29 の SEO の対策 C）
  ================================================================
  対象者・前提の知識・範囲外の作業は、AWS の試験ガイドと認定のページ（src/lib/aws-sources.ts）で確かめたもの。
  勉強の進め方は、このサイトの使い方（分野別の練習 → 模擬試験 → 苦手な分野）の提案で、試験の公式の情報ではないと分かるように書く。
*/

import Link from "next/link";

import { ArticleCta, ArticlePage, ArticleSection, Bullets } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-study-method";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.guideJa, SRC.guideEn, SRC.certEn]}
      toc={[
        { id: "who", title: "どんな人向けの試験か" },
        { id: "prereq", title: "先に知っておきたい AWS の基本" },
        { id: "scope", title: "勉強しなくてよいこと（範囲外）" },
        { id: "steps", title: "このサイトでの進め方（4つの段階）" },
      ]}
    >
      <p>
        AWS 認定 AI プラクティショナー（AIF-C01）は、AI を「作る」力ではなく、AI と生成 AI を理解して「使い分ける」力を問う試験です。
        この記事では、試験ガイドに書かれた対象者と前提の知識を確かめたうえで、このサイトを使った勉強の進め方を提案します。
      </p>

      <ArticleSection id="who" title="どんな人向けの試験か">
        <p>
          試験ガイドが想定する受験者は、AWS の AI/ML の技術に触れた経験が 6か月以下で、AI/ML のしくみを使う（必ずしも作らない）人です。
          エンジニアに限らず、AI を使った企画や導入にかかわる人も対象に入ります。IT や AWS が初めての人には、AWS の認定のページが、
          先に AWS の基本を学ぶ講座（AWS Cloud Practitioner Essentials など）から始めることを勧めています。
        </p>
      </ArticleSection>

      <ArticleSection id="prereq" title="先に知っておきたい AWS の基本">
        <p>試験ガイドは、次のような AWS の基本に慣れていることを勧めています。</p>
        <Bullets
          items={[
            "主なサービス：Amazon EC2・Amazon S3・AWS Lambda・Amazon Bedrock・Amazon SageMaker AI",
            "AWS の責任共有モデル（AWS と利用者が、それぞれ何を守るか）",
            "AWS Identity and Access Management（IAM）による権限の管理",
            "AWS のサービスの料金の考え方",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="scope" title="勉強しなくてよいこと（範囲外）">
        <p>試験ガイドは、次の作業を「受験者の範囲外」として挙げています（すべてではない、とされています）。深入りしすぎないようにしましょう。</p>
        <Bullets
          items={[
            "AI/ML のモデルやアルゴリズムを、コードで作ること",
            "データエンジニアリングや特徴量エンジニアリングを行うこと",
            "ハイパーパラメータの調整やモデルの最適化を行うこと",
            "AI/ML のパイプラインや基盤を作って動かすこと",
            "モデルの数学的・統計的な分析を行うこと",
            "セキュリティやコンプライアンスの手順、ガバナンスの決まりを自分で作って導入すること",
          ]}
        />
        <p>
          ただし「用語の意味」と「どんなときに使うか」は問われます。たとえばハイパーパラメータを自分で調整する力は要りませんが、
          ハイパーパラメータが何かは知っておく必要があります。
        </p>
      </ArticleSection>

      <ArticleSection id="steps" title="このサイトでの進め方（4つの段階）">
        <p>ここからは、このサイトを使った進め方の提案です（AWS の公式の勉強法ではありません）。</p>
        <Bullets
          items={[
            <>
              1. 出題範囲を知る：「
              <Link href="/articles/aif-domains" className={LINK}>
                出題範囲の5つの分野で問われること
              </Link>
              」で、全体の地図をつかむ
            </>,
            <>
              2. 分野ごとに解く：「
              <Link href="/practice" className={LINK}>
                分野別の練習
              </Link>
              」で、1回10問ずつ。間違えた問題は解説で理由を確かめる。配点の大きい分野3・分野2から始めると効率がよい
            </>,
            "3. 模擬試験で通しで解く：65問・90分で、時間の使い方と分野別の正答率を確かめる",
            "4. 苦手な分野をつぶす：マイページの「いちばん苦手な分野」と、1問ずつのモード（前に間違えた問題から出る）で復習する",
          ]}
        />
        <p>
          合格の目安は「
          <Link href="/articles/aif-passing-score" className={LINK}>
            合格点 700 の意味
          </Link>
          」を参考にしてください。
        </p>
        <ArticleCta title="分野別の練習から始める" href="/practice" label="分野別の練習を見る">
          各分野の練習の第1回は、登録しなくても解けます。無料の登録をすると、すべての回と1問ずつのモードが使え、結果が記録に残ります。
        </ArticleCta>
      </ArticleSection>
    </ArticlePage>
  );
}
