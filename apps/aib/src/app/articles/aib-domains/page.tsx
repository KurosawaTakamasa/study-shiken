/*
  ================================================================
  /articles/aib-domains：AIB-C01 の出題範囲（4つの分野と配点で問われること）
  ================================================================
  分野の名前と配点、各分野のタスクとスキルは、AWS の試験ガイド（src/lib/aws-sources.ts の guideJa・guideDomain1〜4）で
  2026-12-03 に確かめたものだけを書く。下書きと、確かめたことの記録は docs/research/aws-aib/articles/aib-domains.md。
  試験ガイドの文をそのまま長く写さず、要旨を自分の言葉で書く（著作物の写しにしないため）。
  問題プールの問題の正解・解説は書かない（記事はだれでも読めるため。CLAUDE.md の「絶対に守るルール」1）。
*/

import Link from "next/link";

import { ArticleCta, ArticlePage, ArticleSection, ArticleTable, Bullets } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "aib-domains";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/**
 * 分野ごとの説明（章の見出し・主な内容・ひとことの説明・練習の回）。
 * 4つの章が同じ形になるので、配列にまとめて map で出す（1つずつ書くと、形がそろわなくなりやすいため）。
 */
const DOMAINS = [
  {
    id: 1,
    name: "AI の基礎とリテラシー",
    weight: 24,
    lead: "ビジネスの会話に必要な AI の基本を、正しく使い分けられるかが問われます。",
    items: [
      "アルゴリズム・モデル・学習（training）・推論（inference）といった用語の意味",
      "AI・機械学習（ML）・生成 AI の違い",
      "構造化データと非構造化データの違いと、データの質が結果を左右する理由",
      "ルールベースの自動化で足りる場面と、AI を使うべき場面の見分け",
      "AI エージェントの特徴（自律性、ツールの利用、エージェントどうしの連携 など）",
      "モデルのドリフト（使っているうちに性能が変わること）と、使い始めたあとの監視の大切さ",
      "シャドー AI（会社が認めていない AI の利用）のリスクと、使ってよいツールの一覧を示す対策",
      "プロンプトの基本、トークンの上限・コンテキストウィンドウ、RAG やファインチューニング",
      "国際的な規格の名前（ISO/IEC 23053、ISO/IEC 42001）",
    ],
    note: "技術の深い話ではなく、「この場面でどの手段が合うか」を判断できるかが中心です。たとえば、決まった手順で判断できる作業に、わざわざ AI を使う必要はありません。",
  },
  {
    id: 2,
    name: "AI 戦略とビジネス価値の創造",
    weight: 28,
    lead: "いちばん配点の大きい分野です。「何に AI を使うか」「価値をどう示すか」が問われます。",
    items: [
      "部門ごと（顧客対応、営業・マーケティング、研究開発、ソフトウェア開発 など）の効果の大きい使い道を見つけ、事業の成果と結び付ける",
      "作る・買う・組む（build-buy-partner）の判断。予算、期間、社内の力、ベンダーの提案、規制への対応を比べる",
      "価値・実現のしやすさ・持続性・戦略との合い方で優先順位を付け、広げる・止める・やめるを決める",
      "AI が向いていない課題を見分ける",
      "業務を AI に移すとき・AI の基盤を乗り換えるときに考えること（事業の継続、費用、データの準備、性能への影響）",
      "KPI、導入前のベースライン、ROI、先行指標、基本的なコスト管理",
      "競争の状況から AI の利点を見つけ、投資の大きさを決める",
    ],
    note: "KPI と ROI については、記事「AI の価値の測り方」でくわしく説明しています。",
    article: "aib-roi-kpi",
  },
  {
    id: 3,
    name: "AI ガバナンスと責任ある AI リーダーシップ",
    weight: 24,
    lead: "AI を安全に、信頼される形で使うための判断が問われます。",
    items: [
      "公平性・説明可能性・プライバシー・安全性・透明性・堅牢性などの観点を、場面にあてはめる",
      "事業の目標と責任ある AI がぶつかるときのトレードオフ",
      "計画の早い段階から責任ある AI を組み込む（governance by design）",
      "人の監督が必要な場面と、安全策（ハルシネーションの検出、ガードレール、上の人に回す基準）",
      "部門をまたいだメンバーと、責任の所在がはっきりしたガバナンスの体制",
      "規制面のリスク、アクセス制御とデータの保護",
      "AI のリスク分類の枠組みで、対応の優先順位を決める",
      "バイアスはいろいろな段階で入ること、有害な出力・知的財産（IP）・信頼性（ハルシネーション、データの質の低下、ドリフト）のリスク",
    ],
    note: "くわしくは記事「責任ある AI とガバナンス」で説明しています。",
    article: "aib-responsible-ai",
  },
  {
    id: 4,
    name: "ビジネス準備状況、リーダーシップ、AI トランスフォーメーション",
    weight: 24,
    lead: "組織として AI を広げるための準備と、人の変化の進め方が問われます。",
    items: [
      "経営陣の足並み、データの質、文化、技術の基盤、ガバナンスなどで準備の度合いを見る",
      "成熟度モデルで、今の段階（試行の段階〜全社への展開）を判断する",
      "人・プロセス・技術・ガバナンスの足りないところを見つけ、段階的な道筋を作る",
      "データの準備状況（質、使いやすさ、データのサイロ）と、データの持ち主・共有のルール",
      "経営層のスポンサー、AI チャンピオン（推進役）、部門をまたいだチーム",
      "社員の不安に向き合う透明な伝え方と、AI リテラシーを高める研修など",
      "人の役割を手作業から「AI の監督・AI との協働」へ移す",
      "段階（例：envision・experiment・launch・scale）を踏んで、短い成果から全社へ広げる",
      "AI の CoE（センター・オブ・エクセレンス）と、試行から本番への移り方",
    ],
    note: "準備をせずに全社へ広げる案や、一度に全部の部門へ入れる案は、順番を飛ばしていないかを疑ってみるとよいでしょう。",
  },
] as const;

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[
        SRC.guideJa,
        SRC.guideEn,
        SRC.guideDomain1,
        SRC.guideDomain2,
        SRC.guideDomain3,
        SRC.guideDomain4,
        SRC.guideInScope,
        SRC.guideOutOfScope,
        SRC.blog,
      ]}
      toc={[
        { id: "weights", title: "4つの分野と配点" },
        ...DOMAINS.map((d) => ({ id: `domain-${d.id}`, title: `分野${d.id}：${d.name}（${d.weight}%）` })),
        { id: "scope", title: "範囲に入るサービスと入らないもの" },
        { id: "tips", title: "分野ごとの学び方のヒント" },
      ]}
    >
      <p>
        AWS 認定 AI Business Strategist（試験コード AIB-C01）は、AI の取り組みを進める立場のビジネスの担当者に向けた認定です。
        この記事では、試験ガイドに書かれた4つの分野と配点、分野ごとに問われることを整理します。
      </p>

      <ArticleSection id="weights" title="4つの分野と配点">
        <p>試験ガイドでは、出題の範囲が4つの分野に分かれています。配点は「採点される問題の中での割合」です。</p>
        <ArticleTable
          caption="AIB-C01 の分野と配点（日本語版の試験ガイドの名前）"
          head={["分野", "配点"]}
          rows={DOMAINS.map((d) => [`分野${d.id}：${d.name}`, `${d.weight}%`])}
        />
        <p>
          いちばん大きいのは分野2（28%）で、ほかの3つは同じ 24% です。どの分野も4分の1ほどあるので、苦手な分野を残さないことが大切です。
        </p>
        <p>
          試験全体の特徴として、AWS の公式ブログは「実際のビジネスの場面を使った問題」になると説明しています。
          AWS のサービスは場面の背景として出てきますが、サービスの設定や構築のしかたは問われません。
        </p>
      </ArticleSection>

      {DOMAINS.map((d) => (
        <ArticleSection key={d.id} id={`domain-${d.id}`} title={`分野${d.id}：${d.name}（${d.weight}%）`}>
          <p>{d.lead}</p>
          <Bullets items={[...d.items]} />
          <p>
            {d.note}
            {"article" in d && (
              <>
                {" "}
                <Link href={`/articles/${d.article}`} className={LINK}>
                  記事を読む
                </Link>
              </>
            )}
          </p>
          <p>
            <Link href={`/sets/aib-p${d.id}-01`} className={LINK}>
              分野{d.id}の練習 第1回
            </Link>
            で、この分野の場面の問題を解けます（登録なし）。
          </p>
        </ArticleSection>
      ))}

      <ArticleSection id="scope" title="範囲に入るサービスと入らないもの">
        <p>試験ガイドが「対象」として挙げる AWS のサービス・枠組みは、次のとおりです。どれも基本的な使い方や、戦略のレベルで扱われます。</p>
        <ArticleTable
          caption="AIB-C01 の対象のサービス・枠組み"
          head={["分類", "サービス・枠組み"]}
          rows={[
            ["AI と機械学習", "Amazon Bedrock、Amazon SageMaker AI"],
            ["ビジネスインテリジェンス", "Amazon Quick"],
            ["クラウドの戦略とガバナンス", "AWS クラウド導入フレームワーク（AWS CAF）、AWS 責任共有モデル"],
            ["料金とコスト管理", "AI サービスの料金の形（使った量・インスタンス・席の数）、AWS Cost Explorer、AWS Marketplace、AWS Pricing Calculator"],
          ]}
        />
        <p>
          一方で、Amazon EC2・Amazon S3・IAM のポリシーの書き方などの、構築や設定の知識は対象外です。
          試験ガイドには、一覧にないサービスはすべて対象外で、どのサービスも設定・構築・管理のしかたは問わない、と書かれています。
        </p>
      </ArticleSection>

      <ArticleSection id="tips" title="分野ごとの学び方のヒント">
        <Bullets
          items={[
            "分野1：用語の意味を「ビジネスの人に説明できるか」で確かめる",
            "分野2：「価値 → 実現のしやすさ → 優先順位」の順に考えるくせをつける",
            "分野3：「リスクの大きさに合った対策か」を見る（やりすぎも、やらなさすぎも誤り）",
            "分野4：「順番を飛ばしていないか」を見る（準備をせずに全社へ広げる案は危ない）",
          ]}
        />
        <p>
          勉強の進め方は、記事「
          <Link href="/articles/aib-study-method" className={LINK}>
            勉強方法：おすすめの順番と公式の教材
          </Link>
          」にまとめています。
        </p>
        <ArticleCta title="分野ごとに練習する" href="/practice" label="分野別の練習の一覧へ">
          4つの分野ごとに、場面の問題を解けます。各分野の第1回は、登録しなくても解けます。
        </ArticleCta>
      </ArticleSection>
    </ArticlePage>
  );
}
