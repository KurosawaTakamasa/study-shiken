# 13 AWS 認定 クラウドプラクティショナー（CLF）・ソリューションアーキテクト アソシエイト（SAA）のサイトを足す計画（作成ロードマップ）

> 2026-12-01 作成（開発者の依頼）。**この文書は計画です。コードはまだ書いていません。** 開発者の確認のあとで実装に入ります。
> 形は `docs/spec/10-multi-exam.md`（AWS AI を足したときの計画と記録）にそろえています。決まっていないことは、最後の「8. 要確認事項」に書いています。
> 試験の事実は、2026-12-01 に AWS の公式のページ（2-0 の一覧）で確かめたものです。AWS の情報は変わりやすいので、問題を作るたびに公式で確かめ直します。

---

## 1. 決まったこと（2026-12-01 開発者の決定）

| 項目 | 決定 |
| --- | --- |
| サイトの形 | **AWS AI（apps/aif、aif.study-shiken.com）と同じ形**。試験ごとに別のサイト（例：`clf.study-shiken.com`・`saa.study-shiken.com`）。ログイン・記録・マイページは、基本情報・AWS AI と共通のアカウント。サーバー側（Lambda・表）も作る |
| 問題の量 | **各試験 約300問**（例：模擬試験3回＝65問×3 ＋ 分野別の練習） |
| 公開 | **公開の前で止める**。Amplify のアプリ作成・ドメインの接続は、手順を示して開発者が行う（本番・課金に関わるため。CLAUDE.md のルール5） |
| 入口の見せ方 | Ping-t（mondai.ping-t.com）の AWS の並べ方（ベンダー → レベル〈Foundational・Associate〉→ 試験。各試験に短い説明・公式サイトへのリンク・問題数・無料かどうか）を、入口（apps/portal）の AWS の3試験（AIF・CLF・SAA）の見せ方の**参考**にする。見た目はこのサイトのまま |
| 試験の版 | **開発者の決定：新しい版が公式に発表されていれば、新しい版に合わせる（2026-12-01）**。新しい版の試験ガイドの分野と配点・範囲内と範囲外のサービス・要項で計画を作る。発表がない試験は今の版に合わせ、改訂の発表を決まった時に確かめる（2-1）。**2026-12-01 の時点では、CLF・SAA とも新しい版の発表はない**ので、CLF-C02・SAA-C03 に合わせる |
| 参考資料の扱い | 開発者から渡された市販の CLF・SAA 模試（他者が作った問題）は、**傾向の分析だけに使う**。傾向は自分の言葉でまとめたメモ（`docs/research/aws-trends/clf-c02-trends-2026-12-01.md`・`saa-c03-trends-2026-12-01.md`）にした。**元の資料の問題文・選択肢・解説・場面の組み合わせは写さない**。問題を作る担当には、このメモだけを渡す |

前提（これまでの決定）：入口の分野は `cloud-ai`（AWS AI・CLF・SAA・G検定。`apps/portal/src/lib/exams.ts` の `EXAM_CATEGORIES`）。**予定の試験の名前は、公開まで画面に出さない**（10-multi-exam.md 9-15）。

---

- **2026-12-01 の追加の決定（開発者）**
  - Q3：サーバー側は**案2**（新しい共通の表と Lambda に試験を引数で渡す。公開中の AWS AI はそのまま）。表・Lambda の名前は `Cert*`・`cert-*` の仮名で進める。
  - Q7：模擬試験は**各試験3回**＋分野別の練習。試験の設定に模擬試験の回数の上限を持たせる。
  - Q9：本文に**コードのかたまり（`code`）を足す**（SAA の JSON のポリシー・CloudFormation の一部。等幅で出す）。
  - Q2：住所と名前は案のとおり（`clf.study-shiken.com`「AWS クラウドプラクティショナー模試」、`saa.study-shiken.com`「AWS ソリューションアーキテクト アソシエイト模試」）。
  - Q10：画面は**案B（部品を `packages/cert-ui` に移して3サイトで共有）**。移すときに AWS AI の画面が変わらないことを確かめる。
  - Q13：公開は**そろった順**（CLF を先に仕上げ、SAA はあと）。どちらも公開の手前で止め、公開は開発者の指示で。
  - Q4・Q5・Q6・Q8・Q11：**すべて推奨の案**（提供終了・新規受付なしは正解にしない、オフライン移行は今使えるもので出す／Amazon Q は作るときに提供状況を確かめ使えるものだけ／VMware Cloud on AWS は確かめられるまで出さない／合格の目安は「このサイトの目安：CLF 70%・SAA 72%」／入口は「ベンダー → レベル」で並べ、公開前の試験は出さない）。
  - Q12：公開中の AWS AI の問題で、新規受付を終えたサービス（Ground Truth・Clarify・Model Monitor・A2I・Kendra・Q Business など）を正解にしていないかを**点検して直す**。→ **済み（2026-12-01、コミット d2dbab7。正解にしていた問題は0問。誤りの選択肢・解説の67問に提供状況の注記と確認日を足した。記録は 10-multi-exam.md 9-18）**。

## 2. 試験範囲（2026-12-01 に公式で確認）

### 2-0. 確かめた公式の資料（すべて 2026-12-01 に開いて確認）

| 資料 | URL |
| --- | --- |
| CLF の認定のページ（英語） | https://aws.amazon.com/certification/certified-cloud-practitioner/ |
| CLF の試験ガイド（日本語） | https://docs.aws.amazon.com/ja_jp/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html |
| CLF の分野1〜4 | 同じ場所の `cloud-practitioner-02-domain1.html`〜`domain4.html` |
| CLF の範囲内・範囲外のサービス | 同じ場所の `clf-02-in-scope-services.html`・`clf-02-out-of-scope-services.html` |
| SAA の認定のページ（英語） | https://aws.amazon.com/certification/certified-solutions-architect-associate/ |
| SAA の試験ガイド（日本語） | https://docs.aws.amazon.com/ja_jp/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html |
| SAA の分野1〜4 | 同じ場所の `solutions-architect-associate-03-domain1.html`〜`domain4.html` |
| SAA の範囲内・範囲外のサービス | 同じ場所の `saa-03-in-scope-services.html`・`saa-03-out-of-scope-services.html` |
| 試験の改訂の予定（Coming soon） | https://aws.amazon.com/certification/coming-soon/ |
| 受験料・ESL の延長 | https://aws.amazon.com/certification/policies/before-testing/ |
| 提供の段階（保守・終了予定・提供終了）の一覧 | https://docs.aws.amazon.com/general/latest/gr/maintenance_services.html ・ https://docs.aws.amazon.com/general/latest/gr/sunset_services.html ・ https://docs.aws.amazon.com/general/latest/gr/full_shutdown_services.html （入口は https://docs.aws.amazon.com/general/latest/gr/service-lifecycle.html） |
| 2025-10 のサービスの提供状況のお知らせ | https://aws.amazon.com/about-aws/whats-new/2025/10/aws-service-availability/ |

個別のサービスの出典は 2-7 の表に書いた。

### 2-1. 版と改訂の予定

- **今の版は CLF-C02 と SAA-C03 のまま**（認定のページの試験ガイドへのリンク・日本語の試験ガイドの題名で確認）。
- **新しい版（CLF-C03・SAA-C04 など）の公式の発表は見つからなかった**（2026-12-01）。
  - Coming soon のページに載っている改訂は SysOps（SOA-C02 → SOA-C03、2025-09-30 開始）だけで、CLF・SAA の改訂は載っていない。
  - 認定のページにあるお知らせは、言語の版の終了だけ：**CLF のイタリア語・ドイツ語は 2026-12-31 のあとに終了**、**SAA のイタリア語は 2026-12-31 のあとに終了**。日本語は続く。
  - 「SAA-C04」をうたう他社のサイトはあるが、AWS の公式では確かめられないので、使わない。
- **開発者の決定（2026-12-01）：新しい版が発表されたら、新しい版に合わせる**（聞き直さない）。今は発表がないので CLF-C02・SAA-C03 に合わせる。

**改訂の発表を確かめる手順**（いつ・どこを見るか）
| いつ | 見るところ |
| --- | --- |
| 各試験の問題を作り始める前（AWS-2・AWS-4 の最初）、**作っている間は月に1回**、公開の前（AWS-10）、公開のあとは3か月ごと | ① Coming soon（https://aws.amazon.com/certification/coming-soon/ ）に CLF・SAA の行があるか ② 各認定のページ（2-0）の試験ガイドのリンクの版（`cloud-practitioner-02`・`solutions-architect-associate-03` のままか）とお知らせの欄 ③ AWS Training and Certification Blog（https://aws.amazon.com/blogs/training-and-certification/ ）の「exam update」の記事 |

- 改訂は普通、新しい版の受付の開始より前（数週間〜数か月前）に Coming soon とブログに出る（例：SOA-C03 は 2025-09-09 に受付開始、09-30 に新しい版の開始、旧版は 09-29 まで）。
- **見つけたら**：新しい版の試験ガイド（日本語）で、分野と配点・タスク・範囲内と範囲外のサービス・要項を読み、この文書の2章・5-2 の配分・2-8 の表を新しい版に合わせて直す。作り終えた問題は、新しい版の範囲と照らして「そのまま使える／直す／外す」を分ける。
- **新しい版の開始日より前に公開する場合の扱い**：サイトの問題は新しい版に合わせ、トップと「出題範囲」の記事に「このサイトは新しい版（例：◯◯-C0x、◯年◯月◯日から）に合わせています。それより前に受ける人は、今の版の試験ガイドも確かめてください」と、両方の版の名前・切り替えの日・公式の試験ガイドへのリンクを出す。旧版にだけある分野・サービスの問題は作らない（作るのは新しい版の範囲だけ）。

### 2-2. 要項（CLF・SAA を並べて）

| 項目 | CLF（CLF-C02） | SAA（SAA-C03） | 出典 |
| --- | --- | --- | --- |
| レベル | Foundational | Associate | 認定のページ |
| 問題数 | 65問（採点される50問＋採点されない15問。どれが採点外かは分からない） | 65問（同じく 50＋15） | 試験ガイド「試験内容」 |
| 時間 | 90分 | 130分 | 認定のページ |
| 合格点 | 100〜1,000 の換算スコアで **700** | 100〜1,000 の換算スコアで **720** | 試験ガイド「試験の結果」 |
| 採点のしかた | 補整（補償）型。分野ごとの足切りはなく、全体のスコアで合否。未解答は不正解、推測の減点なし | 同じ | 試験ガイド |
| 出題の形 | 択一選択（正解1つ・誤り3つ）と複数選択（5つ以上の選択肢から正解2つ以上）。**ほかの形（並べ替え・内容一致など）は、この2つの試験ガイドには書かれていない** | 同じ | 試験ガイド「試験内容」 |
| 受験料 | 100 USD／15,000 円（税がかかる場合あり。1回の受験分） | 150 USD／20,000 円（同じ） | 受験料のページ |
| 言語 | 日本語あり（ほかに英語・韓国語・中国語〈簡体・繁体〉など12言語。イタリア語・ドイツ語は 2026-12-31 のあとに終了） | 日本語あり（ほかに英語など10言語。イタリア語は 2026-12-31 のあとに終了） | 認定のページ |
| 受験方法 | ピアソン VUE のテストセンター、またはオンライン監督 | 同じ | 認定のページ |
| 英語で受けるときの延長 | 英語が母語でない人は、申請すると30分延長（ESL +30） | 同じ | 受験料のページ |
| 有効期間 | 3年 | 3年 | 認定のページ |
| 受験者の想定 | AWS の設計・実装・運用の経験が6か月以下。コーディング・設計・トラブルシューティング・実装・負荷試験は範囲外 | AWS でのクラウドの設計の実務が1年以上 | 試験ガイド |

**このサイトでの扱い**（AIF と同じ。10-multi-exam.md 3-1・9-11）：
- 模擬試験は本番と同じ **65問**、時間は CLF **90分**・SAA **130分**。65問すべてを採点する（どれが採点外かを決める根拠がないため）。
- 換算スコアの計算方法は公開されていないので、**「700点相当」「720点相当」のような換算はしない**。正答率と分野別の正答率で出し、合格の目安は「このサイトの目安：CLF 70%・SAA 72%」と注記して出す（要確認 Q8）。
- 複数選択は「2つ選ぶ」まで（本番の「2つ以上」のうち、市販模試でもほとんどが2つ。3つ以上は作らない）。

### 2-3. CLF の分野と配点・タスク（自分の言葉で要約）

| 分野 | 配点 | タスク（何ができる必要があるか） |
| --- | --- | --- |
| 1 クラウドのコンセプト | 24% | 1.1 クラウドの利点（グローバルなインフラ・速さ・高可用性・伸縮性・俊敏性）を説明できる／1.2 Well-Architected の6つの柱と、その違いが分かる／1.3 移行の利点と戦略（CAF の考え方、DB のレプリケーションなどの移行のやり方、移行を助ける資料）／1.4 クラウドの経済性（固定費と変動費、オンプレミスのコスト、BYOL とライセンス込み、適切なサイズ、自動化の利点、規模の経済） |
| 2 セキュリティとコンプライアンス | 30% | 2.1 責任共有モデル（利用者・AWS・共有の責任、使うサービス〈EC2・RDS・Lambda など〉で責任が変わること）／2.2 セキュリティ・ガバナンス・コンプライアンスの考え方（Artifact で報告書、地域・業界のコンプライアンス、Inspector・Security Hub・GuardDuty・Shield、転送中と保管中の暗号化、CloudWatch・CloudTrail・Config・アクセスレポート）／2.3 アクセス管理（IAM、ルートユーザーを守ること・ルートでしかできない作業、最小権限、Identity Center、アクセスキー・パスワードポリシー・認証情報の保管〈Secrets Manager・Systems Manager〉、MFA・クロスアカウントのロール・フェデレーション）／2.4 セキュリティの部品と情報源（WAF・Firewall Manager・Shield・GuardDuty、Marketplace のサードパーティ製品、ナレッジセンター・セキュリティセンター・ブログ、Trusted Advisor） |
| 3 クラウドテクノロジーとサービス | 34% | 3.1 デプロイと運用のやり方（API・SDK・CLI・コンソール・IaC、1回限りか繰り返しか、クラウド・ハイブリッド・オンプレミス）／3.2 グローバルインフラ（リージョン・AZ・エッジロケーション、AZ どうしで単一障害点を共有しない、複数リージョンを使う理由）／3.3 コンピューティング（EC2 のインスタンスタイプ、ECS・EKS、Fargate・Lambda、Auto Scaling、ロードバランサー）／3.4 DB（EC2 に自分で置くかマネージドか、RDS・Aurora・DynamoDB・ElastiCache、DMS・SCT）／3.5 ネットワーク（VPC の部品、ネットワーク ACL・セキュリティグループ、Route 53、VPN・Direct Connect）／3.6 ストレージ（S3 とストレージクラス、EBS・インスタンスストア、EFS・FSx、Storage Gateway、ライフサイクルポリシー、Backup）／3.7 AI/ML と分析（SageMaker AI・Lex など、Athena・Kinesis・Glue・Quick Sight）／3.8 そのほか（EventBridge・SNS・SQS、Connect・SES、サポート、CodeBuild・CodePipeline・X-Ray、AppStream 2.0・WorkSpaces・WorkSpaces Secure Browser、Amplify、IoT Core） |
| 4 請求、料金、サポート | 12% | 4.1 料金モデル（オンデマンド・RI・スポット・Savings Plans・Dedicated Hosts・Dedicated Instances・キャパシティの予約、RI の柔軟性と Organizations での扱い、データ転送の料金の向き、ストレージの料金）／4.2 請求・予算・コスト管理（Budgets・Cost Explorer・料金見積りツール、Organizations の一括請求、コスト配分タグと Cost and Usage Report）／4.3 技術資料とサポート（ホワイトペーパー・ブログ・ドキュメント、規範ガイダンス・ナレッジセンター・re:Post、**サポートプラン：ベーシック・Business Support+・Enterprise Support・Unified Operations**、Trusted Advisor・Health Dashboard・Health API、Trust & Safety、パートナー〈Marketplace・ISV・SI〉とパートナーになる利点、プロフェッショナルサービス・ソリューションアーキテクト） |

- **前の想定から変わった点**：分野4のサポートプランの名前が新しくなっている。AWS の公式で、**Developer・Business・Enterprise On-Ramp は 2027-01-01 に終了**（https://docs.aws.amazon.com/awssupport/latest/user/support-plans-eos.html）。今の試験ガイドも新しいプランの名前で書かれている。**古いプラン（Developer・Business・Enterprise On-Ramp）の名前・応答時間を正解にする問題は作らない**。
- 試験ガイドの表記で「Amazon QuickSight」は「Amazon Quick Sight」、SageMaker は「Amazon SageMaker AI」になっている。画面と問題では、試験ガイドの表記に合わせる。
  - ただし Quick は、2026-11-09 の発表（https://aws.amazon.com/about-aws/whats-new/2026/11/amazon-quick-aws-quick/）で「Amazon Quick」が「AWS Quick」、「Amazon Quick Sight」が「AWS Quick Sight」に名前が変わった。問題では今の名前（AWS Quick・AWS Quick Sight）を使い、解説で「試験ガイドでは Amazon Quick Sight（SAA は Amazon Quick）の名前で出てくる」と一言そえる（2026-12-01 に確認）。

### 2-4. CLF の範囲内のサービス（分野ごとに整理）と範囲外のサービス

試験ガイドの付録は「サービスのカテゴリー」で並んでいる。問題を作るときに使いやすいよう、**主に出る分野**で並べ直した（1つのサービスが複数の分野に出ることもある）。✕ は 2-7 の「正解にしない」に当たるもの。

| 主な分野 | 範囲内のサービス（試験ガイドの付録より） |
| --- | --- |
| 1 クラウドのコンセプト | AWS Well-Architected Tool／移行：Application Migration Service・DMS・SCT・Migration Evaluator・Application Discovery Service ✕・Migration Hub ✕ |
| 2 セキュリティとコンプライアンス | IAM・IAM Identity Center・Artifact・ACM・CloudHSM・Cognito・Detective・Directory Service・Firewall Manager・GuardDuty・Inspector・KMS・Macie・RAM・Secrets Manager・Security Hub・Shield・WAF／監査：CloudTrail・Config・CloudWatch／Systems Manager・Trusted Advisor・Organizations・Control Tower・Service Catalog |
| 3 クラウドテクノロジーとサービス | コンピューティング：EC2・Batch・Elastic Beanstalk・Lightsail・Outposts・Auto Scaling／コンテナ：ECR・ECS・EKS／サーバーレス：Lambda・Fargate／DB：Aurora・DocumentDB・DynamoDB・ElastiCache・Neptune・RDS／ネットワーク：VPC・API Gateway・CloudFront・Direct Connect・Global Accelerator・PrivateLink・Route 53・Transit Gateway・AWS VPN（Site-to-Site VPN・Client VPN）／ストレージ：S3・S3 Glacier（ストレージクラス）・EBS・EFS・FSx・Storage Gateway・Backup・Elastic Disaster Recovery／分析：Athena・EMR・Glue・Kinesis・OpenSearch Service・Quick Sight・Redshift／AI/ML：Comprehend・Lex・Polly・Amazon Q（下の注）・Rekognition・SageMaker AI・Textract・Transcribe・Translate／アプリ統合：EventBridge・SNS・SQS・Step Functions／ビジネス：Connect・SES／開発：AWS CLI・CodeBuild・CodePipeline・X-Ray／EUC：AppStream 2.0・WorkSpaces・WorkSpaces Secure Browser ✕／Amplify・IoT Core／CloudFormation・マネジメントコンソール |
| 4 請求、料金、サポート | Budgets・Cost and Usage Reports・Cost Explorer・Marketplace・Organizations（一括請求）・AWS サポート・Health Dashboard・Trusted Advisor・Compute Optimizer・License Manager・Service Quotas |

- 注（Amazon Q）：**Amazon Q Business は新規の受付を終了**（2-7）。Amazon Q Developer の IDE のプラグインも終了予定（2027-04-30。https://docs.aws.amazon.com/general/latest/gr/sunset_services.html ）。Amazon Q を正解にする問題は、作る前に今の提供状況を確かめ、作れなければ作らない（要確認 Q5）。
- **CLF の範囲外**（付録。主なもの）：AppFlow・Clean Rooms・Data Exchange・DataZone・MSK／AppFabric・SWF／WorkDocs／Copilot・Wavelength／Activate・IQ・AWS Managed Services／Billing Conductor／Keyspaces・MemoryDB・AppConfig／Application Composer・CodeArtifact・CodeDeploy・CodeGuru・CloudShell・Device Farm／GameLift／IoT Device Defender・Greengrass・Monitron／Fraud Detector・Lookout for Metrics・Panorama・Personalize／Chatbot・Data Lifecycle Manager・Elastic Transcoder・Launch Wizard／Elemental の各サービス・IVS／Migration Hub Refactor Spaces・Transfer Family／Cloud Map・Network Access Analyzer・Ground Station・VPC Lattice／Cloud Directory・Network Firewall／RoboMaker／**FSx for Lustre**。

### 2-5. SAA の分野と配点・タスク（自分の言葉で要約）

| 分野 | 配点 | タスク（何ができる必要があるか） |
| --- | --- | --- |
| 1 セキュアなアーキテクチャの設計 | 30% | 1.1 AWS リソースへの安全なアクセス（複数アカウントのアクセス管理、IAM・Identity Center・フェデレーション、最小権限・MFA、ユーザー・グループ・ロール・ポリシーの認可の設計、STS・ロールの切り替え・クロスアカウント、Control Tower・SCP、リソースポリシー、Directory Service とロールのフェデレーション）／1.2 安全なワークロード（設定と認証情報の保護、サービスのエンドポイント、ポート・プロトコル、Cognito・GuardDuty・Macie、DDoS・SQL インジェクション、SG・ルートテーブル・NACL・NAT ゲートウェイの VPC 設計、パブリックとプライベートのサブネット、Shield・WAF・Identity Center・Secrets Manager、VPN・Direct Connect の保護）／1.3 データのセキュリティ（アクセスとガバナンス、復旧、保持と分類、KMS で保管時の暗号化、ACM・TLS で転送時の暗号化、キーのポリシー、バックアップとレプリケーション、ライフサイクルと保護のポリシー、キーのローテーション・証明書の更新） |
| 2 レジリエントなアーキテクチャの設計 | 26% | 2.1 スケーラブルで疎結合（API Gateway、Transfer Family・SQS・Secrets Manager などのマネージドサービス、キャッシュ、ステートレスとステートフル、イベント駆動、垂直と水平のスケール、CDN、コンテナへの移行、ALB、多層構成、pub/sub、Lambda・Fargate、オブジェクト・ファイル・ブロック、ECS・EKS、リードレプリカ、Step Functions）／2.2 高可用性・耐障害性（AZ・リージョン・Route 53、Comprehend・Polly などのマネージドサービス、ルートテーブル、DR 戦略〈バックアップと復元・パイロットライト・ウォームスタンバイ・アクティブ/アクティブ、RPO・RTO〉、フェイルオーバー、イミュータブルなインフラ、RDS Proxy、サービスクォータとスロットリング〈スタンバイ側のクォータ〉、耐久性とレプリケーション、X-Ray、単一障害点をなくす、アプリを変えられないレガシーの信頼性を上げる） |
| 3 高パフォーマンスなアーキテクチャの設計 | 24% | 3.1 ストレージ（ハイブリッド、S3・EFS・EBS の使い分け、将来の伸び）／3.2 コンピューティング（Batch・EMR・Fargate、エッジでの分散、pub/sub、EC2 Auto Scaling・AWS Auto Scaling、Lambda・Fargate、ECS・EKS、スケールの指標と条件、インスタンスタイプ、Lambda のメモリなどのサイズ）／3.3 DB（キャッシュ〈ElastiCache〉、読み取り中心か書き込み中心か、キャパシティユニット・インスタンスタイプ・プロビジョンド IOPS、接続とプロキシ、同種・異種の移行、リードレプリカ、サーバーレス・リレーショナルと非リレーショナル・インメモリ、エンジンの選び方〈MySQL と PostgreSQL〉、Aurora・DynamoDB）／3.4 ネットワーク（CloudFront・Global Accelerator、サブネットの層・ルーティング・IP アドレス、ALB、VPN・Direct Connect・PrivateLink、グローバル・ハイブリッド・多層のトポロジー、ロードバランスの選び方）／3.5 データの取り込みと変換（Athena・Lake Formation・Quick、取り込みの頻度、DataSync・Storage Gateway、Glue、取り込み口の保護、サイズと速度、Kinesis、データレイクの構築と保護、ストリーミング、可視化、EMR、.csv から .parquet への変換） |
| 4 コストを最適化したアーキテクチャの設計 | 20% | 4.1 ストレージ（リクエスタ支払い、コスト配分タグ・複数アカウントの請求、Cost Explorer・Budgets・Cost and Usage Report、FSx・EFS・S3・EBS、バックアップ、HDD と SSD のボリューム、ライフサイクル、DataSync・Transfer Family・Storage Gateway、アクセスパターン、コールドへの階層化、まとめてアップロードか1つずつか、転送の最安の方法、自動スケール、アーカイブ）／4.2 コンピューティング（スポット・RI・Savings Plans、エッジ処理、Outposts、インスタンスのファミリーとサイズ、コンテナ・サーバーレス、スケールと休止、ALB・NLB・GWLB の選び方、本番と非本番の可用性）／4.3 DB（キャッシュ、保持ポリシー、キャパシティユニット、接続とプロキシ、レプリカ、DynamoDB と RDS・サーバーレス、時系列・列指向、スナップショットの頻度、別の場所・別のエンジンへの移行）／4.4 ネットワーク（NAT インスタンスと NAT ゲートウェイ、共有の NAT か AZ ごとの NAT か、専用線・VPN・インターネット、Transit Gateway・VPC ピアリング、DNS、リージョン間・AZ 間・VPC エンドポイント・Global Accelerator での転送コスト、CDN、スロットリング、VPN の本数・Direct Connect の速度） |

### 2-6. SAA の範囲内のサービス（分野ごとに整理）と範囲外のサービス

| 主な分野 | 範囲内のサービス（試験ガイドの付録より） |
| --- | --- |
| 1 セキュア | IAM・IAM Identity Center・Organizations・Control Tower・Directory Service（Simple AD ✕）・Cognito・Secrets Manager・KMS・ACM・CloudHSM・Shield・WAF・Network Firewall・Firewall Manager・GuardDuty・Macie・Inspector・Detective・Security Hub・Artifact・RAM／VPC（SG・NACL・NAT）・Site-to-Site VPN・Client VPN・Direct Connect／Backup |
| 2 レジリエント | API Gateway・SQS・SNS・EventBridge・Step Functions・Amazon MQ・AppFlow・Transfer Family／Lambda・Fargate・ECS（Anywhere）・EKS（Anywhere・Distro）・ECR・Elastic Beanstalk・Serverless Application Repository／ELB・EC2 Auto Scaling・AWS Auto Scaling・Route 53・CloudFront／RDS・Aurora・Aurora Serverless（RDS Proxy）／X-Ray・CloudFormation・Systems Manager／Comprehend・Polly などの AI（2.2 の例） |
| 3 高パフォーマンス | S3・EBS・EFS・FSx（すべての種類）・Storage Gateway／EC2・Batch・EMR・Outposts・Wavelength・VMware Cloud on AWS（要確認 Q6）／ElastiCache・DynamoDB・Aurora・Redshift・Keyspaces・Neptune・DocumentDB／CloudFront・Global Accelerator・PrivateLink・Transit Gateway／Kinesis・Data Firehose・Kinesis Video Streams・MSK・Glue・Athena・Lake Formation・Quick・OpenSearch Service・Data Exchange・DataSync・Snow Family ✕ |
| 4 コスト最適化 | Budgets・Cost and Usage Report・Cost Explorer・Savings Plans・Compute Optimizer・Trusted Advisor・License Manager／S3 のストレージクラスと S3 Glacier（ボールトの単独サービスは ✕）／NAT ゲートウェイ・VPC エンドポイント・Direct Connect |
| どの分野にも | CloudTrail・CloudWatch・Config・Health Dashboard・Managed Grafana・Managed Service for Prometheus・Service Catalog・Well-Architected Tool・CLI・マネジメントコンソール／Amplify・Device Farm／SageMaker AI・Lex・Rekognition・Textract・Transcribe・Translate／Application Migration Service・DMS／Elastic Transcoder ✕（提供終了） |

- **SAA の範囲外**（付録。主なもの）：MWAA／Sumerian／Managed Blockchain／**Lightsail**／RDS on VMware／**CDK・CloudShell・CodeArtifact・CodeBuild・CodeCommit・CodeDeploy**・Corretto・FIS・ツールと SDK／Location Service／GameLift／**IoT のすべてのサービス**／MXNet・DeepComposer・DLAMI・Deep Learning Containers・DevOps Guru・Elastic Inference・HealthLake・Inferentia・Personalize・PyTorch・TensorFlow on AWS／コンソールのモバイルアプリ・Distro for OpenTelemetry／Elemental の各サービス・IVS／Migration Evaluator／Cloud Map／Braket／Ground Station。
- 試験ガイドには「試験での AWS サービスへの言及」のページもあり、本番では一部のサービスを短い名前で書くことがある（認定のページ）。問題文では、初めて出るときに正式な名前を書く。

### 2-7. 傾向メモと範囲の照らし合わせ（範囲にあるが計画に入っていなかったもの）

傾向メモ（市販模試の題材）は、市販模試に出た題材だけなので、**範囲内でも題材に入っていないサービスがある**。300問の題材の表（5-3）には、下のものを足す。逆に、**傾向メモに出てきたが範囲外のもの**は、正解にしない（誤りの選択肢には使ってよいが、そのサービスの知識がないと解けない問題にはしない）。

| | CLF | SAA |
| --- | --- | --- |
| 範囲内だが傾向メモになかった（**題材に足す**） | SES、Elastic Beanstalk、Lightsail、DocumentDB、ECR・EKS、AWS CLI・CodeBuild・CodePipeline・X-Ray、AppStream 2.0、Amplify、IoT Core、Translate、CloudFormation、Compute Optimizer、License Manager、Service Catalog、Service Quotas、Well-Architected Tool、Migration Evaluator、SCT、API Gateway、Global Accelerator、Client VPN、ACM、CloudHSM、Cognito、Directory Service、KMS、Secrets Manager、Fargate・Lambda（サーバーレスとして）、Backup、Elastic Disaster Recovery、Marketplace（Cost と分野2・4） | MSK、OpenSearch Service、Quick、Budgets・Cost Explorer・Cost and Usage Report、Serverless Application Repository、Wavelength・Outposts、ECS Anywhere・EKS Anywhere・EKS Distro、DocumentDB・Keyspaces・Neptune、X-Ray、Amplify・Device Farm、SageMaker AI、CloudTrail・Config・Systems Manager・Health Dashboard、Control Tower、Compute Optimizer・Trusted Advisor・License Manager・Service Catalog・Well-Architected Tool、Managed Grafana・Managed Service for Prometheus、Kinesis Video Streams、Application Migration Service、Client VPN・PrivateLink、Artifact・CloudHSM・Detective・Firewall Manager・GuardDuty・Inspector・Macie・Network Firewall・RAM・Security Hub、Backup、Elastic Beanstalk |
| 傾向メモにあったが**範囲外**（正解にしない） | Device Farm・CodeGuru・CodeArtifact、Data Exchange、AWS Managed Services、Keyspaces、IQ、Kendra・Timestream（一覧になく、しかも保守モード）、Snow ファミリー（CLF の一覧にない。しかも 2-8）、Cloud WAN（一覧にない） | Elastic Disaster Recovery（SAA の一覧にない。DR の考え方は 2.2 にある）、Lightsail、CodeBuild 系・CDK・SAM（SAM は一覧にない）、Forecast・Fraud Detector・Comprehend Medical（一覧にない）、SWF（一覧にない） |

**範囲外のサービスは出題しない**（正解にしない・そのサービスの知識がないと解けない問題にしない）。誤りの選択肢に使うときも、**範囲内のサービスの知識だけで誤りと分かる**ようにする。

### 2-8. 正解にしない・出題しないサービス（提供終了・新規受付終了・名前や推奨の変更）

確認日はすべて **2026-12-01**。「状態」の言葉は AWS の区分に合わせた：**保守**＝新しい利用者は使えない（今の利用者は使える）、**終了予定**＝終了の日が決まっている、**提供終了**＝もう使えない。
扱い：**正解にしない**＝誤りの選択肢には使ってよいが、「今は使えないから誤り」を根拠にしない（範囲内のほかの理由で誤りと分かるように書く）／**出題しない**＝問題にも選択肢にも使わない。

| サービス・機能 | 状態と日付 | 試験の範囲 | 扱い | 出典 |
| --- | --- | --- | --- | --- |
| Amazon QLDB | 提供終了 2025-07-31 | どちらの一覧にもない | 出題しない | full_shutdown_services.html |
| AWS OpsWorks（Stacks・Chef・Puppet） | 提供終了 2024-05-01 | なし | 出題しない | 同上 |
| AWS Snowmobile | 提供終了 2024-03-14 | SAA（Snow Family） | 正解にしない | 同上 |
| AWS Snowcone | 2024-11-12 に注文の受付を終了（公式ブログ「AWS Snow device updates」の検索結果で確認。本文は未読＝**要確認**） | SAA | 正解にしない | https://aws.amazon.com/blogs/storage/aws-snow-device-updates/ |
| AWS Snowball Edge | 2025-11-07 から新規の受付なし。**2026-12-31 に商用リージョンでの提供を終了**（Snowball のページ）。General Reference の提供終了の表には「AWS Snowball Edge 2025-11-12」とあり、食い違う（**要確認**） | SAA（Snow Family） | 正解にしない（オフラインのデータ移行は、範囲内の DataSync などで作る。要確認 Q4） | https://aws.amazon.com/snowball/ ・ https://docs.aws.amazon.com/snowball/latest/developer-guide/snowball-edge-availability-change.html |
| AWS Data Pipeline | 保守（新規の受付なし。開発者ガイドの冒頭）。日付は公式ブログで 2024-07-25（改訂履歴の日付と食い違う） | なし | 出題しない | https://docs.aws.amazon.com/datapipeline/latest/DeveloperGuide/what-is-datapipeline.html |
| Amazon Forecast | 保守（2024-07-29 発表。後継の案内は SageMaker Canvas） | なし | 出題しない | maintenance_services.html |
| Amazon Fraud Detector | 保守（2025-10-07 発表、2025-11-07 から新規不可） | CLF は範囲外の一覧 | 出題しない | maintenance_services.html・2025-10 のお知らせ |
| AWS App Mesh | 提供終了 2026-09-30 | なし | 出題しない | full_shutdown_services.html |
| AWS Server Migration Service（SMS） | 提供終了 2023-04-01（GovCloud の文書は 2022-03-31 と書き、食い違う） | なし | 出題しない（後継は Application Migration Service） | 同上 |
| CloudEndure Migration | 終了の公式の日付を確かめられなかった（**要確認**）。CloudEndure DR の GovCloud 版は 2025-10-01 に提供終了 | なし | 出題しない | full_shutdown_services.html |
| EC2 の Scheduled RI（スケジュールされたリザーブドインスタンス） | 購入できない（公式ブログの 2024-09-03 の追記。今後も提供の予定なし。代わりはオンデマンドキャパシティ予約と Savings Plans） | CLF 4.1・SAA 4.2 の購入オプション | 正解にしない | https://aws.amazon.com/blogs/aws/new-scheduled-reserved-instances/ |
| AWS CodeCommit | 2024-07-25 に新規の受付を止めたが、**2025-11-25 に新規の受付を再開** | CLF の一覧になし・SAA は範囲外 | 出題しない（範囲外のため）。「新規受付終了」の例にも使わない | https://docs.aws.amazon.com/codecommit/latest/userguide/history.html |
| AWS Cloud9 | 保守（2024-07-25 から新規の受付なし） | なし | 出題しない | maintenance_services.html |
| AWS CodeStar | 提供終了 2024-07-25 | なし | 出題しない | full_shutdown_services.html |
| Amazon CodeCatalyst | 保守（2025-11-07） | なし | 出題しない | maintenance_services.html |
| Amazon CodeGuru Reviewer | 保守（2025-10-07） | CLF は範囲外 | 出題しない | 同上 |
| Kinesis Data Analytics | **名前の変更**：2023-08-30 に Amazon Managed Service for Apache Flink へ。SQL 版（Kinesis Data Analytics for SQL）は**提供終了 2026-01-27** | SAA の一覧は「Amazon Kinesis」 | 旧名を使わない。SQL 版を正解にしない | https://aws.amazon.com/about-aws/whats-new/2023/08/amazon-managed-service-apache-flink/ ・ full_shutdown_services.html |
| CloudFront の OAI（オリジンアクセスアイデンティティ） | 公式で「レガシー、推奨しない」。今は OAC（オリジンアクセスコントロール）を使う | SAA | OAI を正解にしない。S3 を CloudFront からだけ読ませる問題の正解は OAC | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html |
| EFS のスループットモード | コンソールの既定で、ほとんどの用途で推奨は **Elastic**（API・CLI の既定はまだ Bursting） | CLF・SAA | 「突発的なアクセスにはバーストモード」を正解にしない | https://docs.aws.amazon.com/efs/latest/ug/performance.html |
| S3 の RRS（低冗長化ストレージ） | 公式の表で「推奨しない」（まだ使える） | — | 正解にしない | https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html |
| EC2-Classic・ClassicLink | 2022-08-15 に廃止（2023-08 に移行が完了） | — | 出題しない | https://docs.aws.amazon.com/vpc/latest/userguide/vpc-classiclink.html |
| Amazon SWF | **提供中**（非推奨ではない）。公式は「新しいアプリには Step Functions を検討」と勧める | どちらの一覧にもない（CLF は範囲外の一覧） | 出題しない | https://aws.amazon.com/swf/faqs/ |
| Amazon Elastic Transcoder | **提供終了 2025-11-13**（後継の案内は Elemental MediaConvert。範囲外） | **SAA の範囲内の一覧に残っている** | 出題しない | full_shutdown_services.html |
| AWS Migration Hub | 保守（2025-11-07 から新規の受付なし。後継の案内は AWS Transform） | **CLF の範囲内** | 正解にしない | https://docs.aws.amazon.com/migrationhub/latest/ug/migrationhub-availability-change.html |
| AWS Application Discovery Service | 保守（2025-11-07 から新規の受付なし） | **CLF の範囲内** | 正解にしない | https://docs.aws.amazon.com/application-discovery/latest/userguide/application-discovery-service-availability-change.html |
| Amazon Q Business | 新規の受付なし（後継の案内は AWS Quick。2026-11 に Amazon Quick から改名） | CLF の「Amazon Q」 | 正解にしない | https://docs.aws.amazon.com/amazonq/latest/qbusiness-ug/qbusiness-availability-change.html |
| Amazon Q Developer の IDE プラグイン | 終了予定（2026-04-30 発表、2027-04-30 終了。後継の案内は Kiro） | CLF の「Amazon Q」 | 正解にしない（要確認 Q5） | sunset_services.html |
| Amazon WorkSpaces Secure Browser | **2026-10-29 から新規の受付なし** | **CLF の範囲内** | 正解にしない | https://docs.aws.amazon.com/workspaces-web/latest/adminguide/workspaces-secure-browser-maintenance-mode.html |
| WorkSpaces の PCoIP・プール・Thin Client | 終了予定（2027 年） | CLF（WorkSpaces） | 正解にしない | sunset_services.html |
| Amazon Glacier（**ボールトを使う単独のサービス**。S3 Glacier Direct） | 新規の受付なし（料金のページでは 2025-12-15 から、2025-10 のお知らせでは 2025-11-07 から、と食い違う）。**S3 の Glacier ストレージクラス（Instant Retrieval・Flexible Retrieval・Deep Archive）は別物で、使ってよい** | CLF・SAA の「Amazon S3 Glacier」 | ボールト・ボールトロック・ボールトへの直接のアップロードを正解にしない。アーカイブは S3 のストレージクラスで作る | https://aws.amazon.com/s3/glacier/pricing/ ・ maintenance_services.html |
| S3 Select・S3 Glacier Select | 保守（2024-07-25） | — | 正解にしない（S3 のデータに SQL なら Athena） | maintenance_services.html |
| S3 Object Lambda | 保守（2025-11-07） | — | 正解にしない | 同上 |
| Directory Service の Simple AD | 保守（2026-06-30） | SAA（Directory Service） | 正解にしない（AWS Managed Microsoft AD・AD Connector は使ってよい） | 同上 |
| Amazon Kendra | 2026-07-30 から新規の受付なし（後継の案内は Bedrock のナレッジベース） | 範囲外 | 出題しない | https://docs.aws.amazon.com/kendra/latest/dg/kendra-availability-change.html |
| Timestream for LiveAnalytics | 保守（2025-06-20。InfluxDB 版がある） | 範囲外 | 出題しない | maintenance_services.html |
| SageMaker AI の Ground Truth・Clarify・Model Monitor・A2I・Debugger など | 保守（2026-06-30） | CLF・SAA の「SageMaker AI」 | 正解にしない（**AWS AI の問題にも関係する。要確認 Q12**） | 同上 |
| Comprehend のトピックモデリング等・Rekognition のストリーミングイベント等 | 保守（2026-03-31） | CLF・SAA（Comprehend・Rekognition） | その機能を正解にしない | 同上 |
| CloudTrail Lake | 保守（2026-03-31） | CLF・SAA（CloudTrail） | 正解にしない | 同上 |
| Systems Manager の Change Manager・Incident Manager・Application Manager | 保守（2025-11-07・2026-06-30） | CLF・SAA（Systems Manager） | その機能を正解にしない | 同上 |
| DMS Fleet Advisor | 提供終了 2026-05-20 | CLF・SAA（DMS） | 出題しない | full_shutdown_services.html |
| Amazon Inspector Classic | 提供終了 2026-05-20（今の Inspector は使ってよい） | CLF・SAA（Inspector） | 「Classic」を出題しない | 同上 |
| AWS WAF Classic | 提供終了 2026-10-07（今の WAF は使ってよい） | CLF・SAA（WAF） | 「Classic」を出題しない | 同上 |
| AWS IQ | 提供終了 2026-05-20 | CLF は範囲外 | 出題しない | 同上 |
| AWS Managed Services（AMS）Advanced | 終了予定（2027-06-30。Accelerate は続く） | CLF は範囲外 | 出題しない | sunset_services.html |
| サポートプラン Developer・Business・Enterprise On-Ramp | 2027-01-01 に終了 | CLF 4.3 | 出題しない（今のプランで作る） | https://docs.aws.amazon.com/awssupport/latest/user/support-plans-eos.html |
| Amazon Pinpoint・Chime・IoT Analytics・CodeStar・Mobile Hub・WorkSpaces Application Manager（WAM）・Lookout の各サービス・WorkDocs | 提供終了（2021〜2026） | なし | 出題しない | full_shutdown_services.html |
| DevOps Guru・Managed Blockchain・Infrastructure Composer | 終了予定 | 範囲外 | 出題しない | sunset_services.html |
| パブリック IPv4 アドレスの料金（使用中も有料） | **要確認**（作るときに VPC の料金のページで確かめる） | CLF 4.1・SAA 4.4 | 確かめてから使う | — |
| VMware Cloud on AWS | **要確認**（販売のしかたが変わったという情報があるが、公式で確かめていない） | SAA の範囲内 | 確かめるまで正解にしない | — |
| AppStream 2.0 の名前 | **要確認**（公式の別の文書に「Amazon WorkSpaces Applications」という名前が出てくる。名前が変わった可能性） | CLF の範囲内 | 名前を確かめてから使う | WorkSpaces Secure Browser の上の文書 |

- この表は、問題を作るバッチの最初に毎回見直す（AWS は月ごとに提供状況を変えている。2026 年だけで 3/31・6/30・9/29 にまとめて発表があった）。
- **試験ガイドの範囲内の一覧に残っていても、提供終了・新規受付なしのものは正解にしない**（例：SAA の Elastic Transcoder・Snow Family、CLF の Migration Hub・Application Discovery Service・WorkSpaces Secure Browser）。本番の古い問題では正解のこともあり得るが、このサイトは「今の AWS で正しいこと」を教える（要確認 Q4）。

---

## 3. サイトの形

### 3-1. URL・アプリ

| 試験 | URL（案） | アプリ | 手元の開発サーバー |
| --- | --- | --- | --- |
| クラウドプラクティショナー | `clf.study-shiken.com` | `apps/clf` | localhost:3005 |
| ソリューションアーキテクト アソシエイト | `saa.study-shiken.com` | `apps/saa` | localhost:3006 |

（今の割り当て：fe 3000・aif 3001・portal ほか 3002〜3004。サブドメインとアプリ名は要確認 Q2）

- Amplify Hosting に試験ごとの Amplify アプリを1つずつ作る（**開発者の手作業**。6章）。AIF と同じく、画面だけを持ち、バックエンドは基本情報のアプリ（`d2qyfr6ai85ouq`）のものを `ampx generate outputs` で使う。
- dev で試すドメイン：`dev-clf.study-shiken.com`・`dev-saa.study-shiken.com`（ログインの cookie の共有を試すため。10-multi-exam.md 9-11 と同じ）。

### 3-2. 画面（AIF にそろえる）

| 画面 | 中身 | AIF との違い |
| --- | --- | --- |
| トップ | 試験の概要、出題モードのタブ（模擬試験・分野別の練習・1問ずつ）、よくある質問、記事への入口 | 分野は4つ |
| 模擬試験 `/mock` | 第1〜3回（65問。CLF 90分・SAA 130分。分野の配点どおり） | 時間 |
| 分野別の練習 `/practice` | 分野ごとに第1回〜（10問・時間なし） | 分野は4つ |
| 1問ずつ `/single` | 分野をチェックで選ぶ、出し方4つ（おすすめ・ランダム・未解答・間違えた） | 同じ |
| 結果・見直し `/result/[attemptId]` | 分類・正解・解説の見出しで区切る | 同じ |
| マイページ `/mypage` | 受験の履歴・分野別の正答率・連続学習日数・次にやること・1問ずつの記録 | 同じ |
| 記事 `/articles` | 試験の概要・出題範囲・合格点の意味・勉強の進め方（AIF の4本と同じ組み）。SAA は「よく出る対比」の記事も | 公開後に足す |
| ログイン `/login` | 共通のアカウント | 同じ |

- **ゲストの範囲**（AIF と同じ考え方。10-multi-exam.md 9-7）：**模擬試験の第1回**と、**分野別の練習の各分野の第1回**だけはログインなしで解ける。結果は記録しない。それより後の回と1問ずつは、ログインすると使える。サーバー側でも必ず確かめる（CLAUDE.md のルール2）。
- 本文に**コードのかたまり（JSON のポリシー・CloudFormation の一部）**を出す必要がある（SAA。5-5）。今の AIF の本文は、問題文が1つの文字列で、改行はそのまま出すが等幅の文字ではない（`ExamRunner.tsx` の `<p className="whitespace-pre-wrap">`）。**本文の形に `code` を足す**案を 5-5 に書いた（要確認 Q9）。
- 画面の作り方（要確認 Q10）：
  - 案A：`apps/aif` を `apps/clf`・`apps/saa` にコピーして、試験の設定だけ変える。早いが、同じ部品が3か所になり、直すときに3回直す（基本情報と AIF のログインの部品で、すでに「片方を直すときは両方」が起きている）。
  - 案B（**おすすめ**）：AIF の解答・結果・1問ずつ・マイページの部品を `packages/cert-ui`（仮の名前）に移し、`apps/aif`・`apps/clf`・`apps/saa` は試験の設定（名前・分野・時間・記事・よくある質問・色）だけを持つ。AIF の見た目と動きは変えない（移したあと、AIF の E2E と 375px・1280px の画面を、移す前と画素で比べる。9-13 と同じ確かめ方）。G検定など、このあと足す試験も同じ部品で作れる。

### 3-3. 入口（apps/portal）の見せ方（Ping-t の並べ方を参考に）

- 分野 `cloud-ai`（クラウド・AI の資格）の中に、**ベンダーの見出し「AWS 認定」**を置き、その下を**レベル**で分ける：
  - Foundational：AI プラクティショナー（AIF-C01）・クラウドプラクティショナー（CLF-C02）
  - Associate：ソリューションアーキテクト アソシエイト（SAA-C03）
- 各試験のカードに出すもの：試験の名前と試験コード、**1〜2文の説明**、**問題数（例：「300問・模擬試験3回」。回の組のファイルから数を作る）**、**「無料」**の印、**公式の試験のページへのリンク**（別タブ。「AWS の公式サイト」と分かる文字）、このサイトへのボタン。
- 見た目は今の入口のカード（色・枠・文字の大きさ）のまま。データは `exams.ts` の `ExamEntry` に、`vendor`・`level`・`officialUrl`・`questionCount`・`free` の項目を足して持つ案（G検定は別のベンダー〈JDLA〉の見出しになる）。
- **予定の試験の名前は公開まで画面に出さない**（9-15）。CLF・SAA のカードは、公開の作業（AWS-10）で `EXAMS` に足す。それまでは、コードに足しても画面に出ないようにする（例：`hidden: true` の項目。要確認 Q11）。
- 「AWS とは関係のない非公式の学習サイト」であることと商標の表記は、AIF と同じく各サイトと入口に出す。

---

## 4. サーバー側の作り方の案（比べた結果とおすすめ）

### 4-1. 今の AIF のつくり（コードを読んで分かったこと）

- 表：`AifSession`・`AifAttempt`・`AifAnswerHistory`（`apps/fe/amplify/data/resource.ts`）。どれも「本人は読むだけ、書くのは Lambda だけ」。**試験を表す項目はない**。ただし、**回の ID（`aif-mock-01`・`aif-p3-02`）と問題の ID（`aif-0001`）に、試験の名前が先頭に付いている**。
- Lambda：`startAifSession`・`saveAifSession`・`submitAifAttempt`・`getAifResume`・`getAifReview`・`getAifSingle`・`submitAifSingle`・`getAifMyStats` の8つ（`apps/fe/amplify/functions/aif-*`）。どれも最初に `requireSub` でログインを確かめる。
- 問題と回は DB に入れず、`apps/fe/amplify/functions/_lib/aif-pool.json`（439問で約1.7MB。正解・解説を含む）を Lambda に同梱している（`_lib/aif.ts`）。`apps/aif/scripts/build-sets.ts` が作る。
- 純粋なロジックは `packages/aif-core`。**試験に決め打ちの値がある**：分野は1〜5（`DomainId = 1|2|3|4|5`・`DOMAINS`）、時間は90分（`MOCK_MINUTES`）、本文の `exam: "aif"`、回の ID の頭 `aif-`、ゲストの範囲。CLF・SAA は分野が4つ、SAA は130分なので、このままでは使えない。
- ほかに AIF の表を読むところ：退会（`delete-account`。Aif* の本人の行をすべて消す）、入口のマイページ（`portal-get-overview`。`AifAttempt`・`AifAnswerHistory` の本人の行を**すべて AWS AI の記録として**数える）、`backend.ts` の権限（表ごと・索引ごとに最小限）。

### 4-2. 3つの案

| | 案1：試験ごとに複製 | 案2：新しい共通の表と Lambda（AIF はそのまま） | 案3：今の Aif* の表と aif-* の Lambda に「試験」を足して共通にする |
| --- | --- | --- | --- |
| 中身 | `Clf*`・`Saa*` の表（3×2）と `clf-*`・`saa-*` の Lambda（8×2）、`clf-pool.json`・`saa-pool.json` を作る | `Cert*`（仮）の表3つと `cert-*` の Lambda 8つを作り、CLF・SAA はそこへ。引数に試験（`exam: "clf" \| "saa"`） | 引数に `exam`（省略したら `"aif"`）を足す。どの試験かは回の ID・問題の ID の頭（`aif-`・`clf-`・`saa-`）でも確かめる。表は今のまま |
| 増える AWS の資源 | 表6・Lambda 16（＋ロール・リゾルバー） | 表3・Lambda 8 | **なし**（同梱の問題のファイルが増えるだけ） |
| 本番の AIF への影響 | なし | なし | **AIF の Lambda のコードが変わる**（引数は省略できるので、今の AIF の画面はそのまま動く） |
| 記録の互換性 | 別の表なので問題なし | 別の表なので問題なし。AIF をあとで移すなら、記録の移し替えが要る | **今の記録はそのまま使える**（ID の頭が `aif-` なので、AIF の記録と分けられる。移し替え不要） |
| 退会・入口のマイページ | 退会に表6つを足す。入口のマイページに2試験分を足す | 退会に表3つを足す。入口のマイページに足す | 退会は**直さなくてよい**（Aif* の本人の行はすでに全部消す）。入口のマイページは、ID の頭で試験ごとに分けるよう**直す必要がある**（直さないと CLF・SAA の記録が AWS AI に数えられる） |
| 直すときの手間 | 同じ直しを3か所に | 2か所（AIF と共通） | 1か所 |
| このあとの試験（G検定など） | また複製 | 表・Lambda はそのまま、設定を足すだけ | 同じ（ただし表の名前が「Aif」のままで分かりにくい） |
| 気をつけること | CloudFormation の1つのスタックの資源の数（上限 500）に近づくおそれ。Lambda が多いとデプロイも遅い | 名前が分かりやすい。AIF と新しい共通の Lambda が並ぶ間は、2つのやり方が残る | 表の名前（`Aif*`）と中身（AWS 認定3つ）がずれる（**表の名前は変えられない**。変えると作り直しになり、記録が消える）。同梱のファイルが 3試験分（約4MB）になり、Lambda の起動が少し遅くなる |

### 4-3. おすすめ：**案2**（新しい共通の表と Lambda を作り、AIF はそのまま）

理由：
1. **本番の AIF に触れない**。AIF は公開中で、利用者の記録がある。案3は記録の互換性はよいが、公開中の AIF の Lambda 8つと入口のマイページを同時に変えることになり、間違えたときの影響が大きい。案2なら、CLF・SAA で失敗しても AIF の動きは変わらない（基本情報と AIF を別の表にしたときと同じ考え方。9-7）。
2. **表と Lambda の名前が中身と合う**（`Cert*`・`cert-*`。仮の名前、要確認 Q3）。学生が読むコードとして分かりやすい。案3は「`AifSession` に SAA の記録が入る」ことを、ずっとコメントで説明し続けることになる。
3. **このあとの試験（G検定など、同じ択一・複数選択の形）も、設定と問題を足すだけで同じ表と Lambda に乗る**。案1のように試験ごとに資源が増えない。
4. 増える資源は表3・Lambda 8 で、案1の半分。

あわせて行うこと：
- `packages/aif-core` の決め打ちの値（分野・時間・ID の頭・ゲストの範囲）を、**試験の設定（`ExamSpec`：試験の ID・分野と配点・問題数・時間・練習の問題数・模擬試験の回数の上限）を引数で受け取る形**にする。置き場所は `packages/cert-core`（仮）を新しく作り、AIF は今の `aif-core` を使い続ける（AIF のロジックも変えない）。AIF をあとで共通の形に寄せるかは、CLF・SAA が動いてから決める。
- 新しい表には `exam` の項目を最初から持たせ、マイページ・1問ずつ・入口は `exam` で絞る（ID の頭だけに頼らない）。
- 同梱の問題は試験ごとのファイル（`_lib/clf-pool.json`・`_lib/saa-pool.json`）。Lambda は受け取った `exam` のファイルだけを使う（知らない `exam` は断る）。
- 退会（`delete-account`）に `Cert*` の3つの表を足す。入口のマイページ（`getPortalOverview`）に `clf`・`saa` を足す。連続学習日数は今の `UserStats`（試験をまたいで1つ）。
- **案3にしたい場合**（AWS の資源を増やしたくない場合）は、AIF の Lambda の引数を省略可能にし、入口のマイページを先に ID の頭で分ける形に直してから、CLF・SAA を足す。決めるのは開発者（要確認 Q3）。

---

## 5. 問題の作り方

### 5-1. 形式と ID

- 形式は **AIF と同じ body と key**（1問2ファイル。`apps/clf/content/questions/body/clf-0001.json`・`key/clf-0001.json`。SAA は `apps/saa/...saa-0001.json`）。body は画面に送ってよいもの（問題文・選択肢・正解の数・分野・テーマ・難易度・状態）、key は正解・解説（`expl` の部品・`choiceNotes`）。**正解と解説はブラウザに先に送らない**（CLAUDE.md のルール1）。
- ID：`clf-0001`〜`clf-0300`、`saa-0001`〜`saa-0300`。回は `clf-mock-01`・`clf-p1-01` の形。
- 選択肢は択一が4つ（A〜D）、複数選択が5つ（A〜E）で「（2つ選択）」。
- 状態：`draft` → 検証で合ったら `reviewed`。**回に入れる・Lambda に同梱するのは `reviewed`・`published` だけ**（CLAUDE.md のルール6）。
- key に**事実を確かめた記録**を足す（AIF にはない項目）：`factCheck: { checkedOn: "2026-12-xx", sources: ["https://docs.aws.amazon.com/..."] }`。数値（耐久性・取り出し時間・割引率・上限・SLA・料金）と提供状況を問題や解説に使ったら必ず書く。形式チェックで、数値を含む問題に `factCheck` がないと落とす。

### 5-2. 300問の配分（公式の配点に合わせる）

**CLF**（配点 24/30/34/12）

| 分野 | 全体（300） | 模擬試験1回（65） | 模擬試験3回（195） | 残り（練習・1問ずつで初めて出る） | 分野別の練習（10問の回） |
| --- | --- | --- | --- | --- | --- |
| 1 クラウドのコンセプト | 72 | 16 | 48 | 24 | 7回 |
| 2 セキュリティとコンプライアンス | 90 | 19 | 57 | 33 | 9回 |
| 3 クラウドテクノロジーとサービス | 102 | 22 | 66 | 36 | 10回 |
| 4 請求、料金、サポート | 36 | 8 | 24 | 12 | 3回 |
| 計 | 300 | 65 | 195 | 105 | 29回 |

**SAA**（配点 30/26/24/20）

| 分野 | 全体（300） | 模擬試験1回（65） | 模擬試験3回（195） | 残り | 分野別の練習（10問の回） |
| --- | --- | --- | --- | --- | --- |
| 1 セキュアなアーキテクチャ | 90 | 19 | 57 | 33 | 9回 |
| 2 レジリエントなアーキテクチャ | 78 | 17 | 51 | 27 | 7回 |
| 3 高パフォーマンスなアーキテクチャ | 72 | 16 | 48 | 24 | 7回 |
| 4 コストを最適化したアーキテクチャ | 60 | 13 | 39 | 21 | 6回 |
| 計 | 300 | 65 | 195 | 105 | 29回 |

- 模擬試験1回の分野の数は、AIF と同じ最大剰余法（`domainCounts`）で計算した値。
- 分野別の練習は、AIF と同じく**その分野の全部の問題**から10問ずつ組む（練習と模擬試験で同じ問題が出ることがある。AIF と同じ）。端数（CLF の分野1・3の2問、分野4の6問、SAA の分野2の8問・分野3の2問）は1問ずつのモードだけで出る。
- **注意**：今の回の組み方（`buildSets`）は「足りる限り模擬試験を足す」ので、この配分だと**4回めの模擬試験ができてしまう**（残りの105問でも各分野の数が足りるため）。「模擬試験は3回」にするなら、試験の設定に**模擬試験の回数の上限**を持たせる。4回にするかは要確認 Q7。
- 問題を作る順番：まず**模擬試験 第1回の65問**（ゲストが解ける回）と各分野の練習の第1回分 → 第2・3回分 → 残り。こうすると、途中でも「第1回だけ公開できる」状態になる。

### 5-3. 難易度の配分

body の `level` は AIF と同じ2段（`basic`・`advanced`）。

| | basic（基本：名前と役割・頻出の対比） | advanced（本番：状況＋制約から構成を選ぶ・紛らわしい対比・読み取り） |
| --- | --- | --- |
| CLF | 60%（180問。模擬1回あたり約39問） | 40%（120問。約26問） |
| SAA | 35%（105問。約23問） | 65%（195問。約42問。うち読み取り〈ポリシーの JSON・CloudFormation・CIDR・計算〉が約1割強＝35問前後） |

- 根拠：傾向メモ（CLF は「基本」と「本番」の2段＋少しの応用、SAA は3〜4割が基本の型・5割が構成選択・1割強が読み取り）。
- 模擬試験の各回で、basic と advanced の割合をそろえる（回によって難しさが大きく違わないように）。3段にするかは要確認 Q7。

### 5-4. 作り方の決まり（傾向メモに基づく。2試験共通）

**問題を作る担当が必ず守る形**（傾向メモの節を参照する。メモは他者の問題の文ではなく、数えた「形」の要約）：
- CLF：`docs/research/aws-trends/clf-c02-trends-2026-12-01.md` の **第8節「問題文の長さと、状況設定の定石」**——長さの目安（問題文1〜3文・50〜150字、選択肢はサービス名か40字まで、解説は正解の理由2〜3文＋各選択肢1文）、状況設定の順番（主語とやりたいこと → 要件1つ → 問い）、問いの型の割合、合図の言葉。
- SAA：`docs/research/aws-trends/saa-c03-trends-2026-12-01.md` の **第11節**——長さの目安（問題文2〜5文・150〜300字で400字を超えない、選択肢40〜90字で長さをそろえる、読み取りの資料は15行前後まで、解説は正解の理由3〜5文＋各選択肢1〜2文）、**状況設定の順番（主語と業種 → 今の構成 → 出来事・困りごと → 要件と最優先の制約 → 問い）**、**合図の言葉**（状況の1語が答えの方向を決める）、**誤りの選択肢の4つの作り方（1点だけ違う／動くが過剰／要件の一部しか満たさない／役割の取り違え）**。
- 形式チェック（AWS-1）で、長さの目安（字数・行数）を超えたものに警告を出す。

1. **1問1論点**。問題文の条件だけで正解が1つに決まるように書く（「条件しだいで答えが変わる」問題にしない）。
2. **紛らわしい対比**で誤りの選択肢を作る（傾向メモの対比の表。例：CloudWatch／CloudTrail／Config、WAF／Shield／GuardDuty／Inspector、SG／NACL、S3／EBS／EFS、購入オプション、Budgets／Cost Explorer／料金見積りツール）。
3. **複数選択は「2つ選ぶ」まで、各回の約1割**（65問の回で6〜7問）。「すべて選ぶ」は使わない。否定形（正しくないもの）はごく少数。
4. **造語の選択肢は使わない**（本番は実在のものだけ）。
5. **提供終了・新規受付終了のサービスを正解にしない**（2-8 の表）。誤りの選択肢に使うときも「今は使えない」を誤りの根拠にしない。**範囲外のサービスは出題しない**（2-4・2-6・2-7）。
6. **数値・提供状況・既定の動きは、作るときに公式の文書で確かめ、確かめた日と URL を key の `factCheck` に残す**。確かめられないことは、その知識に頼らない問題にする。
7. **実在の企業名・人名は使わない**（「ある会社」「A社」など）。
8. 解説は AIF と同じ形（`expl`：正解の理由 → すべての誤りの選択肢が違う理由〈`choiceNotes`〉→ 覚えるポイント）。自分の言葉で、簡潔に。長い補足は記事に回す。
9. 句読点は問題文・解説では「，」「。」（CLAUDE.md）。サービス名は試験ガイドの表記（2-3 の注）。
10. **他者の問題を写さない**：市販模試・他社の問題集・AWS の本番の問題の、**問題文・選択肢・解説・場面の組み合わせ（どんな会社が、どんな構成で、何に困っているか）を写さない**。問題を作る担当には、傾向メモ（自分の言葉でまとめたもの）だけを渡し、元の資料は渡さない。作ったあとに、検証の担当が「よく知られた問題集の問題に似すぎていないか」も見る。

**SAA だけの決まり**（`saa-c03-trends-2026-12-01.md` の5・10節）：
- 問題文は「状況（2〜5文）＋**最優先の制約**（1つか2つ）＋問い」。最優先の制約（「運用の手間を最小に」「最もコスト効率よく」「ダウンタイムなしで」「最小権限で」「既存の構成を大きく変えずに」など）を**必ず書く**。書かないと「動くが最適でない」選択肢との区別がつかず、正解が2つになる。
- 選択肢は**構成の文**（「〇〇を作り、△△を設定する」）。誤りの選択肢は次の4種類で作る（メモ第11節）：**① 正解と1点だけ違う**（サービス1つ・設定1つ・向き・場所）、**② 動くが過剰**（高い・手間が多い）、**③ 要件の一部しか満たさない**、**④ 役割の取り違え**（名前が近いサービス）。「提供終了の古い方法」を誤りの選択肢の種類にしない。
- **各模擬試験の回に、JSON のポリシー（IAM ポリシー・バケットポリシー・SCP など）を読む問題を1〜2問**入れる（Allow と Deny の評価、Condition など）。CloudFormation の一部・CIDR の計算も読み取りの型として少し入れる。
- 新しめの題材（AI サービス・データ連携・コンテナ・Identity Center）を必ず入れる（2-7 の「題材に足す」も）。

**CLF だけの決まり**（`clf-c02-trends-2026-12-01.md` のまとめ）：
- 問題文は1〜3文の状況＋要件。サービスを1つ選ぶ形が中心。
- AWS CAF の6つの観点、Well-Architected の6本の柱と設計原則、責任共有モデル（サービスの種類ごと）、サポートプラン（**今のプラン**）を必ず扱う。

### 5-5. 本文にコードのかたまりを出す（SAA の JSON のポリシー）

- 今の AIF の body の形（`packages/aif-core/src/types.ts` の `QuestionBody`）は、問題文が1つの文字列（`question`）だけで、**コードのかたまりを等幅で出す項目がない**。問題文に JSON を書けば改行は出るが、ふつうの文字のままで読みにくく、スマホでは折り返して形が崩れる。
- 案：body に `code?: { lang: "json" | "yaml" | "text"; text: string; caption?: string }` を足し、問題文と選択肢の間に `<pre>`（等幅・横にスクロール・折り返さない）で出す。React が文字として書き出すので、HTML を流し込まない（CLAUDE.md のルール7の考え方）。形式チェックで、`lang: "json"` は JSON として読めることを確かめる。解説の部品（`expl`）にも `code` の部品を足す。
- 正解ではないので、ブラウザに送ってよい。決めるのは開発者（要確認 Q9）。

### 5-6. バッチと検証の流れ

- **10問ずつのバッチ**（例：`clf-b01`〜`clf-b30`、`saa-b01`〜`saa-b30`）。1バッチは同じ分野・近いテーマでまとめ、テーマの一覧（5-2 の配分と 2-7 の「題材に足す」）から重ならないように割り当てる。
- **作る担当と確かめる担当を分ける**（別の文脈＝別のセッション・別の担当）。基本情報のスキル `kamokub-question-author`・`kamokub-question-verify` の考え方：
  1. 作る：傾向メモと 2-8 の表と公式の文書を見て、10問を `draft` で作る。数値・提供状況は `factCheck` に残す。
  2. 確かめる：**正解を見ずに解く**。合わない・正解が2つある・範囲外・提供終了を正解にしている・写しの疑いがあるものは「要確認」に戻す。
  3. 照合：作った正解と解いた答えを比べ、合ったものを `reviewed` にする。
- AWS 認定用のスキル（作る・確かめる）を用意する（今のスキルは基本情報用。AIF のときも「AWS AI 用のスキルを作る」とした）。大量に作るときは、開発者の決まり（ワークフローで並行。決定は出どころごとプロンプトに書く）に従い、各担当のプロンプトに「他者の問題を写さない」「2-8 の表」「範囲外は出さない」を必ず書く。

---

## 6. ロードマップ（マイルストーン）

1回の作業は1マイルストーン以内。各マイルストーンの最後に lint・test・build（と E2E）、progress.md の更新、コミット。**本番への反映は、開発者の指示があったときだけ。**問題の作成（AWS-2〜5）と画面・サーバーの作業（AWS-6〜8）は並行できる。

| # | 名前 | やること | 完了の条件 | 開発者の手作業 |
| --- | --- | --- | --- | --- |
| AWS-0 | 計画の確認 | この文書の確認、8章の要確認事項の決定 | 開発者の決定を1章に書いた | 決める |
| AWS-1 | 範囲と計画 | 2章の表を問題作りの資料にする（テーマの一覧、2-8 の表）。AWS 認定用の「作る」「確かめる」スキルを用意。形式チェック（`content:check` の CLF・SAA 版。`factCheck`・範囲外・2-8 の表にあるサービスの名前を正解に使っていないかを機械で見る） | スキルと形式チェックがあり、見本の5問が通る | なし |
| AWS-2 | CLF の問題作成 | 30バッチ（300問）を `draft` で作る。模擬試験 第1回分から | 300問が形式チェックを通る | なし |
| AWS-3 | CLF の検証 | 別の文脈で解いて照合。合ったものを `reviewed`、合わないものを直して再検証 | 300問が `reviewed`（足りなければ数を報告） | 迷う問題の判断 |
| AWS-4 | SAA の問題作成 | 同じく30バッチ。JSON の読み取りの問題を含む（5-5 が決まっていれば `code` を使う） | 300問が形式チェックを通る | なし |
| AWS-5 | SAA の検証 | AWS-3 と同じ | 300問が `reviewed` | 迷う問題の判断 |
| AWS-6 | 共通のロジック | `packages/cert-core`（仮）：試験の設定、採点（複数選択）、回の組み方（模擬試験の回数の上限）、ゲストの範囲、マイページの集計。回を組むスクリプト（`sets.json` と Lambda に同梱する `*-pool.json`）。本文の `code`（決まれば） | 単体テストが通る。AIF のテスト・ビルドが変わらず通る | なし |
| AWS-7 | サーバー側 | 4章で決めた案（おすすめは案2）で、表・Lambda・権限（最小限）・退会・入口のマイページ。sandbox で結合テスト（ゲストは使えない・正解を先に返さない・本人の分だけ・2回目の提出は拒否・退会で消える・AIF の記録と混ざらない） | sandbox の結合テストがすべて通る。基本情報・AIF の結合テストも通る | sandbox の起動の確認 |
| AWS-8 | 画面 | `apps/clf`・`apps/saa`（3-2。案B なら先に部品を `packages/cert-ui` へ移し、AIF の画面が変わらないことを確かめる）。ゲストの範囲、ログイン、マイページ、PWA、スマホの決まり（9-12〜9-16）、SEO の土台（noindex のまま） | E2E（ゲスト・ログインして解く・マイページ・スマホ）。ブラウザ用のファイルに正解・解説がないことをビルドの出力で確かめる | なし |
| AWS-9 | 記事・入口の準備 | 記事（概要・出題範囲・合格点の意味・勉強の進め方）、よくある質問、SNS の画像、入口のカード（3-3。公開まで画面に出さない） | ビルドと SEO の E2E が通る（noindex のまま） | 記事の文の確認 |
| AWS-10 | dev で確かめる | **開発者**が Amplify のアプリを2つ作る → こちらで `amplify.yml` に手順を足す → dev のサイトで E2E。もう一度 Coming soon と試験ガイドと 2-8 の表を確かめる | dev の E2E が通る。表と版の見直しが済む | 下の手順 |
| AWS-11 | 公開の手順（**ここで止める**） | 公開の手順書を開発者に渡す（ドメイン・noindex を外す・入口のカード・お知らせ・main への反映）。実行は開発者の指示があってから | 手順書を渡した | 公開するかの判断 |

**開発者の手作業**（AWS-10。AIF のとき〈10-multi-exam.md 9-9〉と同じ流れ）：
1. Amplify のコンソールで「新しいアプリ」→ GitHub のこのリポジトリを選び、モノレポのフォルダに `apps/clf`（次に `apps/saa`）を指定する。ブランチは dev から。アプリの名前は `study-shiken-clf`・`study-shiken-saa`（案）。GitHub の連携の承認が要るので、開発者が行う。
2. アプリのサービスロールを、基本情報のアプリと同じもの（AmplifySSRLoggingRole-…）にする（AIF の最初のビルドで、コンソールが作ったロールでは `cloudformation:GetTemplateSummary` が許されず失敗したため。**IAM の変更は行わない**）。
3. 作ったアプリの ID をこちらに伝える（`amplify.yml` と `backend.ts` の `CLF_ORIGIN`・`SAA_ORIGIN` に使う）。
4. dev ブランチに `dev-clf.study-shiken.com`・`dev-saa.study-shiken.com` をつなぐ（Route 53 の同じアカウントのゾーン。既存のレコードは変えない）。
5. 公開のとき（AWS-11 のあと、開発者の指示で）：main ブランチを作る → `clf.study-shiken.com`・`saa.study-shiken.com` をつなぐ → 入口のカードを出す。

**気をつけること**（AIF の記録から）：CLF・SAA の画面のビルドは基本情報のバックエンドの接続先を読む。バックエンドに API を足したときは、基本情報のビルドが終わってから CLF・SAA をビルドし直す。

---

## 7. 気をつけること（リスク）

| リスク | 対策 |
| --- | --- |
| AWS の提供状況が変わり、正解が古くなる | 2-8 の表をバッチごとに見直す。key の `factCheck` に確認日。公開後も3か月ごとに、表と保守・終了予定・提供終了のページを見直す |
| 試験の新しい版が発表される | 2-1 の手順で確かめる。出ていれば新しい版に合わせて2章・配分・表を直す（開発者の決定） |
| 他者の問題に似てしまう | 傾向メモだけを渡す。場面は自分で作る。検証で「似すぎ」も見る |
| 本番の AIF を壊す | 案2（AIF に触れない）。案B で画面の部品を移すときは、AIF の E2E と画素の比較 |
| 問題の量が多く、検証が追いつかない | 10問のバッチで、作るのと確かめるのを並行。模擬試験 第1回分を先に仕上げる |

---

## 8. 要確認事項（開発者に決めてほしいこと）

1. （決定済みのため削除：試験の版は「新しい版が発表されていれば新しい版に合わせる」。1章・2-1）
2. **サブドメインとアプリの名前**：`clf.study-shiken.com`「AWS クラウドプラクティショナー模試」、`saa.study-shiken.com`「AWS ソリューションアーキテクト アソシエイト模試」でよいか。
3. **サーバー側の作り方**：おすすめは案2（新しい共通の表 `Cert*` と Lambda `cert-*`。AIF はそのまま）。案1（試験ごとに複製）・案3（今の Aif* に試験を足す）にするか。名前（`Cert`）もあわせて。
4. **試験ガイドの範囲内だが提供終了・新規受付なしのサービス**（SAA の Snow Family・Elastic Transcoder、CLF の Migration Hub・Application Discovery Service・WorkSpaces Secure Browser など）：「正解にしない」でよいか。本番に古い問題が残っている可能性はあるが、このサイトは「今の AWS で正しいこと」を教える案。オフラインの大量データ移行の問題を作らないか、作るなら何を正解にするか。
5. **Amazon Q**（CLF の範囲内）：Q Business は新規受付なし、Q Developer の IDE プラグインも終了予定。Amazon Q の問題を作るか（作るなら、作るときに提供状況を確かめる）。
6. **VMware Cloud on AWS**（SAA の範囲内）：提供状況を確かめられていない。確かめるまで出題しない案でよいか。
7. **回の数と難易度**：模擬試験は3回（4回めはできるが作らない）でよいか、4回にするか。難易度は2段（basic・advanced。CLF 6:4、SAA 35:65）でよいか。
8. **合格の目安の出し方**：「このサイトの目安：CLF 70%・SAA 72%」（本番の 700・720/1000 は換算方法が非公開）でよいか。
9. **本文のコードのかたまり**（5-5）：body に `code` を足して等幅で出す案でよいか。AIF には使わない（AIF の画面は変えない）。
10. **画面の作り方**：おすすめは案B（部品を `packages/cert-ui` に移して3サイトで共有）。案A（apps/aif をコピー）にするか。
11. **入口の見せ方**：AWS 認定を「ベンダー → レベル」で並べ、カードに説明・問題数・無料・公式へのリンクを出す案でよいか。公開前の試験は `hidden` の印で画面に出さない案でよいか。
12. **AWS AI（公開中）への影響**：今回の確認で、AWS AI の問題が扱う **SageMaker AI の Ground Truth・Clarify・Model Monitor・A2I（2026-06-30 に保守＝新規の受付なし）、Amazon Kendra（2026-07-30 から新規の受付なし）、Amazon Q Business（新規の受付なし）**が分かった。AWS AI の問題（Ground Truth 24問・Clarify 22問・Model Monitor 22問・Kendra 7問・Q Business 8問などに名前が出る。正解かどうかは未確認）を見直すか。AIF の試験ガイドがまだこれらを範囲に入れているかも、あわせて確かめる必要がある（この計画の外の作業）。
13. **公開の目安**：CLF と SAA を同時に公開するか、問題がそろった順（CLF が先）にするか。

---

## 9. AWS-8 画面の結果（2026-12-02。Cloudflare に移したあとの形）

### 9-1. 作ったもの

| もの | 中身 |
| --- | --- |
| `packages/cert-ui`（新しい共通の部品） | 解答画面（ExamRunner）・結果（ResultView）・解説（ExplanationView。`code` の部品つき）・コードのかたまり（CodeBlockView。等幅・折り返さない・横にスクロール・文字として出すだけ）・1問ずつ（SingleView）・マイページ（MyPageView・SingleRecordSection・ReviewView）・回の一覧・ヘッダーとメニュー・ログイン画面、ページの中身（トップ・一覧・回・ログイン・マイページ・1問ずつ・見直し・404・オフライン）、外枠（ヘッダー・フッター・PWA・noindex）、API の呼び方（`exam` を必ず渡す）、ゲストの出題・採点（"server-only"）、OGP 画像（ASSETS でフォントを読む） |
| `apps/clf`（localhost:3005）・`apps/saa`（localhost:3006） | サイトの設定（`src/lib/site.ts`：名前・URL・説明・`indexable: false`）、よくある質問、問題のファイルの取り込み（`apps/api/src/content/<試験>-pool.json`。"server-only"）、回の一覧（`content/sets/sets.json`）、ゲストのサーバーアクション、薄いページのファイル、proxy.ts（知らない回は 404）、robots・sitemap・manifest・OGP、wrangler.jsonc（`study-shiken-clf`・`-saa`。本番の routes なし・`workers_dev: false`、env.dev は `routes: []`）、PWA（sw.js は AWS AI と同じ中身） |
| R2 | `study-shiken-clf-cache`・`-dev`、`study-shiken-saa-cache`・`-dev`（apac） |

- ゲストの範囲：模擬試験の第1回と各分野の練習の第1回（`canGuestTake`）。サーバーアクションでも必ず確かめる。それより後の回・1問ずつ・マイページはログインの案内。
- **公開はしていない**：全ページに `noindex, nofollow`（meta と X-Robots-Tag）、robots.txt は sitemap を知らせない（dev の組み立ては `Disallow: /`）。入口（apps/portal）にカードは出していない。独自ドメインもつないでいない。
- 解説記事・構造化データ（JSON-LD）はまだない（AWS-9）。JSON-LD は `dangerouslySetInnerHTML` が要るので、公開の前は出さない（この作業の指示を優先）。

### 9-2. 画面の部品の共通化の判断（Q10 の案B をどこまで行ったか）

- **CLF と SAA は `packages/cert-ui` を共有する（案B）。AWS AI（apps/aif）はまだ移していない。**
- 理由：
  1. AWS AI の部品は `packages/aif-core`（分野は 1〜5 の決め打ち・`code` がない・API の操作の名前が `*Aif*`）に結びついていて、CLF・SAA の `cert-core`（試験の設定を引数で受け取る・`exam` を渡す API）とは型も呼ぶ先も違う。AWS AI を同じ部品に載せるには、aif-core の型を cert-core に寄せるか、部品に2通りの呼び方を持たせる必要があり、公開中の AWS AI の画面と記録（`Aif*` の表）に触れることになる。
  2. AWS AI を移すときの確かめ（E2E と 375px・1280px の画素の比較。3-2）は、それだけで1回の作業になる。同じ時間に別の担当が apps/aif の package.json・robots.ts・proxy.ts を直していて、ぶつかる危険もあった。
  3. CLF と SAA の2つは、試験の設定とサイトの設定（名前・URL・説明）以外がまったく同じなので、共有の効果がいちばん大きく、危険はない（2つとも新しいサイト）。
- したがって今は、同じ部品が「AWS AI」と「cert-ui」の2か所にある（前の案Aなら3か所）。**apps/aif には触れていない**（package.json・robots.ts・proxy.ts も含めて変更なし）。
- **次の一歩の案**：AWS AI を cert-ui に移す作業を、別のマイルストーンとして行う（aif-core の値を `ExamSpec` の形で用意し、API の操作の名前を部品に渡す口〈今の `backend.ts` を差し替えられる形〉を足す → apps/aif のページを薄くする → AWS AI の E2E と画素の比較）。

### 9-3. 確かめたこと

- 単体テスト：CLF・SAA それぞれ（ゲストのサーバーアクション：問題文に正解・解説の項目がない・範囲の外と知らない回は断る・変な形の解答でも落ちない、manifest、sw.js が AWS AI と同じ、cert-ui の残り時間と出し方の読み取り）。
- **ブラウザ用のファイルに正解・解説がないこと**：`src/app/bundle.test.ts` が、ビルドのあとに `.next/static` と `.open-next/assets` のすべての文字のファイルを読み、全問の解説（explanation）と選択肢ごとの説明（choiceNotes）の先頭20字が含まれていないことを確かめる（同じ文がサーバー用の `.next/server` には入っていることも確かめ、確かめ方が効いていることを見た）。
- E2E（手元の API・dev の API）：結果は docs/progress.md の AWS-8。

### 9-4. AWS-10・AWS-11 を Cloudflare の形に直す案（6章の表の、Amplify を前提にした書き方の置きかえ）

6章の AWS-10・AWS-11 と「開発者の手作業」は Amplify Hosting を前提に書いてある。2026-12-02 に全体を Cloudflare に移したので、次のように直す案。

| # | 直した案 |
| --- | --- |
| AWS-10 dev で確かめる | Amplify のアプリは作らない。dev の Worker（`study-shiken-clf-dev`・`study-shiken-saa-dev`）は `npm run deploy:dev`（apps/clf・apps/saa）で出す（**AWS-8 で済み**）。dev の API（`study-shiken-api-dev`）の `CLF_ORIGIN`・`SAA_ORIGIN` に dev の URL が入っていることを確かめる。ドメインの `dev-clf.study-shiken.com` などは作らず、workers.dev の URL で E2E を流す（AWS AI と同じ）。もう一度 Coming soon・試験ガイド・2-8 の表を確かめる |
| AWS-11 公開の手順（ここで止める） | ① `site.ts` の `indexable` を true にする ② `wrangler.jsonc` の上の段に `"routes": [{ "pattern": "clf.study-shiken.com", "custom_domain": true }]` を足す（env.dev の `routes: []` は残す） ③ 本番の API の `CLF_ORIGIN`・`SAA_ORIGIN` を確かめる ④ `npx opennextjs-cloudflare build && npx opennextjs-cloudflare deploy`（本番。**開発者の指示があってから**） ⑤ 入口のカード（3-3）を出す ⑥ 解説記事・構造化データ（AWS-9） ⑦ お知らせ・main への反映。実行は開発者の指示があってから |
| 開発者の手作業 | Amplify のアプリ作成・サービスロール・Route 53 の作業はなくなる。残るのは「公開するかの判断」と、本番に出す指示だけ（Cloudflare のゾーンは同じアカウントにあり、独自ドメインの証明書と DNS は Worker の custom_domain が作る） |
