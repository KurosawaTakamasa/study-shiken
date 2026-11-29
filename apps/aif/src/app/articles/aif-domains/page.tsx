/*
  ================================================================
  /articles/aif-domains：出題範囲の5つの分野で問われること（2026-11-29 の SEO の対策 C）
  ================================================================
  分野の名前と配点は日本語の試験ガイド、各分野の課題（Task Statement）は英語の試験ガイドの見出しを、このサイトで日本語にしたもの。
  「この分野の練習」へのリンクは、各分野の練習の第1回（登録なしで解ける）を指す。
  問題プールの正解・解説は書かない（記事はだれでも読めるため。CLAUDE.md のルール1）。
*/

import { DOMAINS } from "@study-shiken/aif-core/domains";
import Link from "next/link";

import { ArticlePage, ArticleSection, Bullets } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aif-domains";
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/**
 * 分野ごとの課題（英語の試験ガイドの Task Statement の見出しを、このサイトで日本語にしたもの）と、学ぶときの要点。
 * 要点は、このサイトの問題のテーマ（content/questions の topic）から、よく出る考え方をまとめた。
 */
const DETAIL: Record<number, { tasks: string[]; points: string[] }> = {
  1: {
    tasks: [
      "1.1 AI の基本的な考え方と用語を説明する",
      "1.2 AI の実際の使いどころを見分ける",
      "1.3 AI/ML の開発のライフサイクルを説明する",
    ],
    points: [
      "AI・機械学習・深層学習・生成 AI の関係、教師あり・教師なし・強化学習などの学習の種類",
      "AI を使うべき場面と、使わないほうがよい場面（ルールで決められる処理など）",
      "データの準備から学習・評価・運用・再学習までの流れと、Amazon SageMaker AI の役割",
    ],
  },
  2: {
    tasks: [
      "2.1 生成 AI（GenAI）の基本的な考え方を説明する",
      "2.2 ビジネスの課題に対する生成 AI の得意なことと限界を理解する",
      "2.3 生成 AI のアプリを作るための AWS の基盤と技術を説明する",
    ],
    points: [
      "トークン・埋め込み（ベクトル）・基盤モデル・プロンプトなどの用語",
      "ハルシネーション（もっともらしい誤り）、出力が毎回同じとは限らないこと、費用と速さの考え方",
      "Amazon Bedrock などのサービスで生成 AI を使う利点（自分でモデルを用意しなくてよい など）",
    ],
  },
  3: {
    tasks: [
      "3.1 基盤モデルを使うアプリの設計で考えることを説明する",
      "3.2 効果的なプロンプトエンジニアリングの手法を選ぶ",
      "3.3 基盤モデルの学習とファインチューニングの流れを説明する",
      "3.4 基盤モデルの性能を評価する方法を説明する",
    ],
    points: [
      "モデルの選び方（費用・速さ・入力できる長さ）、RAG（検索拡張生成）とベクトルの保存先、エージェント",
      "ゼロショット・フューショット・思考の連鎖などのプロンプトの手法と、プロンプトインジェクションへの備え",
      "プロンプトの工夫・RAG・ファインチューニング・継続的な事前学習の使い分け",
      "人による評価と、自動の評価の指標（例：要約の評価に使う ROUGE など）",
    ],
  },
  4: {
    tasks: ["4.1 責任ある AI システムの開発を説明する", "4.2 透明で説明できるモデルの大切さを認識する"],
    points: [
      "公平さ・偏り（バイアス）・安全性・プライバシーなど、責任ある AI の観点",
      "Amazon Bedrock のガードレールなど、望ましくない出力を防ぐしくみ",
      "モデルの判断の理由を説明できること（説明可能性）と、性能とのかね合い",
    ],
  },
  5: {
    tasks: ["5.1 AI システムを安全にする方法を説明する", "5.2 AI システムのガバナンスとコンプライアンスの決まりを認識する"],
    points: [
      "IAM による権限の管理、暗号化、ログの記録、AWS の責任共有モデル",
      "データの扱い（保存・保持・出どころ）の管理と、監査に使うサービス（AWS CloudTrail・AWS Config など）",
    ],
  },
};

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.guideJa, SRC.guideEn]}
      toc={DOMAINS.map((d) => ({ id: `domain-${d.id}`, title: `分野${d.id}：${d.name}（${d.weight}%）` }))}
    >
      <p>
        AWS 認定 AI プラクティショナー（AIF-C01）の出題範囲は5つの分野に分かれ、分野ごとに配点（採点される問題に占める割合）が決まっています。
        この記事では、試験ガイドに書かれた各分野の課題と、学ぶときの要点をまとめます。各分野の課題は、英語の試験ガイドの見出しを、このサイトで日本語にしたものです。
        試験の全体の形式は「
        <Link href="/articles/aif-overview" className={LINK}>
          AWS 認定 AI プラクティショナーとは
        </Link>
        」をご覧ください。
      </p>
      {DOMAINS.map((d) => {
        const detail = DETAIL[d.id];
        return (
          <ArticleSection key={d.id} id={`domain-${d.id}`} title={`分野${d.id}：${d.name}（${d.weight}%）`}>
            <p className="font-bold">試験ガイドの課題</p>
            <Bullets items={detail.tasks} />
            <p className="font-bold">学ぶときの要点</p>
            <Bullets items={detail.points} />
            <p>
              <Link href={`/sets/aif-p${d.id}-01`} className={LINK}>
                分野{d.id}の練習 第1回を解く（10問・登録なし）
              </Link>
            </p>
          </ArticleSection>
        );
      })}
    </ArticlePage>
  );
}
