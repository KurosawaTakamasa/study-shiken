# Claude Duet の SAA-C03 の問題の取り込み（DI-1）の記録

- 変換した日：2026-12-21（docs/spec/24-duet-import.md の DI-1）
- 元のデータ：`docs/import/duet-2026-12-21/saa-500.json`（500 問。読むだけ）
- 変換のスクリプト：`python3 -I packages/cert-content/scripts/import-duet-aws.py write saa`（判定は同じフォルダの `decisions.json`、元の ID と新しい ID の対応は `id-map.json`）
- **入れた数：212 問**（すべて status draft）／**外した数：288 問**

## 分野ごとの数（入れたもの）

| 分野 | basic | advanced | 計 |
| --- | --- | --- | --- |
| 1 セキュアなアーキテクチャの設計 | 25 | 28 | 53 |
| 2 レジリエントなアーキテクチャの設計 | 23 | 41 | 64 |
| 3 高パフォーマンスなアーキテクチャの設計 | 17 | 37 | 54 |
| 4 コストを最適化したアーキテクチャの設計 | 16 | 25 | 41 |
| 計 | 81 | 131 | 212 |

- 複数選択（2つ選ぶ・選択肢5つ）：40 問。択一（選択肢4つ）：172 問
- 解説の図：SVG のファイル 85 枚（`apps/saa/public/figures/saa/`）・流れの図（flow の部品）141 個

## 外した問題と理由

| 元の ID | テーマ | 理由 |
| --- | --- | --- |
| S1-001 | IAM（ポリシー評価と明示的拒否） | 重なり：saa-0001（IAM の Allow があっても SourceIp 条件の明示的な Deny が優先，が正解の同じ問い） |
| S1-002 | IAM（EC2のIAMロール） | 重なり：saa-0006（EC2 のアクセスキーをやめ，インスタンスプロファイルの IAM ロールにする同じ問い） |
| S1-004 | IAM（アクセス許可の境界） | 重なり：saa-0012（開発者が作るロールにアクセス許可の境界を条件で強制する同じ問い） |
| S1-005 | IAM（サードパーティと外部ID） | 重なり：saa-0029（クロスアカウントロールの信頼ポリシーで sts:ExternalId により混乱した代理を防ぐ） |
| S1-006 | IAM（MFAを条件にした操作制限） | 重なり：saa-0010（aws:MultiFactorAuthPresent の条件付き Deny で MFA なしの破壊的操作を拒否） |
| S1-008 | IAM（クロスアカウントのS3アクセス） | 重なり：saa-0007（クロスアカウントの S3 は，バケットポリシーでロールを Principal にして許可） |
| S1-009 | IAM（Cognito IDプールとポリシー変数） | 重なり：saa-0031（ID プールの認証済みロールで ${cognito-identity.amazonaws.com:sub} のプレフィックスに限る） |
| S1-010 | IAM（タグによるABAC） | 重なり：saa-0013（aws:ResourceTag と aws:PrincipalTag の一致で起動・停止を許す ABAC） |
| S1-011 | IAM（IAM Identity Centerと外部IdP） | 重なり：saa-0028（Identity Center の ID ソースを外部 IdP にし SAML 2.0 と SCIM で同期） |
| S1-012 | IAM（IAM Roles Anywhere） | 重なり：saa-0015（社内 CA を IAM Roles Anywhere の信頼アンカーにして一時的な認証情報を得る） |
| S1-014 | IAM（ルートユーザーの保護） | 重なり：saa-0008（ルートユーザーに MFA，アクセスキー削除，日常は別の ID） |
| S1-018 | IAM（Cognitoユーザープール） | 重なり：saa-0033（Cognito ユーザープールで Google・Apple のソーシャルログインと MFA） |
| S1-019 | Organizations・SCP（SCPによるリージョン制限） | 重なり：saa-0020（NotAction でグローバルサービスを除き aws:RequestedRegion で拒否する SCP） |
| S1-022 | Organizations・SCP（Control Towerのランディングゾーン） | 重なり：saa-0017（Control Tower のランディングゾーンとコントロール，Account Factory は saa-0023） |
| S1-023 | Organizations・SCP（組織の証跡） | 重なり：saa-0022（組織の証跡でログ用アカウントのバケットに集める） |
| S1-024 | Organizations・SCP（aws:PrincipalOrgID条件） | 重なり：saa-0024（バケットポリシーの aws:PrincipalOrgID で組織内に限る） |
| S1-025 | Organizations・SCP（タグの強制と標準化） | 重なり：saa-0025（aws:RequestTag で拒否する SCP とタグポリシーの組み合わせ） |
| S1-026 | Organizations・SCP（SCPの継承と許可リスト） | 重なり：saa-0021（FullAWSAccess を外した OU の許可リスト SCP で，各階層の共通部分だけ許可） |
| S1-027 | KMS・暗号化（カスタマー管理キーの選択） | 重なり：saa-0056（aws/s3 からカスタマーマネージドキーにし，キーポリシーと180日のローテーション） |
| S1-031 | KMS・暗号化（既存RDSの暗号化） | 重なり：saa-0063（スナップショットを KMS キーで暗号化コピーして復元） |
| S1-032 | KMS・暗号化（S3バケットキー） | 重なり：saa-0064（S3 バケットキーで KMS のリクエストを減らす） |
| S1-033 | KMS・暗号化（CloudHSMの選択） | 重なり：saa-0057（専有の HSM が必要なら CloudHSM のクラスター） |
| S1-039 | Secrets Manager・ACM（DB認証情報の自動ローテーション） | 重なり：saa-0089（RDS のパスワードを Secrets Manager の自動ローテーションで管理） |
| S1-040 | Secrets Manager・ACM（Parameter Storeの使い分け） | 重なり：saa-0090（ローテーション不要の API キーは Parameter Store の SecureString が安い。saa-0086 も近い） |
| S1-041 | Secrets Manager・ACM（CloudFront用ACM証明書） | 重なり：saa-0055（CloudFront の証明書は us-east-1 の ACM で発行する） |
| S1-042 | Secrets Manager・ACM（ALBのHTTPS化と自動更新） | 重なり：saa-0058（ACM の DNS 検証で自動更新，ALB の HTTPS リスナーは saa-0065） |
| S1-045 | セキュリティサービス（GuardDutyによる脅威検出） | 重なり：saa-0076（不審な API・悪意のある通信の検出は GuardDuty） |
| S1-046 | セキュリティサービス（Macieによる機密データ検出） | 重なり：saa-0080（S3 の個人情報の検出は Macie のジョブ。saa-0076 も同じ） |
| S1-047 | セキュリティサービス（Inspectorによる脆弱性管理） | 重なり：saa-0085（EC2・ECR・Lambda の脆弱性の継続スキャンは Inspector） |
| S1-048 | セキュリティサービス（Security Hubによる集約） | 重なり：saa-0082（組織の検出結果と設定チェックを Security Hub の委任管理者に集める） |
| S1-049 | セキュリティサービス（WAFのマネージドルールとレート制限） | 重なり：saa-0049（WAF の SQL データベースのルールグループ）と saa-0051（レートベースのルール） |
| S1-050 | セキュリティサービス（検出結果への自動対応） | 重なり：saa-0084（GuardDuty の検出結果を EventBridge と Lambda で隔離用の SG に付け替え） |
| S2-001 | VPC・ネットワーク（ネットワークACLによるIP拒否） | 重なり：saa-0042（同じ範囲の IP をネットワーク ACL の Deny を小さい番号で入れて遮断する同じ問い） |
| S2-002 | VPC・ネットワーク（NACLとエフェメラルポート） | 重なり：saa-0041（NACL で 443 だけ許可し，アウトバウンドのエフェメラルポートを足す同じ問い） |
| S2-003 | VPC・ネットワーク（セキュリティグループの参照） | 重なり：saa-0040（IP が変わる送信元をセキュリティグループ ID で許可する同じ知識） |
| S2-008 | VPC・ネットワーク（Network Firewallのドメイン制御） | 重なり：saa-0044（Network Firewall のドメインリストのステートフルルールで外向きを絞る） |
| S2-009 | VPC・ネットワーク（Egress-Only IGW（IPv6）） | 重なり：saa-0043（IPv6 の外向きだけを Egress-Only IGW で許す同じ問い） |
| S2-012 | VPC・ネットワーク（GWLBによるインライン検査） | 重なり：saa-0126（他社製アプライアンスを GWLB とそのエンドポイントで透過的に入れる） |
| S2-015 | S3（アカウントレベルのBPA） | 重なり：saa-0067（アカウント単位の S3 ブロックパブリックアクセスを4つともオン） |
| S2-016 | S3（HTTPS通信の強制） | 重なり：saa-0065（aws:SecureTransport が false を Deny して HTTPS を強制） |
| S2-018 | S3（Object Lockコンプライアンスモード） | 重なり：saa-0068（ルートも外せない7年の WORM はオブジェクトロックのコンプライアンスモード） |
| S2-019 | S3（リーガルホールド） | 重なり：saa-0071（期限の分からない訴訟の保全にリーガルホールド） |
| S2-021 | S3（クロスアカウントアクセス） | 重なり：saa-0007（クロスアカウントの S3 読み取りでバケットポリシーとロールの両方に許可） |
| S2-022 | S3（署名付きURL） | 重なり：saa-0070（認証情報のない相手に期限付きの S3 署名付き URL） |
| S2-023 | S3（バージョニングとMFA削除） | 重なり：saa-0066（バージョニングと MFA Delete で完全削除に MFA を求める） |
| S2-024 | S3（オブジェクト所有者の設定） | 重なり：saa-0072（オブジェクト所有者を「バケット所有者の強制」にして ACL を無効） |
| S2-025 | S3（SSE-C） | 重なり：saa-0059（鍵を AWS に置かず暗号化は S3 に任せる SSE-C） |
| S2-026 | S3（組織内限定アクセス） | 重なり：saa-0024（aws:PrincipalOrgID で組織内に限りアカウントの列挙をやめる） |
| S2-027 | セキュリティサービス（WAFレートベースルール） | 重なり：saa-0051（ログイン画面への大量リクエストを WAF のレートベースルールで制限） |
| S2-028 | セキュリティサービス（WAFマネージドルールと地域制限） | 重なり：saa-0049，saa-0050（WAF のマネージドルールで SQLi と地理的一致で国を遮断） |
| S2-029 | セキュリティサービス（Shield Advanced） | 重なり：saa-0047（DDoS の専門チームとコスト保護は Shield Advanced） |
| S2-030 | セキュリティサービス（GuardDutyによる脅威検出） | 重なり：saa-0076（不審な通信や API 呼び出しの検出は GuardDuty という同じ知識） |
| S2-031 | セキュリティサービス（Macieによる機密データ検出） | 重なり：saa-0080（S3 の個人情報を Macie の機密データ検出で洗い出す） |
| S2-032 | セキュリティサービス（Inspectorによる脆弱性管理） | 重なり：saa-0085（EC2 と ECR の既知の脆弱性を Inspector で継続スキャン） |
| S2-033 | セキュリティサービス（Security Hubによる集約） | 重なり：saa-0082（組織の検出結果と基準チェックを Security Hub の委任管理者に集約） |
| S2-034 | セキュリティサービス（検出結果の自動対応） | 重なり：saa-0084（GuardDuty の検出を EventBridge と Lambda で隔離用 SG に付け替え） |
| S2-035 | セキュリティサービス（Detectiveによる調査） | 重なり：saa-0079（GuardDuty の検出の調査に Detective の行動グラフ） |
| S2-036 | セキュリティサービス（Firewall Managerの一元管理） | 重なり：saa-0048（Firewall Manager で組織全体に WAF のルールを自動適用） |
| S2-037 | IAM（Cognitoユーザープール） | 重なり：saa-0033（Cognito ユーザープールにソーシャル IdP を追加する同じ問い） |
| S2-038 | IAM（Cognitoアイデンティティプール） | 重なり：saa-0031（アイデンティティプールと cognito-identity の sub 変数でプレフィックスを制限） |
| S2-039 | IAM（Identity Centerと外部IdP） | 重なり：saa-0028（Identity Center の ID ソースを外部 IdP の SAML と SCIM に） |
| S2-040 | IAM（Identity Centerの許可セット） | 重なり：saa-0019（Identity Center の許可セットをグループとアカウントに割り当て） |
| S2-042 | IAM（Identity CenterとオンプレミスAD） | 重なり：saa-0030（AD Connector を Identity Center の ID ソースにする同じ問い） |
| S2-043 | KMS・暗号化（EBSのデフォルト暗号化） | 重なり：saa-0061（リージョンの EBS の既定の暗号化を有効にする） |
| S2-044 | KMS・暗号化（既存RDSの暗号化） | 重なり：saa-0063（スナップショットを暗号化コピーして復元し既存 RDS を暗号化） |
| S2-046 | KMS・暗号化（暗号化スナップショットの共有） | 重なり：saa-0062（AWS マネージドキーのスナップショットを CMK でコピーして共有。EBS か RDS かだけ違う） |
| S2-047 | モニタリング・監査（組織の証跡） | 重なり：saa-0022，saa-0083（組織の証跡をログ用アカウントへ集め整合性の検証を有効） |
| S2-049 | モニタリング・監査（Configルールと自動修復） | 重なり：saa-0081（Config のマネージドルールで検出し SSM Automation で自動修復） |
| S2-050 | モニタリング・監査（ConfigとCloudTrailの使い分け） | 重なり：saa-0077（設定の履歴と準拠は Config，誰がいつは CloudTrail） |
| S3-001 | RDS・Aurora（既存RDSの保存時暗号化） | 重なり：saa-0063（暗号化なしの RDS をスナップショットの暗号化コピーから復元する同じ問い） |
| S3-003 | Lambda・サーバーレス（API GatewayのCognito認可） | 重なり：saa-0032（API Gateway に Cognito ユーザープールオーソライザーを設定する同じ問い） |
| S3-005 | VPC接続（VPN・DX・TGW・PrivateLink）（PrivateLinkによるサービス公開） | 重なり：saa-0212（CIDR が重なる多数の顧客に NLB＋PrivateLink で API を公開する同じ問い） |
| S3-006 | EC2（IMDSv2の強制） | 重なり：saa-0093（SSRF 対策に IMDSv2 を必須にする。同じ知識で同じ正解） |
| S3-008 | Secrets Manager・ACM（DB認証情報の自動ローテーション） | 重なり：saa-0089（RDS のパスワードを Secrets Manager で自動ローテーションする同じ問い） |
| S3-009 | CloudFront・Global Accelerator（OACでS3を非公開化） | 重なり：saa-0052（OAC とバケットポリシーで S3 を CloudFront からだけ読ませる同じ問い） |
| S3-011 | RDS・Aurora（IAMデータベース認証） | 重なり：saa-0034（IAM データベース認証と rds-db:connect でパスワードなしに接続する同じ問い） |
| S3-014 | コンテナ（ECSへのシークレット注入） | 重なり：saa-0095（タスク定義の secrets とタスク実行ロールの GetSecretValue。同じ正解） |
| S3-015 | VPC接続（VPN・DX・TGW・PrivateLink）（Direct Connect上のVPN暗号化） | 重なり：saa-0091（Direct Connect の上に Site-to-Site VPN で IPsec 暗号化する同じ問い） |
| S3-016 | EC2（Session Managerで踏み台廃止） | 重なり：saa-0038（踏み台をやめ Session Manager で接続する同じ問い） |
| S3-018 | Secrets Manager・ACM（CloudFront用ACM証明書） | 重なり：saa-0055（CloudFront の証明書は us-east-1 の ACM で発行する。同じ知識） |
| S3-019 | CloudFront・Global Accelerator（署名付きCookie） | 重なり：saa-0053（HLS の多数のファイルに CloudFront の署名付き Cookie。同じ問い） |
| S3-020 | モニタリング・監査（Configルールと自動修復） | 重なり：saa-0081（Config のマネージドルールと SSM Automation の自動修復。同じ型の正解） |
| S3-025 | コンテナ（ECRイメージの継続的脆弱性スキャン） | 重なり：saa-0085（ECR の拡張スキャンと Inspector の継続スキャン。同じ正解） |
| S3-028 | EC2（インスタンスプロファイル） | 重なり：saa-0006（アクセスキーをやめインスタンスプロファイルのロールにする同じ問い） |
| S3-030 | CloudFront・Global Accelerator（ALBをCloudFront経由に限定） | 重なり：saa-0054（プレフィックスリストとカスタムヘッダーで ALB を CloudFront 経由に限る同じ問い） |
| S3-033 | Lambda・サーバーレス（S3からのLambda呼び出し権限） | 重なり：saa-0014（サービスからの呼び出しを Lambda のリソースベースのポリシーで許可する同じ知識） |
| S3-034 | Lambda・サーバーレス（Lambdaでのシークレット取得） | 重なり：saa-0094（Parameters and Secrets Lambda Extension のキャッシュ。同じ問い） |
| S3-037 | VPC接続（VPN・DX・TGW・PrivateLink）（Client VPNでリモートアクセス） | 重なり：saa-0092（在宅の社員に Client VPN と AD 認証。同じ問い） |
| S3-041 | RDS・Aurora（暗号化スナップショットの共有） | 重なり：saa-0062（aws/rds の暗号化スナップショットを CMK でコピーして共有。同じ問い） |
| S3-042 | RDS・Aurora（SG参照でDBアクセスを限定） | 重なり：saa-0040（DB の SG の送信元にアプリ層の SG ID を指定する同じ問い） |
| S3-045 | VPC接続（VPN・DX・TGW・PrivateLink）（インタフェースエンドポイントとプライベートDNS） | 重なり：saa-0045（インターフェイス型エンドポイントをプライベート DNS 付きで作りコードを変えない。同じ知識） |
| S3-046 | VPC接続（VPN・DX・TGW・PrivateLink）（GWLBでサードパーティFW） | 重なり：saa-0126（他社製アプライアンスを GWLB とエンドポイントで透過的に入れる同じ問い） |
| R1-001 | ELB（単一EC2からの高可用性化） | 重なり：saa-0003（単一AZのEC2を複数AZのASGと複数AZのALBで冗長化する同じ問い） |
| R1-002 | Auto Scaling（ELBヘルスチェックによる自動置換） | 重なり：saa-0128（ハングしたインスタンスをASGのELBヘルスチェックで置き換える同じ問い） |
| R1-005 | DynamoDB（グローバルテーブル） | 重なり：saa-0141（遠いリージョンの書き込み遅延とリージョン障害にDynamoDBグローバルテーブル） |
| R1-007 | ELB（NLBと固定IPアドレス） | 重なり：saa-0208（独自TCPと固定IPの許可リストに各AZにEIPを付けたNLB） |
| R1-008 | Auto Scaling（ライフサイクルフック） | 重なり：saa-0134（スケールイン前に終了時のライフサイクルフックでログをS3へ送る） |
| R1-009 | Route 53（加重ルーティングで段階移行） | 重なり：saa-0160（加重ルーティングで90対10にして段階的に移す同じ問い） |
| R1-010 | RDS・Aurora（マルチAZ DBクラスター） | 重なり：saa-0139（エンジンを変えずに読み取れるスタンバイ2台のマルチAZ DBクラスター） |
| R1-011 | ELB（登録解除の遅延（Connection Draining）） | 重なり：saa-0133（処理中のアップロードを守る登録解除の遅延の延長） |
| R1-012 | Auto Scaling（ウォームプール） | 重なり：saa-0131（初期化に約10分かかるアプリにウォームプールで停止状態のインスタンス） |
| R1-013 | Route 53（レイテンシーベース＋ヘルスチェック） | 重なり：saa-0165（レイテンシールーティングとターゲットの状態の評価） |
| R1-014 | RDS・Aurora（Aurora Global Database） | 重なり：saa-0150（RPO秒・RTO分で別リージョンからも読むAurora Global Database） |
| R1-015 | DynamoDB（ポイントインタイムリカバリ） | 重なり：saa-0138（誤った上書きから任意の秒に戻すDynamoDBのPITR） |
| R1-017 | ELB（セッションの外部化） | 重なり：saa-0132（カートのセッションを外部に置きスティッキーセッションを無効にする） |
| R1-020 | RDS・Aurora（クロスリージョンリードレプリカ） | 重なり：saa-0152（RPO数分のDRにRDSのクロスリージョンリードレプリカを昇格） |
| R1-021 | ELB（Gateway Load Balancer） | 重なり：saa-0126（他社製アプライアンスを透過的に入れるGWLBとGWLBエンドポイント） |
| R1-022 | Auto Scaling（AZ障害を考慮した台数設計） | 重なり：saa-0129（6台必要で1AZ停止に耐える最小構成は3AZに3台ずつ9台） |
| R1-024 | RDS・Aurora（Auroraのフェイルオーバー優先度） | 重なり：saa-0140（大きいレプリカをティア0，小さいレプリカをティア15にする） |
| R1-025 | DynamoDB（AWS Backupでの別リージョン・別アカウント保管） | 重なり：saa-0149（AWS Backupのコピーで別リージョンかつ別アカウントのボールトへ） |
| R1-026 | EC2（パーティションプレイスメントグループ） | 重なり：saa-0187（ラック認識の分散DBにパーティションプレイスメントグループ） |
| R1-027 | ELB（パスベースルーティングで障害分離） | 重なり：saa-0215（1つのALBのパスのルールでサービスごとのターゲットグループへ） |
| R1-028 | Auto Scaling（インスタンスの更新と自動ロールバック） | 重なり：saa-0135（新しいAMIを最小の正常な割合を決めたインスタンスの更新で適用） |
| R1-029 | Route 53（ゾーン頂点のエイリアスレコード） | 重なり：saa-0157（ゾーンの頂点にALBを指すエイリアスのAレコード） |
| R1-033 | Route 53（マルチバリュー回答ルーティング） | 重なり：saa-0156（LBなしの4台のEIPを複数値回答ルーティングとヘルスチェックで返す） |
| R1-034 | RDS・Aurora（RDS Proxyによる接続管理と高速フェイルオーバー） | 重なり：saa-0004（Lambdaからの接続の急増にRDS Proxy） |
| R1-035 | DynamoDB（オンデマンドキャパシティモード） | 重なり：saa-0198（予測できない急増でキャパシティ計画をしないオンデマンドモード） |
| R1-036 | EC2（オンデマンドキャパシティ予約） | 重なり：saa-0258（長期契約なしで特定AZの容量を確保するオンデマンドキャパシティ予約） |
| R1-039 | Route 53（位置情報ルーティングのデフォルト） | 重なり：saa-0161（位置情報ルーティングでデフォルトのレコードを作る） |
| R1-040 | RDS・Aurora（RDSのポイントインタイムリカバリ） | 重なり：saa-0144（RDSの特定の時点への復元で新しいインスタンスを作る） |
| R1-041 | Route 53（リージョン間アクティブ／パッシブ） | 重なり：saa-0159（東京をプライマリ，大阪をセカンダリのフェイルオーバーとターゲットの評価） |
| R2-001 | SQS・SNS・EventBridge（SQSによる疎結合化） | 重なり：saa-0002（注文をSQSに入れ処理層のASGで取り出して注文を失わない） |
| R2-002 | SQS・SNS・EventBridge（DLQで毒メッセージ隔離） | 重なり：saa-0099（失敗し続けるメッセージをDLQとリドライブポリシーで隔離） |
| R2-003 | SQS・SNS・EventBridge（FIFOキューとメッセージグループ） | 重なり：saa-0103（FIFOキューで口座IDをメッセージグループID，取引IDを重複排除ID） |
| R2-004 | SQS・SNS・EventBridge（可視性タイムアウトの調整） | 重なり：saa-0100（二重処理を可視性タイムアウトを最大処理時間より長くして防ぐ） |
| R2-005 | SQS・SNS・EventBridge（SNS+SQSファンアウト） | 重なり：saa-0101（SNSトピックからシステムごとのSQSキューへのファンアウト） |
| R2-006 | SQS・SNS・EventBridge（SNSサブスクリプションフィルター） | 重なり：saa-0102（SNS のサブスクリプションのフィルターポリシーで必要なメッセージだけ届ける同じ問い） |
| R2-009 | SQS・SNS・EventBridge（大きなペイロードの受け渡し） | 重なり：saa-0105（大きなデータは S3 に置き，SQS には置き場所だけを送る同じ問い） |
| R2-016 | Lambda・サーバーレス（人の承認を待つワークフロー） | 重なり：saa-0110（Standard の .waitForTaskToken と SendTaskSuccess で承認を待つ同じ問い） |
| R2-017 | Lambda・サーバーレス（非同期呼び出しの失敗先） | 重なり：saa-0113（Lambda の非同期呼び出しの失敗時の送信先に SQS を指定する同じ正解） |
| R2-019 | Lambda・サーバーレス（Lambda＋RDS Proxy） | 重なり：saa-0004（Lambda から RDS への大量の接続を RDS Proxy で解決する同じ問い） |
| R2-023 | Lambda・サーバーレス（エイリアスとカナリアデプロイ） | 範囲外：正解が CodeDeploy のカナリアデプロイ（SAA の範囲外のサービス） |
| R2-027 | コンテナ（EKSでのマルチAZ共有ストレージ） | 重なり：saa-0122（複数 AZ のコンテナから同じファイルを読み書きするなら EFS，という同じ問い） |
| R2-034 | S3（Replication Time Control） | 重なり：saa-0154（S3 Replication Time Control で15分以内の複製と通知の同じ問い） |
| R2-038 | EBS・EFS・FSx（EFSによる共有ファイル） | 重なり：saa-0181（複数 AZ の Linux から共有するストレージは EFS のリージョンの FS，と同じ） |
| R2-042 | EBS・EFS・FSx（FSx for NetApp ONTAP） | 重なり：saa-0185（NFS と SMB の両方から同じデータを使う FSx for NetApp ONTAP の同じ問い） |
| R3-001 | DR・バックアップ（DR戦略（バックアップと復元）） | 重なり：saa-0151（RPO・RTO が長く費用最小の DR はバックアップと復元，と同じ問い） |
| R3-002 | DR・バックアップ（DR戦略（パイロットライト）） | 重なり：saa-0152（DB だけ別リージョンに複製し，アプリは障害時に起動するパイロットライト） |
| R3-003 | DR・バックアップ（DR戦略（ウォームスタンバイ）） | 重なり：saa-0155（縮小版を常時動かし切り替え時に拡張するウォームスタンバイの同じ問い） |
| R3-007 | データ移行・ハイブリッド（DataSyncでNFSからEFSへ移行） | 重なり：saa-0237（DataSync のエージェントで NFS から毎晩差分を転送し整合性を確かめる） |
| R3-008 | CloudFront・Global Accelerator（オリジンフェイルオーバー） | 重なり：saa-0162（CloudFront のオリジングループで別リージョンの S3 へフェイルオーバー） |
| R3-009 | RDS・Aurora（マルチAZ DBクラスター） | 重なり：saa-0139（RDS for PostgreSQL のままスタンバイで読むならマルチ AZ DB クラスター） |
| R3-011 | DR・バックアップ（ランサムウェア対策のバックアップ保護） | 重なり：saa-0074・saa-0149（Vault Lock のコンプライアンスモードと別アカウントへのコピーが，それぞれ同じ正解） |
| R3-012 | DR・バックアップ（Elastic Disaster Recovery） | 範囲外：正解が Elastic Disaster Recovery（SAA の一覧にない。2-7） |
| R3-013 | VPC接続（VPN・DX・TGW・PrivateLink）（DXのバックアップにVPN） | 重なり：saa-0214（Direct Connect の予備に Site-to-Site VPN を BGP で使う同じ正解） |
| R3-016 | データ移行・ハイブリッド（テープゲートウェイ） | 重なり：saa-0241（既存のバックアップソフトのまま Tape Gateway と Glacier に置く同じ問い） |
| R3-017 | CloudFront・Global Accelerator（Global Acceleratorでマルチリージョン） | 重なり：saa-0163（UDP の NLB を Global Accelerator のエンドポイントグループで切り替える同じ問い） |
| R3-020 | DR・バックアップ（DR戦略（マルチサイト）） | 重なり：saa-0147（RTO をほぼゼロにする戦略はマルチサイトのアクティブ/アクティブ，同じ知識） |
| R3-021 | DR・バックアップ（マルチリージョンのデータ複製） | 重なり：saa-0150・saa-0141（Aurora Global Database と DynamoDB グローバルテーブルが，それぞれ同じ正解） |
| R3-022 | DR・バックアップ（IaCで復旧時間を短縮） | 重なり：saa-0151（バックアップと復元の DR で CloudFormation で環境を作り直す同じ正解） |
| R3-023 | DR・バックアップ（Data Lifecycle ManagerでEBS保護） | 重なり：saa-0276（Data Lifecycle Manager のポリシーでスナップショットの作成と世代管理，同じ正解） |
| R3-026 | Route 53（レイテンシールーティングとヘルス評価） | 重なり：saa-0165（レイテンシールーティングのエイリアスでターゲットの状態を評価，同じ問いと正解） |
| R3-028 | データ移行・ハイブリッド（Application Migration Service） | 重なり：saa-0243（Application Migration Service の継続的な複製とテストの起動，同じ問い） |
| R3-035 | Route 53（Resolverインバウンドエンドポイント） | 重なり：saa-0164（オンプレミスから引くのは Resolver のインバウンドエンドポイント，同じ知識） |
| R3-036 | データ移行・ハイブリッド（Transfer FamilyでSFTP移行） | 重なり：saa-0109（取引先の SFTP を Transfer Family と S3 で受ける同じ問いと正解） |
| R3-039 | RDS・Aurora（Auroraフェイルオーバー優先度） | 重なり：saa-0140（大きいレプリカをティア0にするフェイルオーバーの優先順位，同じ問い） |
| P1-001 | EC2（パーティションプレイスメントグループ） | 重なり：saa-0187（ラックを意識した分散 DB にパーティションプレイスメントグループ，同じ問い） |
| P1-002 | EC2（HPCのクラスターPGとEFA） | 重なり：saa-0190（MPI の HPC にクラスタープレイスメントグループと EFA，同じ正解） |
| P1-003 | EC2（メモリ最適化インスタンス） | 重なり：saa-0186（メモリを多く使い CPU が低い処理にメモリ最適化の R 系，同じ問い） |
| P1-006 | EC2（Gravitonによる価格性能比改善） | 重なり：saa-0297（Arm で動くアプリを Graviton に移し価格性能比を上げる，同じ知識） |
| P1-007 | EC2（機械学習推論向けインスタンス） | 範囲外：正解が Inferentia（SAA の範囲外の一覧にある。2-6） |
| P1-009 | ELB（NLBの高性能・固定IP） | 重なり：saa-0208（独自 TCP・低遅延・固定 IP に NLB と Elastic IP，同じ問いと正解） |
| P1-010 | ELB（ALBのパスベースルーティング） | 重なり：saa-0215（1つの ALB のパスのリスナールールでサービスごとに振り分ける同じ正解） |
| P1-013 | EBS・EFS・FSx（gp2からgp3への移行） | 重なり：saa-0180（容量を増やさず gp3 で IOPS を上げる，Elastic Volumes の同じ知識） |
| P1-015 | EBS・EFS・FSx（st1によるシーケンシャル処理） | 重なり：saa-0177（大きな順次読み取りのデータ用ボリュームに st1，同じ問いと正解） |
| P1-018 | EBS・EFS・FSx（複数AZでの共有ファイルストレージ） | 重なり：saa-0181（複数 AZ の Linux の ASG から共有するファイルに EFS，同じ問い） |
| P1-019 | EBS・EFS・FSx（FSx for LustreとS3連携） | 重なり：saa-0182（S3 のゲノムデータを FSx for Lustre と関連付けて並列計算，同じ問い） |
| P1-020 | EBS・EFS・FSx（FSx for Windows File Server） | 重なり：saa-0183（SMB と AD の Windows ファイルサーバーを FSx for Windows へ，同じ問い） |
| P1-021 | EBS・EFS・FSx（FSx for NetApp ONTAPのマルチプロトコル） | 重なり：saa-0185（NFS と SMB の両方から同じデータ，正解は FSx for NetApp ONTAP） |
| P1-023 | Auto Scaling（ターゲット追跡スケーリング） | 重なり：saa-0127（予測できない増減で平均 CPU 50%，正解はターゲット追跡） |
| P1-025 | Auto Scaling（ウォームプール） | 重なり：saa-0131（起動に時間がかかる，正解は停止状態のウォームプール） |
| P1-027 | Auto Scaling（スケジュールに基づくスケーリング） | 重なり：saa-0130（事前に分かる急増に備える，正解はスケジュールされたアクション） |
| P1-029 | S3（マルチパートアップロード） | 重なり：saa-0184（1回のリクエストで遅く再送が最初から，正解はマルチパートアップロード） |
| P1-030 | S3（S3 Transfer Acceleration） | 重なり：saa-0184（海外から東京のバケットへのアップロード，正解は Transfer Acceleration） |
| P1-033 | S3（大容量ファイルの遠隔アップロード） | 重なり：saa-0184（マルチパートアップロードと Transfer Acceleration の同じ組み合わせ） |
| P1-035 | データ移行・ハイブリッド（DataSyncによるオンライン転送） | 重なり：saa-0237（NAS の NFS から毎晩差分と整合性の検証，正解は DataSync のタスク） |
| P1-036 | データ移行・ハイブリッド（S3 File Gatewayのローカルキャッシュ） | 重なり：saa-0242（NFS のまま S3 に置き手元でキャッシュ，正解は S3 File Gateway） |
| P1-037 | データ移行・ハイブリッド（Volume Gatewayキャッシュ型） | 重なり：saa-0236（iSCSI で本体を AWS に置きよく読む分を手元に，正解はキャッシュ型 Volume Gateway） |
| P1-039 | データ移行・ハイブリッド（Transfer FamilyによるSFTP受け入れ） | 重なり：saa-0109（取引先の SFTP を変えずに S3 へ，正解は Transfer Family） |
| P1-040 | データ移行・ハイブリッド（DMSの継続的レプリケーション） | 重なり：saa-0238（停止を最小に MySQL を RDS へ，正解は DMS のフルロードと CDC） |
| P2-001 | RDS・Aurora（リードレプリカで読み取り分散） | 重なり：saa-0136（読み取りの負荷を分ける，正解はリードレプリカ） |
| P2-002 | RDS・Aurora（RDS Proxyで接続管理） | 重なり：saa-0004（Lambda からの大量の接続，正解は RDS Proxy） |
| P2-003 | RDS・Aurora（Aurora Serverless v2の自動スケール） | 重なり：saa-0204（予測できない負荷に容量を合わせる，正解は Aurora Serverless と ACU） |
| P2-004 | RDS・Aurora（リーダーエンドポイントとレプリカAS） | 重なり：saa-0143（リーダーエンドポイントと Aurora Auto Scaling の同じ組み合わせ） |
| P2-007 | RDS・Aurora（Auroraカスタムエンドポイント） | 重なり：saa-0202（重い集計を大きいレプリカだけに，正解はカスタムエンドポイント） |
| P2-008 | RDS・Aurora（マルチAZ DBクラスター） | 重なり：saa-0139（エンジンを変えず読み取りできるスタンバイ，正解はマルチ AZ DB クラスター） |
| P2-009 | DynamoDB（DAXでマイクロ秒の読み取り） | 重なり：saa-0196（マイクロ秒の読み取りとコードの変更最小，正解は DAX） |
| P2-010 | DynamoDB（ホットパーティションとキー設計） | 重なり：saa-0201（日付のパーティションキーで書き込みが集中，正解はキーを機器 ID に） |
| P2-011 | DynamoDB（オンデマンドキャパシティモード） | 重なり：saa-0198（予測できない量で見積もりをしない，正解はオンデマンド） |
| P2-012 | DynamoDB（GSIで別属性を検索） | 重なり：saa-0203（Scan をやめ別の属性で Query，正解は GSI） |
| P2-017 | ElastiCache（セッションストアの外部化） | 重なり：saa-0132（セッションを ElastiCache に置きスティッキーセッションを無効に） |
| P2-021 | ElastiCache（キャッシュアサイドでDB負荷軽減） | 重なり：saa-0200（同じ読み取りの集中，正解は ElastiCache の遅延読み込みと TTL） |
| P2-026 | CloudFront・Global Accelerator（UDPゲームにGlobal Accelerator） | 重なり：saa-0163（UDP の NLB を固定 IP で，正解は Global Accelerator） |
| P2-027 | CloudFront・Global Accelerator（キャッシュキーの最適化） | 重なり：saa-0209（キャッシュヒット率，正解はキャッシュキーから不要な値を外す） |
| P2-029 | CloudFront・Global Accelerator（CloudFront Functionsの活用） | 重なり：saa-0305（ビューワー側の軽い書き換えとヘッダー追加，正解は CloudFront Functions） |
| P2-033 | Route 53（レイテンシーベースルーティング） | 重なり：saa-0165（複数リージョンの ALB をレイテンシールーティングのエイリアスで振り分ける同じ問い） |
| P2-034 | Route 53（位置情報ルーティング） | 重なり：saa-0161（国ごとに位置情報ルーティングとデフォルトのレコードで振り分ける同じ問い） |
| P2-036 | Route 53（レイテンシー＋ヘルスチェック） | 重なり：saa-0165（レイテンシールーティングとターゲットの状態の評価で異常なリージョンを避ける同じ問い） |
| P2-037 | Lambda・サーバーレス（プロビジョニングされた同時実行） | 重なり：saa-0193（朝のピークのコールドスタートを予定に沿ったプロビジョニングされた同時実行で抑える） |
| P2-038 | Lambda・サーバーレス（メモリ設定とCPU性能） | 重なり：saa-0189（CPU が重い Lambda のメモリを増やして CPU を増やす同じ問い） |
| P2-039 | Lambda・サーバーレス（API Gatewayのキャッシュ） | 重なり：saa-0112（更新の少ない API に API Gateway のステージのキャッシュと TTL） |
| P3-001 | 分析（Kinesis Data Streamsの複数コンシューマー） | 重なり：saa-0216（複数のアプリが独立して読み，読み直せる Kinesis Data Streams） |
| P3-002 | 分析（Firehoseのレコード形式変換） | 重なり：saa-0220（Firehose の形式の変換で Parquet にして S3 に配信） |
| P3-004 | 分析（Kinesis拡張ファンアウト） | 重なり：saa-0223（複数のコンシューマーの読み取りの遅れに拡張ファンアウト） |
| P3-005 | 分析（Athenaのクエリ高速化） | 重なり：saa-0229・saa-0230（Athena の高速化に Parquet への変換と日付のパーティション） |
| P3-006 | 分析（Managed Service for Apache Flink） | 重なり：saa-0221（Kinesis のデータを Managed Service for Apache Flink のウィンドウで集計） |
| P3-007 | 分析（Glueジョブブックマーク） | 重なり：saa-0233（Glue のジョブのブックマークで新しいファイルだけを処理） |
| P3-009 | 分析（Redshift Spectrum） | 重なり：saa-0232（S3 の古いデータと Redshift の表を Redshift Spectrum で結合） |
| P3-015 | 分析（Firehose＋OpenSearchのログ分析） | 重なり：saa-0224（Firehose から OpenSearch Service に送り，Dashboards で検索と可視化） |
| P3-019 | SQS・SNS・EventBridge（SNSファンアウトとフィルタリング） | 重なり：saa-0101・saa-0102（SNS から SQS へのファンアウトとフィルターポリシー） |
| P3-023 | コンテナ（ECSサービスのAuto Scaling） | 重なり：saa-0121・saa-0130（ALB のターゲットあたりのリクエスト数の追跡とスケジュール） |
| P3-027 | コンテナ（長時間バッチのFargate実行） | 重なり：saa-0194・saa-0123（Lambda の上限を超える処理を Scheduler で Fargate のタスクに） |
| P3-029 | VPC・ネットワーク（S3ゲートウェイエンドポイント） | 重なり：saa-0005（NAT 経由の S3 の通信を S3 のゲートウェイ型エンドポイントに変える） |
| P3-030 | VPC・ネットワーク（AZごとのNATゲートウェイ配置） | 重なり：saa-0287（AZ ごとに NAT ゲートウェイを置き，同じ AZ の経路を向ける） |
| P3-034 | AI・MLサービス（音声の文字起こしと感情分析） | 重なり：saa-0172（通話の音声を Transcribe で文字にし Comprehend で感情分析） |
| P3-035 | AI・MLサービス（Textractによる帳票読み取り） | 重なり：saa-0168（紙の書類から Textract で記入欄の値と表を取り出す） |
| P3-037 | Lambda・サーバーレス（プロビジョニングされた同時実行） | 重なり：saa-0193（朝9時のコールドスタートを予定に沿ったプロビジョニングされた同時実行で抑える） |
| P3-038 | Lambda・サーバーレス（API Gatewayのキャッシュ） | 重なり：saa-0112（同じ要求の多い API に API Gateway のステージのキャッシュと TTL） |
| C1-001 | EC2（Compute Savings Plans） | 重なり：saa-0262（EC2・Fargate・Lambda とファミリーやリージョンの変更に Compute Savings Plans） |
| C1-002 | S3（S3 Intelligent-Tiering） | 重なり：saa-0247（アクセスが予測できずミリ秒が要る，S3 Intelligent-Tiering） |
| C1-003 | コスト管理（コスト配分タグ） | 重なり：saa-0267（タグをユーザー定義のコスト配分タグとして有効にする） |
| C1-004 | EC2（スポットインスタンス活用） | 重なり：saa-0260（中断してよい夜間の画像解析のバッチにスポットインスタンス） |
| C1-007 | Auto Scaling（ターゲット追跡スケーリング） | 重なり：saa-0127（平均 CPU 使用率50%のターゲット追跡スケーリング） |
| C1-008 | EC2（スポットの中断対策） | 重なり：saa-0264（スポットの中断に，複数タイプと price-capacity-optimized，途中結果の保存） |
| C1-009 | DynamoDB（オンデマンドキャパシティ） | 重なり：saa-0198（予測できないアクセスに DynamoDB のオンデマンドキャパシティ） |
| C1-010 | コスト管理（AWS Budgets予測アラート） | 重なり：saa-0266（予算を超えそうなときに Budgets の予測でメール通知） |
| C1-011 | EC2（Dedicated HostsとBYOL） | 重なり：saa-0259（ソケット・コア単位の BYOL に Dedicated Hosts） |
| C1-012 | S3（長期アーカイブ） | 重なり：saa-0251（規制で長期保管，まれな監査に S3 Glacier Deep Archive） |
| C1-013 | EBS・EFS・FSx（HDDボリュームの選択） | 重なり：saa-0177（大きな順次の読み取りにスループット最適化 HDD（st1）） |
| C1-014 | コスト管理（AWS Budgetsアクション） | 重なり：saa-0270（予算に達したら起動を拒否するポリシーを適用する予算アクション） |
| C1-016 | S3（S3 One Zone-IA） | 重なり：saa-0252（作り直せる低頻度のサムネイルに S3 One Zone-IA） |
| C1-017 | Auto Scaling（スケジュールされたスケーリング） | 重なり：saa-0130（朝の集中の前にスケジュールされたアクションで台数を増やす） |
| C1-018 | DynamoDB（プロビジョンドとリザーブド） | 重なり：saa-0281（予測できる DynamoDB をプロビジョンドと Auto Scaling，リザーブドに） |
| C1-019 | コスト管理（Compute Optimizerで適正化） | 重なり：saa-0269（使用状況から EC2 のタイプを勧める Compute Optimizer） |
| C1-020 | EC2（オンデマンドキャパシティ予約） | 重なり：saa-0258（短期間だけ特定の AZ で容量を確保するオンデマンドキャパシティ予約） |
| C1-021 | S3（未完了マルチパートの削除） | 重なり：saa-0253（ライフサイクルで未完了のマルチパートアップロードを7日後に中止） |
| C1-025 | S3（非現行バージョンの失効） | 重なり：saa-0253（ライフサイクルで古いバージョンを30日後に失効させる） |
| C1-026 | Auto Scaling（混合インスタンスポリシー） | 重なり：saa-0261（オンデマンドのベースの台数を決め，超える分をスポットにする） |
| C1-028 | DynamoDB（Standard-IAテーブルクラス） | 重なり：saa-0280（ストレージが大半の DynamoDB を Standard-IA テーブルクラスに） |
| C1-029 | S3（リクエスタ支払い） | 重なり：saa-0248（ダウンロードする側に料金を払わせるリクエスタ支払い） |
| C1-030 | コスト管理（CUR 2.0とAthenaで分析） | 重なり：saa-0271（Data Exports で CUR 2.0 を S3 に出し Athena で SQL 集計） |
| C1-034 | コスト管理（一括請求と割引の共有） | 重なり：saa-0016（Organizations の一括請求で合算の割引。RI の共有は saa-0273） |
| C1-035 | EC2（Gravitonへの移行） | 重なり：saa-0297（Arm で動く Java のアプリを Graviton の M7g などに移す） |
| C1-037 | Auto Scaling（ウォームプール） | 重なり：saa-0131（起動に約10分かかるアプリにウォームプールで停止状態の予備） |
| C1-038 | コスト管理（未使用・過剰リソースの検出） | 重なり：saa-0268・saa-0269（未使用の資源は Trusted Advisor，過剰なサイズは Compute Optimizer） |
| C1-040 | DynamoDB（TTLによる自動削除） | 重なり：saa-0283（24時間で不要のセッションを DynamoDB の TTL で消す） |
| C1-041 | S3（四半期アクセスとGlacier IR） | 重なり：saa-0255（四半期ごとにミリ秒で読む画像に S3 Glacier Instant Retrieval） |
| C1-042 | EBS・EFS・FSx（スナップショットの管理） | 重なり：saa-0276・saa-0282（DLM で日次の作成と削除，月次をスナップショットのアーカイブへ） |
| C1-044 | コスト管理（タグ付けの強制と集計） | 重なり：saa-0025・saa-0267（aws:RequestTag の SCP とコスト配分タグの有効化） |
| C1-048 | EC2（EC2 Instance Savings Plans） | 重なり：saa-0257（同じリージョン・ファミリーを3年使うなら EC2 Instance Savings Plans） |
| C2-001 | コスト管理（コスト配分タグと部署別集計） | 重なり：saa-0267（タグをコスト配分タグとして有効にして集計する，同じ問い） |
| C2-002 | コスト管理（Budgetsアクションによる自動制御） | 重なり：saa-0270（Budgets の予算アクションでしきい値超過時に自動で制限する，同じ考え方） |
| C2-005 | コスト管理（一括請求と割引の共有） | 重なり：saa-0016・saa-0273（Organizations の一括請求で割引を合算・共有する） |
| C2-006 | コスト管理（CUR 2.0とAthenaで詳細分析） | 重なり：saa-0271（Data Exports の CUR 2.0 を S3 に出し Athena で SQL 集計） |
| C2-007 | VPC・ネットワーク（S3ゲートウェイエンドポイント） | 重なり：saa-0005（NAT の料金を S3 のゲートウェイ型エンドポイントで減らす） |
| C2-008 | VPC・ネットワーク（AZごとのNATゲートウェイ配置） | 重なり：saa-0287・saa-0289（AZ ごとに NAT ゲートウェイを置き同じ AZ に向ける） |
| C2-010 | VPC・ネットワーク（VPCピアリングとTGWの料金比較） | 重なり：saa-0291（2つの VPC の Transit Gateway を VPC ピアリングに替える） |
| C2-011 | VPC・ネットワーク（インターフェイスEPの集約） | 重なり：saa-0290（インターフェイス型エンドポイントを共有 VPC に集約し TGW 経由） |
| C2-013 | VPC・ネットワーク（Egress-Only IGWでIPv6送信） | 重なり：saa-0043（IPv6 の外向きだけを Egress-Only IGW で通す，同じ正解） |
| C2-017 | RDS・Aurora（開発用RDSのスケジュール停止） | 重なり：saa-0279（開発用 RDS を EventBridge Scheduler で停止・開始） |
| C2-019 | RDS・Aurora（Aurora I/O-Optimized） | 重なり：saa-0285（I/O の料金が大きい Aurora を I/O-Optimized にする） |
| C2-029 | コンテナ（Fargate Spotでバッチ処理） | 重なり：saa-0298（中断してよいバッチを FARGATE_SPOT で動かす） |
| C2-032 | コンテナ（Compute Savings Plans） | 重なり：saa-0262（EC2・Fargate・Lambda をまとめる Compute Savings Plans） |
| C2-033 | コンテナ（ECRライフサイクルポリシー） | 重なり：saa-0118（ECR のライフサイクルポリシーで古いイメージを期限切れにする） |
| C2-035 | 分析（Athenaのスキャン量削減） | 重なり：saa-0229・saa-0230（Parquet への変換とパーティションでスキャン量を減らす） |
| C2-037 | 分析（EMRのスポット活用） | 重なり：saa-0191（EMR はタスクノードだけスポットにして HDFS を守る） |
| C2-040 | 分析（Redshift Spectrumで過去データ） | 重なり：saa-0232（古いデータを S3 に置き Redshift Spectrum で結合） |
| C2-041 | データ移行・ハイブリッド（Tape Gatewayで物理テープ廃止） | 重なり：saa-0241（Tape Gateway で物理テープを置き換え Deep Archive に保管） |
| C2-042 | データ移行・ハイブリッド（既存DX上のDataSync移行） | 重なり：saa-0240（DataSync で帯域を制限して Direct Connect 経由で移す） |
| C2-043 | データ移行・ハイブリッド（S3ファイルゲートウェイで容量拡張） | 重なり：saa-0242（S3 File Gateway で手元にキャッシュし本体を S3 に置く） |
| C2-044 | データ移行・ハイブリッド（商用DBライセンス削減の移行） | 重なり：saa-0205（DMS Schema Conversion と DMS の全件ロード＋CDC で移行） |
| C2-045 | CloudFront・Global Accelerator（CloudFrontの価格クラス） | 重なり：saa-0293（CloudFront の価格クラスを Price Class 100 にする） |
| C2-046 | CloudFront・Global Accelerator（キャッシュヒット率の改善） | 重なり：saa-0209（キャッシュキーから不要な値を外し TTL を長くする） |
| C2-047 | CloudFront・Global Accelerator（S3＋CloudFrontで静的配信） | 重なり：saa-0302・saa-0293（EC2 の配信を S3＋CloudFront（OAC）に替える） |
| C2-049 | DR・バックアップ（Elastic Disaster Recovery） | 範囲外：正解の Elastic Disaster Recovery は SAA の範囲外（2-6・2-7） |
| C2-050 | DR・バックアップ（Backupのコールドストレージ） | 重なり：saa-0284（AWS Backup のライフサイクルでコールドへ移し期限で削除） |
| S3-007 | Organizations・SCP（リージョン制限のSCP） | 重なり（元のデータの中）：S1-019 と同じ（aws:RequestedRegion でリージョンを制限する SCP）。 |
| S2-045 | KMS・暗号化（マルチリージョンキー） | 重なり（元のデータの中）：S1-035 と同じ（KMS マルチリージョンキーで別リージョンでも復号）。 |
| S3-048 | Secrets Manager・ACM（シークレットのクロスアカウント共有） | 重なり（元のデータの中）：S1-043 と同じ（別アカウントのシークレットを顧客管理キーとリソースポリシーで共有）。 |
| S3-002 | DynamoDB（VPCエンドポイント経由のアクセス） | 重なり（元のデータの中）：S2-004 と同じ（DynamoDB へのプライベート接続にゲートウェイ VPC エンドポイント）。 |
| S3-040 | モニタリング・監査（CloudTrailのデータイベント） | 重なり（元のデータの中）：S2-048 と同じ（GetObject の記録に CloudTrail の S3 データイベント）。 |
| P2-013 | DynamoDB（グローバルテーブルで多リージョン） | 重なり（元のデータの中）：R1-005 と同じ（書き込みの遅さと複数リージョンに DynamoDB グローバルテーブル）。 |
| R3-019 | RDS・Aurora（Aurora バックトラック） | 重なり（元のデータの中）：R1-030 と同じ（誤った DELETE を Aurora バックトラックで戻す）。 |
| P1-011 | ELB（NLBのクロスゾーン負荷分散） | 重なり（元のデータの中）：R1-031 と同じ（NLB の偏りをクロスゾーン負荷分散で）。 |
| R3-018 | RDS・Aurora（RDS Proxyでフェイルオーバー影響軽減） | 重なり（元のデータの中）：R1-034 と同じ（Lambda の接続数とフェイルオーバーに RDS Proxy）。 |
| P1-026 | Auto Scaling（SQSのバックログによるスケーリング） | 重なり（元のデータの中）：R2-014 と同じ（インスタンスあたりのバックログとスケールイン保護）。 |
| P3-017 | SQS・SNS・EventBridge（SQSバックログによるスケーリング） | 重なり（元のデータの中）：R2-014 と同じ（SQS のインスタンスあたりのバックログでターゲット追跡）。 |
| C2-030 | コンテナ（FargateとFargate Spotの併用） | 重なり（元のデータの中）：R2-028 と同じ（キャパシティプロバイダー戦略の FARGATE の base と Spot の weight）。 |

理由の内訳：重なり 284 問・範囲外・提供状況 4 問

## バッチの一覧

| バッチ | 分野 | 問題 | 数 |
| --- | --- | --- | --- |
| saa-b31 | 1 セキュアなアーキテクチャの設計 | saa-0306〜saa-0332 | 27 |
| saa-b32 | 1 セキュアなアーキテクチャの設計 | saa-0333〜saa-0358 | 26 |
| saa-b33 | 2 レジリエントなアーキテクチャの設計 | saa-0359〜saa-0390 | 32 |
| saa-b34 | 2 レジリエントなアーキテクチャの設計 | saa-0391〜saa-0422 | 32 |
| saa-b35 | 3 高パフォーマンスなアーキテクチャの設計 | saa-0423〜saa-0449 | 27 |
| saa-b36 | 3 高パフォーマンスなアーキテクチャの設計 | saa-0450〜saa-0476 | 27 |
| saa-b37 | 4 コストを最適化したアーキテクチャの設計 | saa-0477〜saa-0517 | 41 |

## 変換のしかた

- 分野：元の domain（secure・resilient・performance・cost）を、試験ガイドの分野1〜4 に当てはめた。判定で分野を変えたものは下の「分野を変えた問題」。
- 難易度：元にないので、複数選択か問題文が 200 字以上（状況と制約を書いた構成選択）なら advanced、ほかは basic。
- 解説：summary → 段落、terms → 前提知識の箱、visual の表 → 表、ノードと矢印が1本の図 → 流れの図（flow）、枠（アカウント・リージョン・AZ）や枝分かれのある図 → 描き直した SVG、元の SVG → 安全にした SVG、options → choiceNotes と「選択肢・判定・理由」の表、point → ポイント。
- 句読点：「、」→「，」、文末の「？」→「。」、複数選択の問題文の終わりは「（2つ選択）」。
- factCheck：元の解説に出典の URL がない。形式チェックが公式の URL を求めるため、**内容がいちばん似ている今の問題の factCheck の公式の URL** を「調べる入口」として入れた（checkedOn は変換した日）。**数値・提供状況の確認はまだしていない**ので、DI-2 の検証の担当が公式で確かめる。
- 元のデータの中でとても似ている組 36 組には、両方に overlapWith（同じ回に入れない印）を付けた。
- 今ある問題と似ているが、問い方・正解が違うので入れたもの 158 問には、overlapWith に今の問題の ID を書いた。

## 気になった点

- P1-005（saa-0424）：t3 は既定で Unlimited モードなので，クレジットが0で遅くなるのは Standard モードのとき。問題文に Standard モードと書くとよい。
- P3-013（saa-0460）：Amazon QuickSight の名前を今の AWS Quick Sight に直す（13-aws-clf-saa.md 2-3 の決まり）。
- C2-018（saa-0502）：今の問題（saa-0204）は「Aurora Serverless（以前の名前は v2）」と書いている。名前の書き方をそろえる。
- 重なりの判定は厳しめ：今ある2問の知識を合わせただけの2つ選択の問題，ポリシーを読む形と設定を選ぶ形の違いだけの問題も「重なり」として外した。戻すときは decisions.json の exclude から消して write をやり直す。
- 形式チェックの警告（エラーではない）：正解だけが目立って長い 88問，選択肢が 90字を超える 53問，問題文に「最優先の制約」の言葉がない 51問。元のデータの癖なので，検証（DI-2）の前後に選択肢の長さをそろえる直しが要る。
- 問題文に範囲外のサービスの名前（IoT・AWS Tools and SDKs）が場面の説明として出る問題が6問ある（正解には使っていない。判定の担当が範囲内の知識で解けると判断）。
- 元の文は日本語と英語の間の空白（「IAMユーザー」「IAM ユーザー」）がそろっていない。直していない。
- factCheck の URL は「調べる入口」。数値・提供状況はまだ公式で確かめていない。

## 検証の前の直し（2026-12-21）

検証（DI-2）の前に，形式チェックの警告を減らした。正解の記号・status（draft）は変えていない。

- 警告：変換のとき 192件 → 6件。エラーは0。
- 直した問題：saa-0306〜0350 は前の担当，saa-0351〜0516 の97問はこの作業で直した。
  - 正解だけが長い・90字を超える選択肢：正解を短くした。短くしきれないものは，誤りの選択肢を誤りのまま同じくらいの長さにした（saa-0356・0363・0425・0433・0439・0451・0453・0466・0484・0494・0507 など）。choiceNotes・解説の表も合わせた。
  - 「最優先の制約」がない問題：正解が変わらない条件を問題文に足した（運用の手間を最小に・既存の構成を変えずに・ダウンタイム・コストなど）。
  - 名前：QuickSight → AWS Quick Sight（saa-0456・0460・0487。saa-0460 の解説に「試験ガイドでは Amazon Quick Sight」と書いた），Aurora Serverless v2 → Aurora Serverless（saa-0502・0503。図 public/figures/saa/saa-0502.svg の文字も直した）。公式の文書（AWS Quick の「What is AWS Quick?」・Aurora ユーザーガイドの「Using Aurora serverless」）で今の名前を確かめた。
- 残った警告6件：問題文に範囲外のサービス（AWS Tools and SDKs・IoT）が場面の説明として出る saa-0325・0384・0387・0433・0486・0508。正解には使っていない（変換のときの判断のまま）。
