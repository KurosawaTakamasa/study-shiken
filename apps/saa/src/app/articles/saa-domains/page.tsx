/*
  ================================================================
  /articles/saa-domains：SAA-C03 の出題範囲：4つの分野で問われること（2026-12-03 の AWS-9）
  ================================================================
  分野の名前・配点・タスクは、AWS の試験ガイド（日本語。src/lib/aws-sources.ts の domain1〜4。2026-12-03 に確かめた）による。
  タスクの見出しは試験ガイドの言葉を短く引き、要点は自分の言葉でまとめた（試験ガイドの文をそのまま長く写さない）。
  問題プールの問題の正解・解説は書かない。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SOURCES_CHECKED, SRC } from "@/lib/aws-sources";

const SLUG = "saa-domains";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問 */
const FAQ: FaqItem[] = [
  {
    question: "SAA-C03 でいちばん配点が大きい分野は？",
    answerText: "分野1「セキュアなアーキテクチャの設計」で、採点される問題の30%です。次が分野2「レジリエントなアーキテクチャの設計」の26%です。",
  },
  {
    question: "分野ごとの問題数は決まっていますか？",
    answerText:
      "決まった数は公表されていません。試験ガイドにあるのは、採点される問題に占める割合（30%・26%・24%・20%）です。採点される50問に当てはめると、およそ15・13・12・10問ぶんですが、これは計算の上の目安です。",
  },
  {
    question: "どの AWS サービスが出題されるか分かりますか？",
    answerText:
      "試験ガイドに「対象の AWS サービス」と「対象外の AWS サービス」の一覧があります。ただし、試験ガイドは試験の内容をすべて並べたものではないとも書かれているので、一覧は目安として使いましょう。",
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
        { id: "d1", title: "分野1：セキュアなアーキテクチャの設計（30%）" },
        { id: "d2", title: "分野2：レジリエントなアーキテクチャの設計（26%）" },
        { id: "d3", title: "分野3：高パフォーマンスなアーキテクチャの設計（24%）" },
        { id: "d4", title: "分野4：コストを最適化したアーキテクチャの設計（20%）" },
        { id: "services", title: "対象のサービスと対象外のサービス" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）の出題範囲は、4つの分野に分かれています。
        どの分野も「〇〇なアーキテクチャを設計する」という形で、サービスの名前を覚えているかより、要件に合う組み合わせを選べるかが問われます。
        この記事では、AWS の試験ガイドにある各分野のタスク（何ができる必要があるか）と、学ぶときの要点をまとめます。
      </p>

      <ArticleSection id="overview" title="4つの分野と配点">
        <ArticleTable
          caption="SAA-C03 の分野・配点・タスク"
          head={["分野", "配点", "タスク（試験ガイドより）"]}
          rows={[
            ["分野1：セキュアなアーキテクチャの設計", "30%", "1.1 リソースへのセキュアなアクセス／1.2 セキュアなワークロードとアプリケーション／1.3 データセキュリティの管理"],
            ["分野2：レジリエントなアーキテクチャの設計", "26%", "2.1 スケーラブルな疎結合アーキテクチャ／2.2 高可用性・耐障害性のあるアーキテクチャ"],
            ["分野3：高パフォーマンスなアーキテクチャの設計", "24%", "3.1 ストレージ／3.2 コンピューティング／3.3 データベース／3.4 ネットワーク／3.5 データの取り込みと変換"],
            ["分野4：コストを最適化したアーキテクチャの設計", "20%", "4.1 ストレージ／4.2 コンピューティング／4.3 データベース／4.4 ネットワーク"],
          ]}
        />
        <p>
          配点は「採点される問題に占める割合」です。分野3と分野4は、ストレージ・コンピューティング・データベース・ネットワークという同じ切り口を、
          「速さ」と「コスト」の2つの目で見る分野だと考えると、まとめて学びやすくなります。
        </p>
      </ArticleSection>

      <ArticleSection id="d1" title="分野1：セキュアなアーキテクチャの設計（30%）">
        <p>だれが・何に・どこまでアクセスできるかと、データをどう守るかを設計する分野です。いちばん配点が大きい分野です。</p>
        <Bullets
          items={[
            "アクセスの管理：IAM のユーザー・グループ・ロール・ポリシー、最小権限の原則、MFA、ロールの切り替えとアカウントをまたぐアクセス、IAM Identity Center とフェデレーション",
            "複数のアカウント：AWS Control Tower、サービスコントロールポリシー（SCP）、リソースに付けるポリシーの使いどころ",
            "ネットワークの守り：セキュリティグループ・ネットワーク ACL・ルートテーブル・NAT ゲートウェイ、パブリックとプライベートのサブネットの分け方、VPN・Direct Connect",
            "アプリケーションの守り：AWS Shield・AWS WAF・Secrets Manager・Amazon Cognito・Amazon GuardDuty・Amazon Macie などの使いどころ、DDoS や SQL インジェクションへの備え",
            "データの守り：保管中の暗号化（AWS KMS など）と転送中の暗号化（ACM と TLS）、キーのポリシーとローテーション、バックアップ・レプリケーション・ライフサイクルのポリシー",
          ]}
        />
        <p>
          この分野は「許可と拒否」を正しく読み取る力が土台です。このサイトの問題には、IAM ポリシーの JSON を読んで、何が許されているかを判断する問題もあります。
          「どの条件で許可・拒否されるか」を、JSON の形で読めるようにしておくと安心です。
        </p>
        <ArticleCta title="分野1を練習する" href="/sets/saa-p1-01" label="分野1の練習 第1回を解く（登録なし）">
          セキュアなアーキテクチャの設計から10問。時間の制限なしで、1問ごとに解説を読めます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="d2" title="分野2：レジリエントなアーキテクチャの設計（26%）">
        <p>負荷が増えても、どこかが壊れても、止まらずに動き続けるしくみを設計する分野です。</p>
        <Bullets
          items={[
            "疎結合（部品どうしのつながりをゆるくして、片方の不調がもう片方に広がらないようにすること）：Amazon SQS のキュー、pub/sub（発行と購読）、イベント駆動、AWS Step Functions のワークフロー",
            "スケール：垂直（大きくする）と水平（数を増やす）、ステートレスとステートフル、ロードバランサー（ALB など）、キャッシュ、CDN",
            "サーバーレスとコンテナ：AWS Lambda・AWS Fargate、Amazon ECS・Amazon EKS を使う場面",
            "高可用性：複数のアベイラビリティーゾーン・リージョン、Amazon Route 53、フェイルオーバー、リードレプリカ、RDS Proxy、単一障害点をなくす設計",
            "災害対策（DR）：バックアップと復元・パイロットライト・ウォームスタンバイ・アクティブ/アクティブと、RPO（どの時点まで戻せればよいか）・RTO（どれだけの時間で戻せればよいか）",
          ]}
        />
        <p>
          災害対策の4つの戦略は、RPO・RTO の短さとコストの高さが入れかわる関係にあります。問題文の「許される時間」と「予算」の両方を見て選ぶのが要点です。
        </p>
        <ArticleCta title="分野2を練習する" href="/sets/saa-p2-01" label="分野2の練習 第1回を解く（登録なし）">
          レジリエントなアーキテクチャの設計から10問。各分野の第1回は登録なしで解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="d3" title="分野3：高パフォーマンスなアーキテクチャの設計（24%）">
        <p>求められる速さ・量に合う、ストレージ・コンピューティング・データベース・ネットワーク・データの流れを選ぶ分野です。</p>
        <Bullets
          items={[
            "ストレージ：オブジェクト（Amazon S3）・ファイル（Amazon EFS など）・ブロック（Amazon EBS）の違いと使い分け",
            "コンピューティング：EC2 のインスタンスタイプ、Auto Scaling の指標と条件、Lambda のメモリの大きさ、AWS Batch・Amazon EMR の使いどころ",
            "データベース：読み取りが多いか書き込みが多いか、リードレプリカ、キャッシュ（Amazon ElastiCache）、Amazon Aurora と Amazon DynamoDB などの種類の選び方、キャパシティの見積もり",
            "ネットワーク：Amazon CloudFront・AWS Global Accelerator、サブネットの層とルーティング、ロードバランサーの選び方、PrivateLink",
            "データの取り込みと変換：Amazon Kinesis のストリーミング、AWS Glue での変換（.csv から .parquet など）、Amazon Athena・AWS Lake Formation、DataSync・Storage Gateway での転送",
          ]}
        />
        <ArticleCta title="分野3を練習する" href="/sets/saa-p3-01" label="分野3の練習 第1回を解く（登録なし）">
          高パフォーマンスなアーキテクチャの設計から10問。全問に解説があります。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="d4" title="分野4：コストを最適化したアーキテクチャの設計（20%）">
        <p>要件を満たしたうえで、いちばんむだの少ない構成を選ぶ分野です。</p>
        <Bullets
          items={[
            "ストレージ：ストレージの階層とライフサイクル、HDD と SSD のボリューム、バックアップとアーカイブ、データを運ぶいちばん安い方法",
            "コンピューティング：オンデマンド・スポットインスタンス・リザーブドインスタンス・Savings Plans の買い方、インスタンスのファミリーとサイズ、ALB・NLB・GWLB の選び方、本番と本番以外で必要な可用性の違い",
            "データベース：DynamoDB と RDS の比べ方、サーバーレス、スナップショットの頻度と保持、別のエンジンへの移行",
            "ネットワーク：NAT ゲートウェイの置き方（共有か、アベイラビリティーゾーンごとか）、Direct Connect・VPN・インターネットの比べ方、Transit Gateway と VPC ピアリング、データ転送の料金を下げる経路（VPC エンドポイントなど）",
            "コストを見る道具：コスト配分タグ、AWS Cost Explorer・AWS Budgets・AWS Cost and Usage Report",
          ]}
        />
        <ArticleCta title="分野4を練習する" href="/sets/saa-p4-01" label="分野4の練習 第1回を解く（登録なし）">
          コストを最適化したアーキテクチャの設計から10問。時間の制限はありません。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="services" title="対象のサービスと対象外のサービス">
        <p>
          試験ガイドには、「対象の AWS サービス」と「対象外の AWS サービス」の一覧があります（記事の末尾の出典）。
          ただし、試験ガイドは試験の内容をすべて並べたものではない、とも書かれています。一覧は「どこまで手を広げるか」の目安として使い、
          まずは上の各分野で名前の出たサービスの役割と使い分けを押さえるのがおすすめです。
        </p>
        <p>
          勉強の順番は「
          <Link href="/articles/saa-study-method" className={LINK}>
            AWS SAA の勉強の進め方
          </Link>
          」の記事で提案しています。
        </p>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
