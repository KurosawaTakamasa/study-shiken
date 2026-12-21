/*
  ================================================================
  AWS 認定（CLF・SAA）の問題に「使ってはいけない」サービスの名前の一覧
  ================================================================
  問題を作る担当が、うっかり次のサービスを正解にしないよう、形式チェック（./check.ts）が機械で見つけるための一覧です。

    1. 提供終了・新規受付なし・名前や推奨の変わったもの（docs/spec/13-aws-clf-saa.md 2-8 の表）
       - never      … 出題しない。問題文・コード・選択肢のどこにも書かない（書いたらエラー）
       - notAnswer  … 正解にしない。誤りの選択肢には使ってよい（正解の選択肢に書いたらエラー）
       - confirm    … 提供状況・名前が「要確認」のもの。正解の選択肢に書いたら警告（作る担当が公式で確かめる）
    2. 試験ガイドの「範囲外のサービス」（試験ごと。2-4・2-6）と、範囲内の一覧にないもの（2-7 の下の行）
       - 正解の選択肢に書いたらエラー、問題文・コードに書いたら警告
         （誤りの選択肢には使ってよいが、範囲内の知識だけで誤りと分かるように書く。5-4 の5）

  ■ なぜ「名前の文字」で見るのか
    人が読んで確かめるのが本来の形ですが、300問×2試験を作ると見落としが出ます。
    名前が出てくるだけで必ず見つかる機械の確認を先に置き、文の意味（その知識がないと解けないか など）は
    検証の担当（別の文脈で解く人）が見ます。

  ■ 名前の書き方（正規表現。文字の並びの型）
    \b は「単語の切れ目」（英字の前後）。例えば /\bOAI\b/ は「OAI」には当たるが「OAIS」には当たらない。
    (?<!…) は「直前が … でないとき」、(?!…) は「直後が … でないとき」。
    例：新しいサポートプランの「Business Support+」を、終了する「Business Support」と取りちがえないために使う。
    i を付けたものは、大文字と小文字を区別しない。

  ■ 確かめた日と出どころ
    範囲外の一覧：2026-12-01 に公式の試験ガイドの付録（英語版）で確認
      CLF https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/clf-02-out-of-scope-services.html
      SAA https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/saa-03-out-of-scope-services.html
    2-8 の表：2026-12-01（出典は表の各行）。AWS は月ごとに提供状況を変えるので、バッチの最初に表とこの一覧を見直す。
*/

import type { ExamId } from "@study-shiken/cert-core/exam-spec";

/** この一覧を確かめた日（形式チェックの表示と、見直しの目安に使う） */
export const SERVICES_CHECKED_ON = "2026-12-01";

/** 提供状況の一覧の1行の扱い */
export type Treatment = "never" | "notAnswer" | "confirm";

/** 提供状況の一覧の1行 */
export type LifecycleEntry = {
  /** 表示する名前 */
  name: string;
  /** 問題の文に出てきたかを見る型 */
  pattern: RegExp;
  /** 状態と日付（2-8 の表の「状態と日付」を短く） */
  status: string;
  treatment: Treatment;
};

/**
 * 提供終了・新規受付なし・名前や推奨の変わったもの（13-aws-clf-saa.md 2-8。CLF・SAA 共通）。
 * 2-8 の表に行を足したら、ここにも足す。
 */
export const LIFECYCLE: readonly LifecycleEntry[] = [
  // ---- 出題しない（never）----
  { name: "Amazon QLDB", pattern: /QLDB|Quantum Ledger/i, status: "提供終了 2025-07-31", treatment: "never" },
  { name: "AWS OpsWorks", pattern: /OpsWorks/i, status: "提供終了 2024-05-01", treatment: "never" },
  { name: "AWS Data Pipeline", pattern: /Data Pipeline/i, status: "保守（新規の受付なし）", treatment: "never" },
  { name: "Amazon Forecast", pattern: /Amazon Forecast/i, status: "保守 2024-07-29", treatment: "never" },
  { name: "Amazon Fraud Detector", pattern: /Fraud Detector/i, status: "2025-11-07 から新規不可", treatment: "never" },
  { name: "AWS App Mesh", pattern: /App Mesh/i, status: "提供終了 2026-09-30", treatment: "never" },
  { name: "AWS Server Migration Service", pattern: /Server Migration Service|AWS SMS\b/i, status: "提供終了 2023-04-01", treatment: "never" },
  { name: "CloudEndure", pattern: /CloudEndure/i, status: "提供終了（日付は要確認）", treatment: "never" },
  { name: "AWS CodeCommit", pattern: /CodeCommit/i, status: "範囲外（CLF の一覧になし・SAA は範囲外）", treatment: "never" },
  { name: "AWS Cloud9", pattern: /Cloud9/i, status: "保守 2024-07-25", treatment: "never" },
  { name: "AWS CodeStar", pattern: /CodeStar/i, status: "提供終了 2024-07-25", treatment: "never" },
  { name: "Amazon CodeCatalyst", pattern: /CodeCatalyst/i, status: "保守 2025-11-07", treatment: "never" },
  { name: "Amazon CodeGuru", pattern: /CodeGuru/i, status: "Reviewer は保守 2025-10-07・CLF は範囲外", treatment: "never" },
  { name: "Kinesis Data Analytics（旧名）", pattern: /Kinesis Data Analytics/i, status: "2023-08-30 に Managed Service for Apache Flink へ改名。SQL 版は提供終了 2026-01-27", treatment: "never" },
  { name: "EC2-Classic・ClassicLink", pattern: /EC2-Classic|ClassicLink/i, status: "廃止 2022-08-15", treatment: "never" },
  { name: "Amazon SWF", pattern: /\bSWF\b|Simple Workflow/i, status: "提供中だが両試験の範囲外", treatment: "never" },
  { name: "Amazon Elastic Transcoder", pattern: /Elastic Transcoder/i, status: "提供終了 2025-11-13", treatment: "never" },
  { name: "Amazon Kendra", pattern: /Kendra/i, status: "2026-07-30 から新規の受付なし", treatment: "never" },
  { name: "Timestream for LiveAnalytics", pattern: /Timestream/i, status: "保守 2025-06-20・範囲外", treatment: "never" },
  { name: "DMS Fleet Advisor", pattern: /Fleet Advisor/i, status: "提供終了 2026-05-20", treatment: "never" },
  { name: "Amazon Inspector Classic", pattern: /Inspector Classic/i, status: "提供終了 2026-05-20", treatment: "never" },
  { name: "AWS WAF Classic", pattern: /WAF Classic/i, status: "提供終了 2026-10-07", treatment: "never" },
  { name: "AWS IQ", pattern: /AWS IQ\b/, status: "提供終了 2026-05-20", treatment: "never" },
  { name: "AWS Managed Services（AMS）", pattern: /AWS Managed Services|Amazon Managed Services|\bAMS\b/, status: "Advanced は終了予定 2027-06-30・CLF は範囲外", treatment: "never" },
  {
    name: "サポートプラン Developer・Business・Enterprise On-Ramp",
    // 新しいプラン「Business Support+」は使ってよいので、直後が「+」のものは除く
    pattern: /Developer\s*(サポート|Support)|デベロッパー\s*サポート|Business\s*(サポート|Support)(?!\s*\+)|ビジネス\s*サポート(?!\s*\+)|Enterprise\s*On-?Ramp|エンタープライズ\s*On-?Ramp/i,
    status: "2027-01-01 に終了",
    treatment: "never",
  },
  { name: "Amazon Pinpoint", pattern: /Pinpoint/i, status: "提供終了", treatment: "never" },
  { name: "Amazon Chime", pattern: /Amazon Chime/i, status: "提供終了", treatment: "never" },
  { name: "AWS IoT Analytics", pattern: /IoT Analytics/i, status: "提供終了", treatment: "never" },
  { name: "AWS Mobile Hub", pattern: /Mobile Hub/i, status: "提供終了", treatment: "never" },
  { name: "WorkSpaces Application Manager", pattern: /WorkSpaces Application Manager|\bWAM\b/, status: "提供終了", treatment: "never" },
  { name: "Amazon Lookout の各サービス", pattern: /Lookout for/i, status: "提供終了", treatment: "never" },
  { name: "Amazon WorkDocs", pattern: /WorkDocs/i, status: "提供終了", treatment: "never" },
  { name: "Amazon DevOps Guru", pattern: /DevOps Guru/i, status: "終了予定", treatment: "never" },
  { name: "Amazon Managed Blockchain", pattern: /Managed Blockchain/i, status: "終了予定", treatment: "never" },
  { name: "AWS Infrastructure Composer", pattern: /Infrastructure Composer/i, status: "終了予定", treatment: "never" },

  // ---- 正解にしない（notAnswer）----
  { name: "AWS Snow ファミリー（Snowball Edge・Snowcone・Snowmobile）", pattern: /Snowball|Snowcone|Snowmobile|Snow\s*ファミリー|Snow\s*Family/i, status: "Snowball Edge は 2025-11-07 から新規なし・2026-12-31 に終了。ほかは終了済み", treatment: "notAnswer" },
  { name: "Scheduled RI（スケジュールされたリザーブドインスタンス）", pattern: /スケジュールされたリザーブドインスタンス|スケジュール\s*RI|Scheduled\s*(Reserved\s*Instances?|RI)/i, status: "購入できない（2024-09-03 の公式ブログの追記）", treatment: "notAnswer" },
  { name: "CloudFront の OAI", pattern: /オリジンアクセスアイデンティティ|Origin Access Identity|\bOAI\b/i, status: "レガシー・推奨しない（OAC を使う）", treatment: "notAnswer" },
  { name: "EFS のバーストスループット", pattern: /バースト\s*スループット|Bursting\s*Throughput/i, status: "推奨は Elastic スループット", treatment: "notAnswer" },
  { name: "S3 の RRS（低冗長化ストレージ）", pattern: /低冗長化|Reduced Redundancy|\bRRS\b/i, status: "推奨しない", treatment: "notAnswer" },
  { name: "AWS Migration Hub", pattern: /Migration Hub/i, status: "保守 2025-11-07", treatment: "notAnswer" },
  { name: "AWS Application Discovery Service", pattern: /Application Discovery Service/i, status: "保守 2025-11-07", treatment: "notAnswer" },
  { name: "Amazon Q Business", pattern: /Q Business/i, status: "新規の受付なし", treatment: "notAnswer" },
  { name: "Amazon Q Developer（IDE のプラグイン）", pattern: /Q Developer/i, status: "IDE のプラグインは終了予定 2027-04-30", treatment: "notAnswer" },
  { name: "Amazon WorkSpaces Secure Browser", pattern: /Secure Browser/i, status: "2026-10-29 から新規の受付なし", treatment: "notAnswer" },
  { name: "WorkSpaces の PCoIP・プール・Thin Client", pattern: /PCoIP|WorkSpaces\s*Pools?|Thin Client/i, status: "終了予定 2027 年", treatment: "notAnswer" },
  {
    name: "Amazon Glacier のボールト（単独のサービス）",
    // S3 の Glacier ストレージクラスは使ってよいので、「Glacier」と「ボールト」が近くにあるときだけ当てる
    pattern: /Glacier[^。，、]{0,20}(ボールト|vault)|S3 Glacier Direct/i,
    status: "新規の受付なし（S3 の Glacier ストレージクラスは別物で使ってよい）",
    treatment: "notAnswer",
  },
  { name: "S3 Select・Glacier Select", pattern: /S3 Select|Glacier Select/i, status: "保守 2024-07-25", treatment: "notAnswer" },
  { name: "S3 Object Lambda", pattern: /Object Lambda/i, status: "保守 2025-11-07", treatment: "notAnswer" },
  { name: "Directory Service の Simple AD", pattern: /Simple AD/i, status: "保守 2026-06-30", treatment: "notAnswer" },
  { name: "SageMaker AI の Ground Truth・Clarify・Model Monitor・A2I・Debugger", pattern: /Ground Truth|Clarify|Model Monitor|Augmented AI|\bA2I\b|SageMaker Debugger/i, status: "保守 2026-06-30", treatment: "notAnswer" },
  { name: "Comprehend のトピックモデリング・Rekognition のストリーミングイベント", pattern: /トピックモデリング|Topic Modeling|ストリーミング\s*(ビデオ)?\s*イベント|Streaming Video Events/i, status: "保守 2026-03-31", treatment: "notAnswer" },
  { name: "CloudTrail Lake", pattern: /CloudTrail Lake/i, status: "保守 2026-03-31", treatment: "notAnswer" },
  { name: "Systems Manager の Change Manager・Incident Manager・Application Manager", pattern: /Change Manager|Incident Manager|Application Manager/i, status: "保守 2025-11-07・2026-06-30", treatment: "notAnswer" },

  { name: "VMware Cloud on AWS", pattern: /VMware Cloud on AWS/i, status: "提供状況が要確認（確かめるまで正解にしない。要確認 Q6）", treatment: "notAnswer" },

  // ---- 要確認（confirm）：正解に使うなら、作るときに公式で確かめる ----
  { name: "Amazon Q（Business・Developer 以外）", pattern: /Amazon Q(?![A-Za-z])(?!\s*(Business|Developer))/, status: "作るときに提供状況を確かめる（要確認 Q5）", treatment: "confirm" },
  { name: "AppStream 2.0", pattern: /AppStream/i, status: "名前が変わった可能性（要確認）", treatment: "confirm" },
  { name: "パブリック IPv4 アドレスの料金", pattern: /パブリック\s*IPv4[^。，、]{0,10}(料金|課金)/i, status: "VPC の料金のページで確かめてから使う", treatment: "confirm" },
];

/** 範囲外の一覧の1行 */
export type OutOfScopeEntry = { name: string; pattern: RegExp };

/**
 * 試験ガイドの「範囲外のサービス」と、範囲内の一覧にないもの（13-aws-clf-saa.md 2-4・2-6・2-7）。
 * LIFECYCLE にあるもの（Fraud Detector など）は、LIFECYCLE のほうで見るのでここには書かない。
 */
export const OUT_OF_SCOPE: Readonly<Record<ExamId, readonly OutOfScopeEntry[]>> = {
  clf: [
    // 試験ガイドの付録「範囲外」（2026-12-01）
    { name: "Amazon AppFlow", pattern: /AppFlow/i },
    { name: "AWS Clean Rooms", pattern: /Clean Rooms/i },
    { name: "AWS Data Exchange", pattern: /Data Exchange/i },
    { name: "Amazon DataZone", pattern: /DataZone/i },
    { name: "Amazon MSK", pattern: /\bMSK\b|Managed Streaming for Apache Kafka/i },
    { name: "AWS AppFabric", pattern: /AppFabric/i },
    { name: "AWS Copilot", pattern: /AWS Copilot/i },
    { name: "AWS Wavelength", pattern: /Wavelength/i },
    { name: "AWS Application Cost Profiler", pattern: /Application Cost Profiler/i },
    { name: "Amazon DevPay", pattern: /DevPay/i },
    { name: "AWS Activate", pattern: /AWS Activate/i },
    { name: "AWS Billing Conductor", pattern: /Billing Conductor/i },
    { name: "Amazon Keyspaces", pattern: /Keyspaces/i },
    { name: "Amazon MemoryDB", pattern: /MemoryDB/i },
    { name: "AWS AppConfig", pattern: /AppConfig/i },
    { name: "AWS Application Composer", pattern: /Application Composer/i },
    { name: "AWS CodeArtifact", pattern: /CodeArtifact/i },
    { name: "AWS CodeDeploy", pattern: /CodeDeploy/i },
    { name: "AWS CloudShell", pattern: /CloudShell/i },
    { name: "AWS Device Farm", pattern: /Device Farm/i },
    { name: "Amazon GameLift", pattern: /GameLift/i },
    { name: "AWS IoT Device Defender", pattern: /Device Defender/i },
    { name: "AWS IoT Greengrass", pattern: /Greengrass/i },
    { name: "Amazon Personalize", pattern: /Personalize/i },
    { name: "AWS Chatbot", pattern: /AWS Chatbot/i },
    { name: "Amazon Data Lifecycle Manager", pattern: /Data Lifecycle Manager/i },
    { name: "AWS Launch Wizard", pattern: /Launch Wizard/i },
    { name: "AWS Elemental の各サービス", pattern: /Elemental/i },
    { name: "Amazon IVS", pattern: /\bIVS\b|Interactive Video Service/i },
    { name: "AWS Transfer Family", pattern: /Transfer Family/i },
    { name: "AWS Cloud Map", pattern: /Cloud Map/i },
    { name: "Network Access Analyzer", pattern: /Network Access Analyzer/i },
    { name: "AWS Ground Station", pattern: /Ground Station/i },
    { name: "Amazon VPC Lattice", pattern: /VPC Lattice/i },
    { name: "Amazon Cloud Directory", pattern: /Cloud Directory/i },
    { name: "AWS Network Firewall", pattern: /Network Firewall/i },
    { name: "Amazon FSx for Lustre", pattern: /FSx for Lustre/i },
    // 範囲内の一覧にないもの（2-7）
    { name: "AWS Cloud WAN", pattern: /Cloud WAN/i },
  ],
  saa: [
    // 試験ガイドの付録「範囲外」（2026-12-01）
    { name: "Amazon MWAA", pattern: /\bMWAA\b|Managed Workflows for Apache Airflow/i },
    { name: "Amazon Lightsail", pattern: /Lightsail/i },
    { name: "Amazon RDS on VMware", pattern: /RDS on VMware/i },
    { name: "AWS CDK", pattern: /\bCDK\b|Cloud Development Kit/i },
    { name: "AWS CloudShell", pattern: /CloudShell/i },
    { name: "AWS CodeArtifact", pattern: /CodeArtifact/i },
    { name: "AWS CodeBuild", pattern: /CodeBuild/i },
    { name: "AWS CodeDeploy", pattern: /CodeDeploy/i },
    { name: "Amazon Corretto", pattern: /Corretto/i },
    { name: "AWS FIS", pattern: /Fault Injection|\bFIS\b/i },
    { name: "AWS Tools and SDKs", pattern: /AWS\s*SDK|Tools and SDKs/i },
    { name: "Amazon Location Service", pattern: /Location Service/i },
    { name: "Amazon GameLift", pattern: /GameLift/i },
    { name: "IoT のすべてのサービス", pattern: /\bIoT\b|Greengrass/i },
    { name: "Apache MXNet on AWS", pattern: /MXNet/i },
    { name: "AWS Deep Learning AMIs・Containers", pattern: /Deep Learning (AMI|Containers)|\bDLAMI\b/i },
    { name: "Amazon HealthLake", pattern: /HealthLake/i },
    { name: "AWS Inferentia", pattern: /Inferentia/i },
    { name: "Amazon Personalize", pattern: /Personalize/i },
    { name: "PyTorch・TensorFlow on AWS", pattern: /PyTorch on AWS|TensorFlow on AWS/i },
    { name: "AWS Console Mobile Application", pattern: /Console Mobile/i },
    { name: "AWS Distro for OpenTelemetry", pattern: /Distro for OpenTelemetry|\bADOT\b/i },
    { name: "AWS Elemental の各サービス", pattern: /Elemental/i },
    { name: "Amazon IVS", pattern: /\bIVS\b|Interactive Video Service/i },
    { name: "Migration Evaluator", pattern: /Migration Evaluator/i },
    { name: "AWS Cloud Map", pattern: /Cloud Map/i },
    { name: "Amazon Braket", pattern: /Braket/i },
    { name: "AWS Ground Station", pattern: /Ground Station/i },
    // 範囲内の一覧にないもの（2-7）
    { name: "AWS Elastic Disaster Recovery", pattern: /Elastic Disaster Recovery|\bDRS\b/i },
    { name: "AWS SAM", pattern: /\bSAM\b|Serverless Application Model/i },
    { name: "Amazon Comprehend Medical", pattern: /Comprehend Medical/i },
  ],
  // AIB：試験ガイドは「AWS のサービスの知識は問わない」とし、対象は Bedrock・SageMaker AI・Quick（基本だけ）、CAF、
  // 責任共有モデル、料金とコストの道具（Pricing Calculator・Cost Explorer・Marketplace）。EC2・S3・IAM などの
  // 基盤のサービスは対象外（docs/research/aws-aib/official-facts.md 4章）。正解にしないよう、代表的な名前を止める
  aib: [
    { name: "Amazon EC2（AIB は対象外）", pattern: /\bEC2\b/ },
    { name: "Amazon S3（AIB は対象外）", pattern: /\bS3\b/ },
    { name: "AWS IAM（AIB は対象外）", pattern: /\bIAM\b/ },
    { name: "Amazon VPC（AIB は対象外）", pattern: /\bVPC\b/ },
    { name: "AWS Lambda（AIB は対象外）", pattern: /\bLambda\b/ },
  ],
  // 情報処理安全確保支援士（2026-12-05 に試験の設定へ足した）は AWS の試験ではないので、範囲外のサービスはない（型を満たすための空の一覧）
  sc: [],
  // G検定（2026-12-12）も AWS の試験ではないので空の一覧。形式チェック（check.ts）は G検定ではサービスの名前を見ない
  gk: [],
  // Python 3 エンジニア認定実践試験（2026-12-15）も AWS の試験ではないので空（形式チェックでもサービスの名前を見ない）
  pyj: [],
  /*
    AWS 認定 デベロッパー アソシエイト（DVA-C03。2026-12-21 に足した。docs/spec/25-aws-dva.md 2-4）。
    試験ガイドの付録「対象外の AWS サービス」（日本語版を 2026-12-21 に確認）
    https://docs.aws.amazon.com/ja_jp/aws-certification/latest/developer-associate-03/dva-03-out-of-scope-services.html
    Elastic Transcoder・Application Discovery Service・Snow Family は LIFECYCLE のほうで見るので書かない。
    Amazon Quick（範囲内）と Amazon Quick Sight（範囲外）を取りちがえないよう、Quick Sight だけに当たる型にする。
  */
  dva: [
    { name: "Amazon Quick Sight", pattern: /Quick\s*Sight/i },
    { name: "Amazon Connect", pattern: /Amazon Connect\b/i },
    { name: "Amazon WorkMail", pattern: /WorkMail/i },
    { name: "Amazon WorkSpaces", pattern: /WorkSpaces/i },
    { name: "Amazon GameLift", pattern: /GameLift/i },
    { name: "Amazon Polly", pattern: /\bPolly\b/i },
    { name: "Amazon Rekognition", pattern: /Rekognition/i },
    { name: "Amazon SageMaker AI", pattern: /SageMaker/i },
    { name: "Strands Agents", pattern: /Strands Agents/i },
    { name: "AWS Managed Services（AMS）", pattern: /AWS Managed Services|\bAMS\b/ },
    { name: "AWS Application Migration Service", pattern: /Application Migration Service|\bMGN\b/ },
    { name: "AWS Transfer Family", pattern: /Transfer Family/i },
    { name: "AWS Shield（Standard・Advanced）", pattern: /\bShield\b/i },
    { name: "AWS Storage Gateway", pattern: /Storage Gateway/i },
  ],
};

/** 文の中に見つかった名前 */
export type ServiceHit = { name: string; detail: string };

/**
 * 文の中に、提供状況の一覧の名前があるかを探す。
 *
 * @param text 調べる文
 * @param treatments 探す扱いの種類（例：["never"]）
 * @returns 見つかった名前と、その状態の並び
 */
export function findLifecycle(text: string, treatments: readonly Treatment[]): ServiceHit[] {
  return LIFECYCLE.filter((e) => treatments.includes(e.treatment) && e.pattern.test(text)).map((e) => ({ name: e.name, detail: e.status }));
}

/**
 * 文の中に、その試験の範囲外のサービスの名前があるかを探す。
 *
 * @param exam 試験の ID
 * @param text 調べる文
 * @returns 見つかった名前の並び
 */
export function findOutOfScope(exam: ExamId, text: string): ServiceHit[] {
  return OUT_OF_SCOPE[exam].filter((e) => e.pattern.test(text)).map((e) => ({ name: e.name, detail: "試験ガイドの範囲外" }));
}
