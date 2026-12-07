/*
  ================================================================
  解説記事の出典（AWS の公式のページ）── AWS 認定 ソリューションアーキテクト アソシエイト（2026-12-03 の SEO の対策。AWS-9）
  ================================================================
  記事に書いた試験の事実（問題数・時間・合格点・分野と配点・受験料・有効期間・言語）は、ここに並べた AWS の公式のページを
  2026-12-03 に開いて確かめたものだけです。まとめ記事や他社の問題集は、出典にしません（内容が古かったり、まちがっていたりすることがあるため）。
  記事ごとに URL を書くと、AWS がページを移したときに直し忘れるので、ここ1か所にまとめています
  （AWS AI のアプリ apps/aif/src/lib/aws-sources.ts と同じ考え方）。

  ■ 確かめた中身（2026-12-03）
    - 認定のページ（日本語・英語）… 130分・65問・択一選択または複数選択・150 USD・ピアソン VUE のテストセンターかオンライン監督・
      日本語を含む10言語（イタリア語は 2026-12-31 のあとに終了）・有効期間3年
    - 試験ガイド（日本語）… 受験対象者は AWS でのクラウドの設計の実務が1年以上、採点される問題 50問＋採点されない問題 15問、
      100〜1,000 の換算スコアで合格は 720、補整型（分野ごとの合否ラインなし）、未解答は不正解・推測の減点なし、
      4つの分野と配点（30%・26%・24%・20%）、各分野のタスク
    - 受験料のページ … アソシエイトは 150 USD・20,000 円（1回分。税がかかる場合あり）、英語で受けるときの 30分の延長（ESL +30）
  apps/saa/src/lib/faq.ts（トップのよくある質問。2026-12-01 に確かめた）とも食い違いがないことを確かめました。

  ■ IAM ポリシーの記事（saa-iam-policy）のために確かめた中身（2026-12-03。IAM ユーザーガイドなど・英語）
    - ポリシーの評価論理 … 既定ではすべての要求が暗黙的に拒否される（ルートユーザーを除く）、明示的な拒否は許可より強い、
      評価の流れ（明示的な Deny の確認 → RCP → SCP → リソースベースのポリシー → ID ベースのポリシー → アクセス許可の境界 → セッションポリシー）、
      同じアカウントでは ID ベースとリソースベースの許可の和、境界とは共通部分
    - アカウントをまたぐ評価 … 要求する側の ID ベースのポリシーと、リソースの側のリソースベースのポリシーの両方で許可が要る
    - JSON の要素（Version・Effect・Principal・Action・Resource・Condition）と、条件の AND・OR の決まり、
      要求に含まれない条件キーは「一致しない」
    - ID ベースとリソースベースのポリシーの違い（Principal はリソースベースのポリシーでだけ使う・リソースベースのポリシーはインラインだけ）
    - アクセス許可の境界（ユーザーとロールに設定・それだけでは許可を与えない）、SCP（許可を与えない・管理アカウントには効かない・
      メンバーアカウントのルートユーザーにも効く・サービスにリンクされたロールには効かない）
    - S3 … s3:ListBucket はバケットの ARN、オブジェクトの操作はオブジェクトの ARN を Resource にする、
      aws:SecureTransport で HTTP の要求を拒否するバケットポリシーの例、aws:SourceIp は VPC エンドポイント経由の要求では含まれない

  ■ 2026-12-07 に足した記事の出典（saa-s3-storage-classes・saa-rds-multi-az-read-replica。英語版を開いて確かめた）
    - S3 … 耐久性 99.999999999%・各クラスの AZ の数・最小保存期間（30日・90日・180日）・最小課金サイズ 128 KB・
      Glacier のメタデータ 40 KB・取り出しの時間（迅速 1〜5分・標準 3〜5時間／12時間以内・一括 5〜12時間／48時間以内）・
      Intelligent-Tiering の層と日数（30日・90日・任意の 90日・180日）と 128 KB 未満は監視しないこと・
      ライフサイクルの移せる向き（ウォーターフォール）・128 KB 未満は既定で移さない（2024年9月から）・最小保存期間前の料金
    - RDS・Aurora … マルチ AZ の DB インスタンス配置（同期・スタンバイは読めない・読み取りを増やすしくみではない）、
      DB クラスター配置（書き込み1・読み取り2・3つの AZ・半同期）、リードレプリカ（非同期・別リージョンも・昇格・自動スケーリングなし）、
      Aurora レプリカ（最大15・遅れはふつう 100 ミリ秒よりずっと小さい・切り替え先）、Aurora Global Database（セカンダリ最大10・ふつう1秒未満・
      スイッチオーバーとフェイルオーバー・書き込みの転送）。フェイルオーバーの時間・エンジンごとのレプリカの上限は書かれていなかったので記事に書かない
*/

/** 出典1件（資料の名前と URL。src/components/article/ArticlePage.tsx の Source と同じ形） */
type Src = { label: string; url: string };

/** 記事の出典を確かめた日（記事の末尾に出す） */
export const SOURCES_CHECKED = "2026年12月3日";

/** 2026-12-07 に足した記事（S3 のストレージクラス・RDS の可用性）の出典を確かめた日 */
export const SOURCES_CHECKED_1207 = "2026年12月7日";

/** 試験ガイドの置き場所（日本語）。分野ごとのページは、この後ろにファイルの名前を付ける */
const GUIDE_JA = "https://docs.aws.amazon.com/ja_jp/aws-certification/latest/solutions-architect-associate-03";

/** 出典の一覧（記事のファイルから SRC.guideJa のように選んで使う） */
export const SRC = {
  certJa: {
    label: "AWS 認定 ソリューションアーキテクト – アソシエイト（AWS の認定のページ）",
    url: "https://aws.amazon.com/jp/certification/certified-solutions-architect-associate/",
  },
  certEn: {
    label: "AWS Certified Solutions Architect – Associate（AWS の認定のページ・英語）",
    url: "https://aws.amazon.com/certification/certified-solutions-architect-associate/",
  },
  guideJa: {
    label: "AWS Certified Solutions Architect - Associate（SAA-C03）試験ガイド（日本語）",
    url: `${GUIDE_JA}/solutions-architect-associate-03.html`,
  },
  domain1: { label: "SAA-C03 試験ガイド：コンテンツ分野 1: セキュアなアーキテクチャの設計", url: `${GUIDE_JA}/solutions-architect-associate-03-domain1.html` },
  domain2: { label: "SAA-C03 試験ガイド：コンテンツ分野 2: レジリエントなアーキテクチャの設計", url: `${GUIDE_JA}/solutions-architect-associate-03-domain2.html` },
  domain3: { label: "SAA-C03 試験ガイド：コンテンツ分野 3: 高パフォーマンスなアーキテクチャの設計", url: `${GUIDE_JA}/solutions-architect-associate-03-domain3.html` },
  domain4: { label: "SAA-C03 試験ガイド：コンテンツ分野 4: コストを最適化したアーキテクチャの設計", url: `${GUIDE_JA}/solutions-architect-associate-03-domain4.html` },
  inScope: { label: "SAA-C03 試験ガイド：対象の AWS サービス", url: `${GUIDE_JA}/saa-03-in-scope-services.html` },
  outOfScope: { label: "SAA-C03 試験ガイド：対象外の AWS サービス", url: `${GUIDE_JA}/saa-03-out-of-scope-services.html` },
  fees: {
    label: "AWS 認定の受験の前に（受験料・英語で受けるときの延長。AWS のページ・英語）",
    url: "https://aws.amazon.com/certification/policies/before-testing/",
  },
  // ↓ IAM ポリシーの記事（saa-iam-policy）の出典。2026-12-03 に読んで確かめたのは英語版なので、英語版を出典にする
  iamEvalLogic: {
    label: "Policy evaluation logic（IAM ユーザーガイド：ポリシーの評価論理・英語）",
    url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html",
  },
  iamEvalDenyAllow: {
    label: "How AWS enforcement code logic evaluates requests to allow or deny access（IAM ユーザーガイド：許可と拒否の評価の流れ・英語）",
    url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic_policy-eval-denyallow.html",
  },
  iamCrossAccount: {
    label: "Cross-account policy evaluation logic（IAM ユーザーガイド：アカウントをまたぐ要求の評価・英語）",
    url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic-cross-account.html",
  },
  iamElements: {
    label: "IAM JSON policy element reference（IAM ユーザーガイド：JSON ポリシーの要素・英語）",
    url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements.html",
  },
  iamCondition: {
    label: "Conditions with multiple context keys or values（IAM ユーザーガイド：条件の AND と OR・英語）",
    url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_condition-logic-multiple-context-keys-or-values.html",
  },
  iamIdentityVsResource: {
    label: "Identity-based policies and resource-based policies（IAM ユーザーガイド：ID ベースとリソースベースのポリシー・英語）",
    url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_identity-vs-resource.html",
  },
  iamBoundaries: {
    label: "Permissions boundaries for IAM entities（IAM ユーザーガイド：アクセス許可の境界・英語）",
    url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html",
  },
  orgsScp: {
    label: "Service control policies (SCPs)（AWS Organizations ユーザーガイド：SCP・英語）",
    url: "https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html",
  },
  s3PolicyActions: {
    label: "Required permissions for Amazon S3 API operations（Amazon S3 ユーザーガイド：操作ごとに要る権限・英語）",
    url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-with-s3-policy-actions.html",
  },
  s3BucketPolicyExamples: {
    label: "Examples of Amazon S3 bucket policies（Amazon S3 ユーザーガイド：バケットポリシーの例・英語）",
    url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/example-bucket-policies.html",
  },
  iamConditionKeys: {
    label: "AWS global condition context keys（IAM ユーザーガイド：グローバル条件キー・英語）",
    url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_condition-keys.html",
  },
  // ↓ S3 のストレージクラスの記事（saa-s3-storage-classes）の出典。2026-12-07 に英語版を開いて確かめた
  s3StorageClasses: {
    label: "Understanding and managing Amazon S3 storage classes（Amazon S3 ユーザーガイド：ストレージクラスの比べ方・英語）",
    url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html",
  },
  s3IntelligentTiering: {
    label: "How S3 Intelligent-Tiering works（Amazon S3 ユーザーガイド：Intelligent-Tiering のしくみ・英語）",
    url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/intelligent-tiering-overview.html",
  },
  s3LifecycleTransitions: {
    label: "Transitioning objects using Amazon S3 Lifecycle（Amazon S3 ユーザーガイド：ライフサイクルでの移し方・英語）",
    url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-transition-general-considerations.html",
  },
  s3RetrievalOptions: {
    label: "Understanding archive retrieval options（Amazon S3 ユーザーガイド：アーカイブの取り出しの種類・英語）",
    url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/restoring-objects-retrieval-options.html",
  },
  // ↓ RDS の可用性の記事（saa-rds-multi-az-read-replica）の出典。2026-12-07 に英語版を開いて確かめた
  rdsMultiAz: {
    label: "Configuring and managing a Multi-AZ deployment for Amazon RDS（Amazon RDS ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html",
  },
  rdsMultiAzInstance: {
    label: "Multi-AZ DB instance deployments for Amazon RDS（Amazon RDS ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZSingleStandby.html",
  },
  rdsMultiAzCluster: {
    label: "Multi-AZ DB cluster deployments for Amazon RDS（Amazon RDS ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/multi-az-db-clusters-concepts.html",
  },
  rdsReadReplicas: {
    label: "Working with DB instance read replicas（Amazon RDS ユーザーガイド：リードレプリカ・英語）",
    url: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html",
  },
  auroraReplication: {
    label: "Replication with Amazon Aurora（Amazon Aurora ユーザーガイド：レプリケーション・英語）",
    url: "https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.Replication.html",
  },
  auroraGlobal: {
    label: "Using Amazon Aurora Global Database（Amazon Aurora ユーザーガイド・英語）",
    url: "https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html",
  },
} satisfies Record<string, Src>;
