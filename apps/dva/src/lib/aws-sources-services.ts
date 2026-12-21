/*
  ================================================================
  テーマ別の解説記事（Lambda・DynamoDB・デプロイの方式）の出典 ── AWS 認定 デベロッパー アソシエイト（2026-12-21 の DVA-5）
  ================================================================
  試験の出典（認定のページ・試験ガイド）は src/lib/aws-sources.ts にあります。ここには、AWS のサービスの公式ドキュメントを置きます。
  記事に書いたサービスのこと（数字・決まり）は、ここに並べたページを開いて確かめたものだけです。
  読んだのは英語版なので、出典の名前に「・英語」を付けています（SAA の apps/saa/src/lib/aws-sources.ts と同じ）。

  ■ 確かめた中身
    ◆ Lambda の記事（dva-lambda。2026-12-21 に AWS Lambda 開発者ガイド〈英語〉を開いて確かめた）
      - 同期呼び出し … Lambda は関数を動かして応答を待って返す。関数が動けば、関数がエラーを返しても状態コードは 200。
        直接呼び出したときのエラーは Lambda が自動では再試行しない（呼び出し元が決める）。AWS CLI・SDK は、クライアントのタイムアウト・
        スロットリング・サービスのエラーのときに自動で再試行する
      - 非同期呼び出し … InvocationType を Event にする。Lambda はイベントをキューに入れて、すぐに成功（状態コード 202）を返す。
        S3・SNS などは非同期で呼ぶ。関数がエラーを返すと、既定で2回まで再試行（1回めと2回めの間は1分、2回めと3回めの間は2分）。
        スロットリング（429）とシステムのエラー（500番台）は、既定で最大6時間キューに戻して試し直す（間隔は1秒から最大5分へ）。
        キューは結果整合性なので、同じイベントが2回以上届くことがある
      - 非同期の設定 … イベントの最大の保持時間は6時間まで、再試行の回数は0〜2回。関数・バージョン・エイリアスに設定できる
      - 送信先（destinations）… 成功と失敗で別の送り先にできる。SQS の標準キュー・SNS の標準トピック・S3 バケット（失敗のときだけ）・
        Lambda 関数・EventBridge のイベントバス。FIFO のキュー・トピックには送れない。記録には要求と応答の中身が入る。
        デッドレターキュー（DLQ）は SQS の標準キューか SNS の標準トピックで、イベントの中身だけを送る（応答の中身は入らない）。
        DLQ は関数の単位でだけ設定できる。予約同時実行を 0 にすると関数は動かず、非同期のイベントは再試行なしで DLQ・失敗の送信先へ送られる
      - 同時実行 … 同時に処理している要求の数。目安の式は「1秒あたりの平均の要求数 × 平均の処理時間（秒）」。
        既定では、1つのリージョンのアカウント全体で 1,000（引き上げを申請できる）。予約できるのは既定で合わせて 900 まで
        （予約していない関数のために、いつも 100 を残す）。1秒あたりの要求数の上限は同時実行の10倍。
        関数ごとに、10秒ごとに 1,000 の実行環境まで増やせる。新しいアカウントは同時実行の上限が小さいことがある（クォータのページ）
      - 予約同時実行 … その関数の上限であり、ほかの関数に使わせない枠でもある。料金はかからない。上限に達するとスロットリング
      - プロビジョニングされた同時実行 … 前もって初期化した実行環境を用意し、コールドスタートを減らす。追加の料金がかかる。
        $LATEST には設定できない（バージョンかエイリアスを呼ぶ）。予約同時実行より多くは設定できない
      - バージョン … 公開すると、$LATEST（公開していない版）の写しができ、コード・ランタイム・メモリなど多くの設定が変えられなくなる。
        $LATEST が前の版と同じなら、新しいバージョンは作れない
      - エイリアス … 関数のバージョンを指す、向き先を変えられるポインター。別のエイリアスは指せない。2つのバージョンに重みを付けて
        トラフィックを分けられる（2つまで・どちらも公開済み・$LATEST は不可・実行ロールと DLQ の設定が同じ）。
        もう1つのバージョンに 10% を指定すると、最初のバージョンに残りの 90% が自動で割り当てられる。
        イベントソースのマッピングやリソースベースのポリシーにエイリアスの ARN を書けば、バージョンが変わっても書き直さなくてよい
      - 環境変数 … 文字列の組で、バージョンごとの設定に入る（公開すると固定）。合計 4 KB まで。キーは英字で始まる2文字以上で、
        英数字とアンダースコアだけ。Lambda が予約したキーは使えない。update-function-configuration は Variables 全体を置き換える。
        保存時は、いつも KMS のキーで暗号化される（既定は AWS マネージドキー、カスタマーマネージドキーも選べる）。
        データベースの認証情報や API キーは、環境変数より Secrets Manager を使うようにすすめている
      - ペイロード … 同期は要求・応答それぞれ 6 MB、非同期は 1 MB（クォータのページ）
    ◆ DynamoDB の記事（dva-dynamodb。2026-12-21 に Amazon DynamoDB 開発者ガイド〈英語〉を開いて確かめた）
      - 主キー … パーティションキーだけ（シンプル）か、パーティションキーとソートキー（複合）。パーティションキーの値をハッシュ関数に
        通して、置くパーティションを決める。同じパーティションキーの項目は、ソートキーの順に並べて一緒に置く。
        キーの型は文字列・数値・バイナリだけ
      - Query … パーティションキーは「等しい」という条件で必ず指定する。結果はソートキーの順（既定は昇順。ScanIndexForward を false で逆順）。
        1回の Query で読めるのは 1 MB まで。Scan はテーブルかインデックスのすべての項目を読み、1回の要求で 1 MB まで
      - パーティションキーの設計 … 値の種類が多く、アクセスが散らばるキーがよい（利用者が多いときのユーザー ID は良い、
        数の少ない状態コード・日や時間で丸めた作成日は悪い）。偏ると「ホット」なパーティションになり、スロットリングの原因になる。
        1つのパーティションは、1秒に読み込み 3,000 単位・書き込み 1,000 単位まで
      - GSI と LSI … GSI はテーブルと違うパーティションキー・ソートキーにでき、テーブル全体を問い合わせる。あとから足したり消したりできる。
        読み込みは結果整合性だけ。容量は GSI のものを使う。射影していない属性は取れない。
        LSI はパーティションキーがテーブルと同じでソートキーが違う。テーブルを作るときにしか作れず、消せない。強い整合性も選べる。
        容量はテーブルのものを使う。パーティションキーの値ごとに、インデックスされる項目の合計が 10 GB まで。
        1つのテーブルに LSI は 5 まで（変えられない）、GSI は既定で 20 まで（サポートに申請して引き上げ）。
        GSI の書き込みの容量が足りないと、テーブルへの書き込みもスロットリングされる（GSI の書き込みの容量はテーブル以上にするようすすめている）
      - 読み込みの整合性 … 既定は結果整合性。GetItem・Query・Scan で ConsistentRead を true にすると強い整合性。
        強い整合性はテーブルと LSI だけで、GSI と DynamoDB Streams はできない。結果整合性は強い整合性の半分の費用
      - キャパシティ … オンデマンドは既定でおすすめのモード。要求ごとの料金で、容量の計画がいらない。新しいテーブルは 1秒に書き込み 4,000・
        読み込み 12,000 まで、前のピークの2倍まではすぐに受けられる。プロビジョンドは1秒あたりの読み書きを指定し、用意した量で時間ごとに課金。
        Application Auto Scaling による自動スケーリングが使える。プロビジョンドからオンデマンドへは 24時間に4回まで、逆はいつでも切り替えられる
      - 容量の単位 … 読み込み1単位は 4 KB までの項目の、強い整合性の読み込み1回／秒（結果整合性なら2回）。トランザクションの読み込みは2単位。
        書き込み1単位は 1 KB までの項目の書き込み1回／秒。トランザクションの書き込みは2単位。項目の大きさは、読み込みは 4 KB、
        書き込みは 1 KB の倍数に切り上げる
    ◆ デプロイの方式の記事（dva-deployment。2026-12-21 に CodeDeploy ユーザーガイド・AWS SAM 開発者ガイド・Elastic Beanstalk 開発者ガイド〈英語〉を開いて確かめた）
      - CodeDeploy のコンピューティングプラットフォーム … EC2/オンプレミス・Lambda・ECS の3つ
      - インプレース … 各インスタンスでアプリを止め、新しい版を入れて起動し、確かめる。ロードバランサーから外して戻せる。
        EC2/オンプレミスだけ（Lambda と ECS では使えない）
      - ブルー/グリーン … EC2 では置き換え用のインスタンスを用意して新しい版を入れ、ロードバランサーに登録してトラフィックを移す。
        元のインスタンスは終了させるか残すかを選べる。オンプレミスのサーバーでは使えない（EC2 だけ）。
        Lambda と ECS では、カナリア・線形・一度に全部の設定で、トラフィックを移す
      - EC2/オンプレミスのデプロイ設定 … 指定しないと CodeDeployDefault.OneAtATime。HalfAtATime・AllAtOnce もある（9台の例の成功の条件）
      - Lambda のデプロイ設定 … LambdaCanary10Percent5Minutes・10Minutes・15Minutes・30Minutes、
        LambdaLinear10PercentEvery1Minute・2Minutes・3Minutes・10Minutes、LambdaAllAtOnce。自分で作ることもできる
      - AppSpec の Lambda のフック … BeforeAllowTraffic（移す前）と AfterAllowTraffic（すべて移したあと）
      - ロールバック … 失敗したとき、または指定した監視のしきい値に達したときに、自動でロールバックできる。
        ロールバックは、前の正常なリビジョンを新しいデプロイ（新しいデプロイ ID）として入れ直すこと
      - AWS SAM … AutoPublishAlias でバージョンの公開とエイリアスの作成・更新、DeploymentPreference の Type（Canary・Linear・AllAtOnce）、
        Alarms（CloudWatch のアラームで自動のロールバック）、Hooks（PreTraffic・PostTraffic のテストの関数）。CodeDeploy の資源が自動で作られる
      - Elastic Beanstalk … デプロイのポリシーは、一度に全部・ローリング・追加バッチを使ったローリング・イミュータブル・トラフィック分割。
        ローリングと追加バッチは単一インスタンスの環境では使えない。トラフィック分割は Application Load Balancer の環境だけ。
        比べる表（失敗したときの影響・停止時間なし・DNS の変更なし・ロールバックのしかた・新しいコードを入れる先）
      - Elastic Beanstalk のブルー/グリーン … 別の環境に新しい版を入れて、環境の URL（CNAME）を入れかえる。
        Elastic Beanstalk が作ったデータベースは、そのままでは引き継がれない

  ■ 確かめられなかったので書かないこと
    - Lambda のコールドスタートにかかる時間の数字・エイリアスの数の上限（開いたページに書かれていなかった）
    - Elastic Beanstalk の各ポリシーのデプロイにかかる時間（比べる表では印だけで、数字はなかった）
*/

/** 出典1件（資料の名前と URL） */
type Src = { label: string; url: string };

/** Lambda 開発者ガイドの置き場所（英語） */
const LAMBDA = "https://docs.aws.amazon.com/lambda/latest/dg";
/** DynamoDB 開発者ガイドの置き場所（英語） */
const DDB = "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide";
/** CodeDeploy ユーザーガイドの置き場所（英語） */
const CODEDEPLOY = "https://docs.aws.amazon.com/codedeploy/latest/userguide";
/** Elastic Beanstalk 開発者ガイドの置き場所（英語） */
const EB = "https://docs.aws.amazon.com/elasticbeanstalk/latest/dg";

/** サービスの出典の一覧（src/lib/aws-sources.ts の SRC にまとめて、記事から SRC.○○ で選ぶ） */
export const SERVICE_SRC = {
  // ↓ Lambda の記事（dva-lambda）
  lambdaSync: { label: "AWS Lambda 開発者ガイド：同期呼び出し（英語）", url: `${LAMBDA}/invocation-sync.html` },
  lambdaAsync: { label: "AWS Lambda 開発者ガイド：非同期呼び出し（英語）", url: `${LAMBDA}/invocation-async.html` },
  lambdaAsyncErrors: { label: "AWS Lambda 開発者ガイド：非同期呼び出しのエラーと再試行（英語）", url: `${LAMBDA}/invocation-async-error-handling.html` },
  lambdaAsyncConfig: { label: "AWS Lambda 開発者ガイド：非同期呼び出しのエラー処理の設定（英語）", url: `${LAMBDA}/invocation-async-configuring.html` },
  lambdaDestinations: {
    label: "AWS Lambda 開発者ガイド：非同期呼び出しの記録の送信先とデッドレターキュー（英語）",
    url: `${LAMBDA}/invocation-async-retain-records.html`,
  },
  lambdaRetries: { label: "AWS Lambda 開発者ガイド：再試行のふるまい（英語）", url: `${LAMBDA}/invocation-retries.html` },
  lambdaConcurrency: { label: "AWS Lambda 開発者ガイド：同時実行とスケーリング（英語）", url: `${LAMBDA}/lambda-concurrency.html` },
  lambdaReserved: { label: "AWS Lambda 開発者ガイド：予約同時実行の設定（英語）", url: `${LAMBDA}/configuration-concurrency.html` },
  lambdaProvisioned: { label: "AWS Lambda 開発者ガイド：プロビジョニングされた同時実行の設定（英語）", url: `${LAMBDA}/provisioned-concurrency.html` },
  lambdaVersions: { label: "AWS Lambda 開発者ガイド：関数のバージョン（英語）", url: `${LAMBDA}/configuration-versions.html` },
  lambdaAliases: { label: "AWS Lambda 開発者ガイド：エイリアスの作成（英語）", url: `${LAMBDA}/configuration-aliases.html` },
  lambdaAliasUse: { label: "AWS Lambda 開発者ガイド：イベントソースと権限のポリシーでのエイリアスの使い方（英語）", url: `${LAMBDA}/using-aliases.html` },
  lambdaAliasRouting: { label: "AWS Lambda 開発者ガイド：重み付きエイリアスによるカナリアデプロイ（英語）", url: `${LAMBDA}/configuring-alias-routing.html` },
  lambdaEnvVars: { label: "AWS Lambda 開発者ガイド：環境変数（英語）", url: `${LAMBDA}/configuration-envvars.html` },
  lambdaEnvEncryption: { label: "AWS Lambda 開発者ガイド：環境変数の保護（英語）", url: `${LAMBDA}/configuration-envvars-encryption.html` },
  lambdaQuotas: { label: "AWS Lambda 開発者ガイド：Lambda のクォータ（英語）", url: `${LAMBDA}/gettingstarted-limits.html` },

  // ↓ DynamoDB の記事（dva-dynamodb）
  ddbCore: { label: "Amazon DynamoDB 開発者ガイド：主な構成要素（英語）", url: `${DDB}/HowItWorks.CoreComponents.html` },
  ddbQuery: { label: "Amazon DynamoDB 開発者ガイド：Query のキー条件式（英語）", url: `${DDB}/Query.KeyConditionExpressions.html` },
  ddbScan: { label: "Amazon DynamoDB 開発者ガイド：テーブルのスキャン（英語）", url: `${DDB}/Scan.html` },
  ddbPartitionKey: { label: "Amazon DynamoDB 開発者ガイド：パーティションキーの設計のベストプラクティス（英語）", url: `${DDB}/bp-partition-key-design.html` },
  ddbPartitionKeyUniform: { label: "Amazon DynamoDB 開発者ガイド：負荷を分散するパーティションキーの設計（英語）", url: `${DDB}/bp-partition-key-uniform-load.html` },
  ddbSecondaryIndexes: { label: "Amazon DynamoDB 開発者ガイド：セカンダリインデックス（英語）", url: `${DDB}/SecondaryIndexes.html` },
  ddbGsi: { label: "Amazon DynamoDB 開発者ガイド：グローバルセカンダリインデックス（英語）", url: `${DDB}/GSI.html` },
  ddbReadConsistency: { label: "Amazon DynamoDB 開発者ガイド：読み込みの整合性（英語）", url: `${DDB}/HowItWorks.ReadConsistency.html` },
  ddbCapacityMode: { label: "Amazon DynamoDB 開発者ガイド：スループットのキャパシティ（英語）", url: `${DDB}/capacity-mode.html` },
  ddbOnDemand: { label: "Amazon DynamoDB 開発者ガイド：オンデマンドキャパシティモード（英語）", url: `${DDB}/on-demand-capacity-mode.html` },
  ddbProvisioned: { label: "Amazon DynamoDB 開発者ガイド：プロビジョンドキャパシティモード（英語）", url: `${DDB}/provisioned-capacity-mode.html` },
  ddbReadWriteOps: { label: "Amazon DynamoDB 開発者ガイド：読み込みと書き込みの操作（容量の消費・英語）", url: `${DDB}/read-write-operations.html` },
  ddbQuotas: { label: "Amazon DynamoDB 開発者ガイド：クォータ（英語）", url: `${DDB}/ServiceQuotas.html` },

  // ↓ デプロイの方式の記事（dva-deployment）
  codedeployOverview: { label: "AWS CodeDeploy ユーザーガイド：CodeDeploy とは（デプロイの種類・英語）", url: `${CODEDEPLOY}/welcome.html` },
  codedeployConfigs: { label: "AWS CodeDeploy ユーザーガイド：デプロイ設定（英語）", url: `${CODEDEPLOY}/deployment-configurations.html` },
  codedeployLambda: { label: "AWS CodeDeploy ユーザーガイド：Lambda のコンピューティングプラットフォームへのデプロイ（英語）", url: `${CODEDEPLOY}/deployment-steps-lambda.html` },
  codedeployHooks: { label: "AWS CodeDeploy ユーザーガイド：AppSpec の hooks（英語）", url: `${CODEDEPLOY}/reference-appspec-file-structure-hooks.html` },
  codedeployRollback: { label: "AWS CodeDeploy ユーザーガイド：再デプロイとロールバック（英語）", url: `${CODEDEPLOY}/deployments-rollback-and-redeploy.html` },
  samGradual: {
    label: "AWS SAM 開発者ガイド：サーバーレスアプリケーションを段階的にデプロイする（英語）",
    url: "https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/automating-updates-to-serverless-apps.html",
  },
  ebDeploy: { label: "AWS Elastic Beanstalk 開発者ガイド：環境へのデプロイ（デプロイのポリシーの比較・英語）", url: `${EB}/using-features.deploy-existing-version.html` },
  ebPolicies: { label: "AWS Elastic Beanstalk 開発者ガイド：デプロイのポリシーと設定（英語）", url: `${EB}/using-features.rolling-version-deploy.html` },
  ebBlueGreen: { label: "AWS Elastic Beanstalk 開発者ガイド：ブルー/グリーンデプロイ（英語）", url: `${EB}/using-features.CNAMESwap.html` },
} satisfies Record<string, Src>;
