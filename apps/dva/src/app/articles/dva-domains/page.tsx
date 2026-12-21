/*
  ================================================================
  /articles/dva-domains：DVA-C03 の出題範囲（4つの分野のタスクと、範囲に入るサービス）（2026-12-21 の DVA-5）
  ================================================================
  タスクと範囲のサービスは、AWS の試験ガイド（src/lib/aws-sources.ts の domain1〜4・inScope・outOfScope。2026-12-21 に確かめた）を、
  自分の言葉で短くまとめたもの。試験ガイドの文をそのまま長く写さない（読みやすさのためと、AWS の文章の転載を避けるため）。
  問題プールの問題の正解・解説は書かない（記事はだれでも読めるため）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "dva-domains";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "いちばん配点が大きい分野は？",
    answerText: "分野1「AWS のサービスによる開発」で、採点される問題の30%です。次が分野2「セキュリティ」の26%、分野3と分野4がそれぞれ22%です。",
  },
  {
    question: "65問のうち、各分野から何問くらい出ますか？",
    answerText:
      "公式には問題の数は示されていません。配点の割合で65問を分けると、分野1が約20問、分野2が約17問、分野3と分野4が約14問ずつです。このサイトの模擬試験も、この数で組んでいます。",
  },
  {
    question: "Amazon Bedrock や Kiro も範囲ですか？",
    answerText:
      "はい。DVA-C03 では、Amazon Bedrock・Amazon Bedrock AgentCore・Amazon Quick・Kiro が範囲のサービスに入りました。ただし、基盤モデルの選び方やプロンプトの設計、RAG の設計は範囲の外と書かれています。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={SOURCES_CHECKED}
      sources={[SRC.guideJa, SRC.domain1, SRC.domain2, SRC.domain3, SRC.domain4, SRC.inScope, SRC.outOfScope]}
      toc={[
        { id: "overview", title: "4つの分野と配点" },
        { id: "d1", title: "分野1：AWS のサービスによる開発（30%）" },
        { id: "d2", title: "分野2：セキュリティ（26%）" },
        { id: "d3", title: "分野3：テストとデプロイ（22%）" },
        { id: "d4", title: "分野4：トラブルシューティングと最適化（22%）" },
        { id: "services", title: "範囲に入るサービス・入らないサービス" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 デベロッパー アソシエイト（DVA-C03）の問題は、4つの分野から出ます。分野はさらに「タスク」に分かれていて、
        試験ガイドにはタスクごとに問われる力（スキル）が並んでいます。この記事では、それを分野ごとの表にまとめ、勉強のときに押さえたい点を添えます。
        試験の全体は「
        <Link href="/articles/dva-overview" className={LINK}>
          DVA-C03 とは？
        </Link>
        」の記事をご覧ください。
      </p>

      <ArticleSection id="overview" title="4つの分野と配点">
        <ArticleTable
          caption="DVA-C03 の分野・配点・タスクの数"
          head={["分野", "配点", "タスク"]}
          rows={[
            ["分野1：AWS のサービスによる開発", "30%", "3つ（1.1〜1.3）"],
            ["分野2：セキュリティ", "26%", "3つ（2.1〜2.3）"],
            ["分野3：テストとデプロイ", "22%", "3つ（3.1〜3.3）"],
            ["分野4：トラブルシューティングと最適化", "22%", "3つ（4.1〜4.3）"],
          ]}
        />
        <p>配点は「採点される問題に占める割合」です。合否は試験全体のスコアで決まり、分野ごとの足切りはありません。</p>
      </ArticleSection>

      <ArticleSection id="d1" title="分野1：AWS のサービスによる開発（30%）">
        <ArticleTable
          caption="分野1のタスクと要点"
          head={["タスク", "問われること（要約）"]}
          rows={[
            [
              "1.1 AWS で動くアプリのコードを書く",
              "部品どうしを疎結合にする（SQS・SNS・EventBridge）、同期と非同期の使い分け、バックオフつきの再試行、API の作成、SDK での呼び出し、ストリーミングのデータ、AI の道具でのコードの生成・レビュー、AWS の AI サービスをアプリに組み込む",
            ],
            [
              "1.2 Lambda のコードを書く",
              "VPC の中のリソースへのアクセス、環境変数とメモリ・同時実行数・タイムアウト・レイヤーなどの設定、失敗したイベントの送り先（送信先・デッドレターキュー）、API Gateway や DynamoDB とのつなぎ方",
            ],
            [
              "1.3 データストアを使う",
              "S3 のライフサイクルや TTL でのデータの片付け、使い方に合うデータストア（ElastiCache・DynamoDB・S3・RDS）とキャッシュの選び方、DynamoDB のキー・整合性・クエリとスキャン・インデックス",
            ],
          ]}
        />
        <p>
          配点がいちばん大きい分野です。Lambda と DynamoDB は、それぞれ「
          <Link href="/articles/dva-lambda" className={LINK}>
            Lambda の要点
          </Link>
          」「
          <Link href="/articles/dva-dynamodb" className={LINK}>
            DynamoDB の要点
          </Link>
          」の記事でくわしく説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="d2" title="分野2：セキュリティ（26%）">
        <ArticleTable
          caption="分野2のタスクと要点"
          head={["タスク", "問われること（要約）"]}
          rows={[
            [
              "2.1 認証と認可",
              "ID フェデレーション、細かいアクセス許可・一時的なトークン・MFA、プログラムからのアクセスの設定、S3 と CloudFront の署名付き URL、IAM ロールを引き受ける（AssumeRole）",
            ],
            [
              "2.2 暗号化と機密データ",
              "保管中と転送中の暗号化、ACM・Private CA での証明書、クライアント側とサーバー側の暗号化、KMS の鍵での暗号化と復号、個人情報の見つけ方と隠し方、Secrets Manager での秘密情報の管理",
            ],
            [
              "2.3 AI サービスを使うときの危険（C03 で新しく入った）",
              "AI サービスへのアクセスの管理、VPC エンドポイントでの私的な接続、入出力のフィルター（機密情報の検出・プロンプトインジェクションへの対策など）、AI エージェントの道具の使い方の認可と人の承認、ログの中の機密情報の保護",
            ],
          ]}
        />
        <p>
          コードの中にアクセスキーを書かず、IAM ロールの一時的な認証情報を使う、というのがこの分野の土台の考え方です。
          タスク 2.3 は DVA-C03 で新しく入ったタスクです（「
          <Link href="/articles/dva-c02-c03" className={LINK}>
            DVA-C02 と DVA-C03 の違い
          </Link>
          」）。
        </p>
      </ArticleSection>

      <ArticleSection id="d3" title="分野3：テストとデプロイ（22%）">
        <ArticleTable
          caption="分野3のタスクと要点"
          head={["タスク", "問われること（要約）"]}
          rows={[
            [
              "3.1 デプロイするものを用意する",
              "依存するものの管理、ECR でのコンテナイメージの作成とタグ・ライフサイクル、環境ごとの設定（AppConfig・Parameter Store・Secrets Manager）、API Gateway のステージ",
            ],
            [
              "3.2 テストを作って自動にする",
              "SAM・CDK・CloudFormation でのテスト、モックの API、JSON のテスト用のイベント、Lambda のエイリアスや API Gateway のステージでの環境、AI の道具でのテストの生成",
            ],
            [
              "3.3 CI/CD でデプロイする",
              "Lambda のパッケージ（.zip・コンテナイメージ・レイヤー）、ECS・EKS へのデプロイ、SAM・CloudFormation のテンプレート、CodeDeploy・CodePipeline、ブルー/グリーン・カナリア・ローリング、ロールバック",
            ],
          ]}
        />
        <p>
          デプロイの方式（ブルー/グリーン・カナリアなど）の違いは、「
          <Link href="/articles/dva-deployment" className={LINK}>
            デプロイの方式
          </Link>
          」の記事にまとめました。
        </p>
      </ArticleSection>

      <ArticleSection id="d4" title="分野4：トラブルシューティングと最適化（22%）">
        <ArticleTable
          caption="分野4のタスクと要点"
          head={["タスク", "問われること（要約）"]}
          rows={[
            [
              "4.1 原因を調べる",
              "コードとサービスのつなぎ目のデバッグ、メトリクス・ログ・トレースを読む、ログを検索する、デプロイの失敗をログから調べる、AI の道具でのエラーの分析",
            ],
            [
              "4.2 ログ・メトリクス・トレースを仕込む",
              "構造化したログ、カスタムメトリクスを出すコード、上限やデプロイの完了を知らせるアラーム、X-Ray などでのトレース、ヘルスチェック",
            ],
            [
              "4.3 性能とコストをよくする",
              "同時実行（Lambda のプロビジョニングされた同時実行・Auto Scaling・接続のプール）、メモリと処理の力、SQS・SNS のメッセージ、ElastiCache・DAX・CloudFront のキャッシュ、CloudWatch での遅いところ探し",
            ],
          ]}
        />
        <p>
          この分野の問題は、エラーのメッセージやログの一部を見せて「原因は何か」「どう直すか」を問う形が多くなります。
          エラーの名前（スロットリング・タイムアウト・権限の不足など）と、その直し方を組で覚えておくと解きやすくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="services" title="範囲に入るサービス・入らないサービス">
        <p>試験ガイドには、範囲に入るサービスと入らないサービスの一覧があります。主なものを種類ごとに並べます。</p>
        <ArticleTable
          caption="範囲に入る主なサービス（試験ガイドの一覧から）"
          head={["種類", "サービス"]}
          rows={[
            ["アプリのつなぎ", "SQS・SNS・EventBridge・Step Functions・Kinesis・Data Firehose"],
            ["コンピューティング", "Lambda・EC2・Elastic Beanstalk・ECS・EKS・ECR"],
            ["データベース", "DynamoDB・RDS・Aurora・ElastiCache"],
            ["開発の道具", "CodeBuild・CodeDeploy・CodePipeline・CodeArtifact・X-Ray・Amplify・CloudShell"],
            ["AI", "Bedrock・Bedrock AgentCore・Amazon Quick・Kiro"],
            ["管理と設定", "CloudFormation・CDK・SAM・CLI・CloudWatch（Logs を含む）・CloudTrail・AppConfig・Systems Manager"],
            ["ネットワーク", "API Gateway・CloudFront・ELB・Route 53・VPC・PrivateLink"],
            ["セキュリティ", "IAM・STS・Cognito・KMS・Secrets Manager・ACM・Private CA・WAF"],
            ["ストレージ", "S3・S3 Glacier・EBS・EFS"],
          ]}
        />
        <p>
          範囲に入らないサービスには、Amazon Quick Sight・SageMaker AI・Rekognition・Polly・Shield・Storage Gateway・Snow Family などがあります。
          選択肢に範囲の外のサービスが出てきたら、それは正解になりにくいと考えてよいでしょう。
        </p>
        <Bullets
          items={[
            "AI のサービスは範囲に入りましたが、基盤モデルの選び方・プロンプトの作り方・RAG の設計は、この試験の範囲の外です（試験ガイドの「対象外となるジョブタスク」）",
            "問われるのは、AI のサービスを「アプリに安全に組み込む」ことと、AI の道具を「開発・テスト・デプロイに使う」ことです",
          ]}
        />
        <ArticleCta title="分野ごとに解いてみる" href="/practice" label="分野別の練習の一覧へ">
          分野別の練習は、1つの分野から10問を、時間の制限なしで解けます。各分野の第1回は登録しなくても解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
