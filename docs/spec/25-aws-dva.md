# 25 AWS 認定 デベロッパー アソシエイト（DVA-C03）のサイトを足す計画

> 2026-12-21 作成。docs/spec/13-aws-clf-saa.md と同じ形で、SAA のサイト（apps/saa）を手本にする。
> 問題は docs/import/duet-2026-12-21/dva-500.json を別の担当が変換して入れる（docs/spec/24-duet-import.md）。

## 1. 決まったこと

| 項目 | 決めたこと |
| --- | --- |
| 試験 ID | `dva`（問題 ID は `dva-0001`、回は `dva-mock-01`・`dva-practice-01`） |
| 住所 | `study-shiken.com/dva/`（SAA が /saa に移ったあとと同じ形。docs/spec/23-path-migration.md） |
| アプリ | `apps/dva`（apps/saa を写して作った。cert-core・cert-ui・cert-content を使う） |
| 版 | DVA-C03（2026-12-01 から受験できる新しい版）だけに合わせる。C02 の範囲は使わない |
| 模擬試験 | 65問・130分・最大 3回。練習は 1回 10問 |
| 合格の目安 | 正答率 72%（換算点 720 / 1000） |
| 選べる答えの数 | 最大 2つ（`maxAnswerCount: 2`。SAA と同じ） |
| 色 | 鈍色（にびいろ）`#6b7f95`・文字用 `#4c5d6e`。仮の色で、開発者が見て決める（docs/design/brand.md） |
| 公開まで | ロードマップの `status: "planned"` で入口に出さない。deploy.yml の `HOLD_APPS` でデプロイしない。`indexable: false` で検索に出さない |

## 2. 試験範囲（2026-12-21 に公式で確認）

### 2-0. 確かめた公式の資料

- 試験ガイド（日本語）: https://docs.aws.amazon.com/ja_jp/aws-certification/latest/developer-associate-03/developer-associate-03.html
  - 分野ごと: 同じ場所の developer-associate-03-domain1.html 〜 domain4.html
  - 範囲内のサービス: dva-03-in-scope-services.html／範囲外: dva-03-out-of-scope-services.html
  - C02 と C03 のちがい: dva-03-comparison.html
- 試験のページ: https://aws.amazon.com/certification/certified-developer-associate/

### 2-1. 要項

| 項目 | 内容 |
| --- | --- |
| 版 | DVA-C03（申し込みは 2026-12-01 から。DVA-C02 の最後の受験日は 2026-11-30） |
| 問題数 | 65問（採点 50問 ＋ 採点しない 15問） |
| 時間 | 130分 |
| 合否 | 換算点 100〜1000 で 720 以上。分野ごとの足切りはない（全体の点で決まる） |
| 形式 | 択一（正解 1・まちがい 3）と複数選択（5つ以上から 2つ以上） |
| 受け方 | ピアソン VUE のテストセンターかオンライン。日本語あり。150 USD |
| 対象 | AWS でアプリを作った経験が 1年以上ある人 |

### 2-2. 分野と配点・タスク（自分の言葉で要約）

| 分野 | 配点 | タスク |
| --- | --- | --- |
| 1 AWS のサービスによる開発 | 30% | 1.1 AWS で動くアプリのコードを書く／1.2 Lambda のコードを書く／1.3 アプリでデータを保存する |
| 2 セキュリティ | 26% | 2.1 アプリと AWS の認証・認可／2.2 暗号化／2.3 アプリの秘密情報と、AI のサービスを使うときの危険（C03 で新しく入った） |
| 3 テストとデプロイ | 22% | 3.1 デプロイするものを用意する／3.2 開発の環境でテストする／3.3 デプロイを自動にする（CI/CD） |
| 4 トラブルシューティングと最適化 | 22% | 4.1 原因を調べる／4.2 ログ・メトリクス・トレースを仕込む／4.3 性能とコストを良くする |

C02 からの主な変更：配点 32/26/24/18 → 30/26/22/22。AI を使った開発（Kiro・Bedrock・Bedrock AgentCore・Amazon Quick）、署名付き URL、ECR のコンテナイメージ、ECS・EKS へのデプロイ、テスト・CI/CD・エラー調べ・最適化に AI の道具を使うことが入った。

### 2-3. 範囲内と範囲外のサービス

- 範囲内（主なもの）: Athena・Data Firehose・Kinesis・OpenSearch Service・EventBridge・SNS・SQS・Step Functions・EC2・Elastic Beanstalk・Lambda・ECR・ECS・EKS・Aurora・DynamoDB・ElastiCache・RDS・Amplify・CloudShell・CodeArtifact・CodeBuild・CodeDeploy・CodePipeline・X-Ray・Bedrock・Bedrock AgentCore・Amazon Quick・Kiro・AppConfig・CDK・CloudFormation・CloudTrail・CloudWatch（Logs を含む）・CLI・SAM・Systems Manager・API Gateway・CloudFront・ELB・PrivateLink・Route 53・VPC・ACM・Cognito・IAM・KMS・Private CA・Secrets Manager・STS・WAF・EBS・EFS・S3・S3 Glacier
- 範囲外: Quick Sight・Connect・WorkMail・AppStream 2.0・WorkSpaces・GameLift・Polly・Rekognition・SageMaker AI・Strands Agents・AMS・Elastic Transcoder・Application Discovery Service・Application Migration Service・Transfer Family・Shield（Standard・Advanced）・Snow Family・Storage Gateway
- 範囲外のうち機械で見つけやすいものは packages/cert-content/src/services.ts の `OUT_OF_SCOPE.dva` に入れた（問題のチェックで警告が出る）。

## 3. dva-500.json との対応

- 500問。分野は `domain` 1〜4（150 / 130 / 110 / 110問）、タスクは `task` 1.1〜4.3、スキルは `skill`（1.1.1 など）で、公式の番号と同じ分け方。変換のときは domain をそのまま使える。
- 難易度: 基本 101 / 標準 285 / 応用 114。種類: 択一 401 / 複数選択 99。
- **3つ選ぶ問題が 13問ある**。このサイトは答えを最大 2つまでにしたので、2つ選ぶ形に作り直すか外す（作り直したら別の担当が正解を見ずに解いて確かめる）。
- 範囲にないサービスが答えの決め手になっている問題がある（CodeCommit・Comprehend・Macie・Q Developer・Copilot・Compute Optimizer・Organizations・ADOT・Service Quotas など）。範囲内のサービスで作り直すか外す。CodeCommit は新規の受付が終わっているので正解にしない（13 章 2-8 と同じ考え）。
- 模擬試験 1回の分野の数（65問を配点で分けた数）: 20 / 17 / 14 / 14問。

## 4. サイトの形（2026-12-21 に作ったもの）

- `apps/dva`: 名前・色・文言・メタデータ・サイトマップ・OGP・テスト・wrangler.jsonc（Worker 名 study-shiken-dva、R2 は study-shiken-dva-cache と -dev、ルートは study-shiken.com/dva と /dva/*）・package.json（ポート 3011）。
- 問題 0問でもビルドできるように、回のページは仮の ID `__no-sets-yet` を1つ出す（pyj・gk と同じ）。記事のページは「準備中」。0問のあいだは E2E の回のテストを飛ばす。
- cert-core（exam-spec.ts）・cert-content・cert-ui・roadmap（planned）・portal・API（dva-pool.json・`DVA_ORIGIN`）・CI（test.yml に dva、deploy.yml の `HOLD_APPS` に dva）に足した。

## 5. ロードマップ

| 段 | 内容 |
| --- | --- |
| DVA-0 | この計画とサイトの土台（済み・2026-12-21） |
| DVA-1 | dva-500 の変換（別の担当。3つ選ぶ問題と範囲外の問題の片づけ） |
| DVA-2 | 別の担当が正解を見ずに解いて確かめ、reviewed にする。`sets:build -- --exam dva` |
| DVA-3 | 開発環境で確かめる（R2 のバケットを作ってから） |
| DVA-4 | 本番に出す（下の 6 章。開発者の了承のあと） |
| DVA-5 | 記事・用語集などを足す（SAA と同じ流れ）。記事は 2026-12-21 に7本（dva-overview・dva-domains・dva-c02-c03・dva-study-method・dva-lambda・dva-dynamodb・dva-deployment）。用語集はまだ |

## 6. 開発者が手でやること（公開のとき）

1. （済み 2026-12-21）R2 のバケットを作る: `cf r2 buckets create --name study-shiken-dva-cache` と `cf r2 buckets create --name study-shiken-dva-cache-dev`（名前は apps/dva/wrangler.jsonc の bucket_name と同じ）。
2. （済み 2026-12-21）問題が reviewed になったら `npm run sets:build -w @study-shiken/cert-core -- --exam dva`。
3. （済み 2026-12-21。開発者の「DVA を本番に出して」）公開してよいと決めたら次を変える。
   - .github/workflows/deploy.yml の `HOLD_APPS` から dva を外す。
   - apps/dva/src/lib/site.ts の `indexable` と apps/dva/tests/e2e/exam.ts の `INDEXABLE` を true に。
   - packages/roadmap/src/nodes.ts の dva を `status: "live"` にし、url・説明・バッジなどを SAA にそろえて足す。
   - apps/portal/src/app/robots.ts の `MOVED_SITE_PATHS` に "/dva" を足す。scripts/seo-notify.mjs の `ORIGINS` に dva を足す。
   - apps/portal/src/lib/news.ts にお知らせを1件足す。
4. 色（鈍色）を見て、よければそのまま、ちがえば packages/ui/src/brand.css と docs/design/brand.md を直す。
