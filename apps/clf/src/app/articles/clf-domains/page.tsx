/*
  ================================================================
  /articles/clf-domains：CLF-C02 の出題範囲（4つの分野と配点で問われること）（AWS-9）
  ================================================================
  分野と配点、各分野のタスク（何ができる必要があるか）は、AWS の日本語の試験ガイドの分野1〜4のページ
  （src/lib/aws-sources.ts。2026-12-03 に確認）を、自分の言葉で短くまとめたものです。試験ガイドの文をそのまま写さない。
  問題プールの問題の正解・解説は書かない（記事はだれでも読めるため）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "clf-domains";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "CLF-C02 でいちばん配点が大きい分野は？",
    answerText: "分野3「クラウドテクノロジーとサービス」で、採点される問題の 34% です。次が分野2「セキュリティとコンプライアンス」の 30% です。",
  },
  {
    question: "AWS のサービスは、どこまで覚える必要がありますか？",
    answerText:
      "試験ガイドには「対象の AWS サービス」と「対象外の AWS サービス」の一覧があります。CLF-C02 は設計や実装の力ではなく、サービスの役割と使いどころが分かるかを問う試験なので、まずは対象のサービスが「何のためのものか」を説明できることをめざすとよいでしょう。",
  },
  {
    question: "請求、料金、サポートの分野は配点が小さいので、あとまわしでよいですか？",
    answerText:
      "配点は 12% と小さめですが、料金のモデルやコストの管理、サポートプランは、ほかの分野の問題の中でも出てくる考え方です。分野ごとの足切りはありませんが、まったく手を付けないのはおすすめしません。",
  },
];

/**
 * 分野ごとの練習の第1回へのボタン（各分野の第1回は登録なしで解ける）。
 *
 * @param props.domain 分野の番号（1〜4）
 * @param props.name 分野の名前
 */
function PracticeCta({ domain, name }: { domain: number; name: string }) {
  return (
    <ArticleCta title={`分野${domain}を練習する`} href={`/sets/clf-p${domain}-01`} label={`分野${domain}の練習 第1回を解く（登録なし）`}>
      「{name}」から10問を、時間の制限なしで解けます。全問に解説つきです。
    </ArticleCta>
  );
}

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.guideJa, SRC.domain1, SRC.domain2, SRC.domain3, SRC.domain4]}
      toc={[
        { id: "weights", title: "4つの分野と配点" },
        { id: "domain1", title: "分野1：クラウドのコンセプト（24%）" },
        { id: "domain2", title: "分野2：セキュリティとコンプライアンス（30%）" },
        { id: "domain3", title: "分野3：クラウドテクノロジーとサービス（34%）" },
        { id: "domain4", title: "分野4：請求、料金、サポート（12%）" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 クラウドプラクティショナー（CLF-C02）の出題範囲は、4つの分野に分かれています。この記事では、試験ガイドの各分野の
        「タスク」（何ができる必要があるか）を、学ぶときの要点として短くまとめます。試験の全体の形式は「
        <Link href="/articles/clf-overview" className={LINK}>
          CLF-C02 とは？
        </Link>
        」をご覧ください。
      </p>

      <ArticleSection id="weights" title="4つの分野と配点">
        <ArticleTable
          caption="CLF-C02 の分野・配点・タスクの数"
          head={["分野", "配点", "タスクの数"]}
          rows={[
            ["分野1：クラウドのコンセプト", "24%", "4"],
            ["分野2：セキュリティとコンプライアンス", "30%", "4"],
            ["分野3：クラウドテクノロジーとサービス", "34%", "8"],
            ["分野4：請求、料金、サポート", "12%", "3"],
          ]}
        />
        <p>配点は「採点される問題のうちの割合」です。分野ごとに出る問題の数は、この割合に合わせて変わります。</p>
      </ArticleSection>

      <ArticleSection id="domain1" title="分野1：クラウドのコンセプト（24%）">
        <p>クラウドを使うと何がよくなるのか、という考え方の分野です。</p>
        <Bullets
          items={[
            "クラウドの利点：世界中のインフラをすぐに使えること、高可用性・伸縮性・俊敏性",
            "設計の原則：AWS Well-Architected フレームワークの6つの柱（運用上の優秀性・セキュリティ・信頼性・パフォーマンス効率・コスト最適化・持続可能性）と、その違い",
            "移行の利点と進め方：AWS クラウド導入フレームワーク（AWS CAF）の考え方と、移行の方法の選び方",
            "クラウドの経済性：固定費と変動費、オンプレミスでかかる費用、ライセンスの持ち込み（BYOL）とライセンス込みの違い、適切なサイズ、自動化、規模の経済",
          ]}
        />
        <PracticeCta domain={1} name="クラウドのコンセプト" />
      </ArticleSection>

      <ArticleSection id="domain2" title="分野2：セキュリティとコンプライアンス（30%）">
        <p>「だれが何を守るのか」と、AWS でアカウントやデータを守るしくみの分野です。</p>
        <Bullets
          items={[
            "責任共有モデル：AWS の責任・利用者の責任・共有の責任と、使うサービス（Amazon EC2・Amazon RDS・AWS Lambda など）によって責任の分け方が変わること",
            "セキュリティ・ガバナンス・コンプライアンス：コンプライアンスの情報の入手先（AWS Artifact など）、転送中と保管中の暗号化、監視と監査のサービス（Amazon CloudWatch・AWS CloudTrail・AWS Config など）",
            "アクセスの管理：IAM、ルートユーザーを守ることとルートユーザーにしかできない作業、最小権限の原則、IAM アイデンティティセンター、多要素認証（MFA）",
            "セキュリティの部品と情報源：AWS WAF・AWS Shield・Amazon GuardDuty などの役割、AWS Marketplace のセキュリティ製品、AWS Trusted Advisor",
          ]}
        />
        <PracticeCta domain={2} name="セキュリティとコンプライアンス" />
      </ArticleSection>

      <ArticleSection id="domain3" title="分野3：クラウドテクノロジーとサービス（34%）">
        <p>いちばん配点が大きく、タスクも8つと多い分野です。主なサービスの役割と使いどころを問います。</p>
        <Bullets
          items={[
            "使い方と運用：API・SDK・CLI・マネジメントコンソール・Infrastructure as Code（IaC）の使い分け、クラウド・ハイブリッド・オンプレミスの違い",
            "グローバルインフラ：リージョン・アベイラビリティーゾーン・エッジロケーションの関係、複数のアベイラビリティーゾーンで高可用性にする考え方、複数のリージョンを使う理由",
            "コンピューティング：Amazon EC2 のインスタンスタイプ、コンテナ（Amazon ECS・Amazon EKS）、サーバーレス（AWS Fargate・AWS Lambda）、自動スケーリング、ロードバランサー",
            "データベース：リレーショナル（Amazon RDS・Amazon Aurora）、NoSQL（Amazon DynamoDB）、インメモリ（Amazon ElastiCache）と、移行の道具（AWS DMS・AWS SCT）",
            "ネットワーク：VPC の部品、ネットワーク ACL とセキュリティグループ、Amazon Route 53、AWS への接続（AWS VPN・AWS Direct Connect）",
            "ストレージ：Amazon S3 とストレージクラス、ブロック（Amazon EBS・インスタンスストア）、ファイル（Amazon EFS・Amazon FSx）、AWS Storage Gateway、ライフサイクルポリシー、AWS Backup",
            "AI/ML と分析：Amazon SageMaker AI・Amazon Lex などの AI/ML のサービスと、Amazon Athena・Amazon Kinesis・AWS Glue などの分析のサービス",
            "そのほか：アプリケーションの連携（Amazon EventBridge・Amazon SNS・Amazon SQS）、Amazon Connect・Amazon SES、開発の道具、エンドユーザーコンピューティング、AWS Amplify、AWS IoT Core など",
          ]}
        />
        <PracticeCta domain={3} name="クラウドテクノロジーとサービス" />
      </ArticleSection>

      <ArticleSection id="domain4" title="分野4：請求、料金、サポート（12%）">
        <p>お金とサポートの分野です。配点は小さめですが、用語の区別がはっきり問われます。</p>
        <Bullets
          items={[
            "料金のモデル：オンデマンド・リザーブドインスタンス・スポットインスタンス・Savings Plans・専有ホスト・ハードウェア専有インスタンス・キャパシティーの予約の使い分け、データ転送の料金、ストレージの料金",
            "請求・予算・コストの管理：AWS Budgets・AWS Cost Explorer・AWS 料金見積りツール、AWS Organizations の一括請求、コスト配分タグと請求レポート",
            "技術資料とサポート：ドキュメントやホワイトペーパー、AWS re:Post などの情報源、サポートプラン（ベーシック・ビジネスサポート+・エンタープライズサポート・Unified Operations など）、AWS Trusted Advisor・AWS Health Dashboard、AWS パートナー",
          ]}
        />
        <p>
          サポートプランの名前は、今の試験ガイドに書かれている名前で覚えるのが確実です。古い資料の名前と違うことがあるので、試験ガイドの分野4のページで確かめてください。
        </p>
        <PracticeCta domain={4} name="請求、料金、サポート" />
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
