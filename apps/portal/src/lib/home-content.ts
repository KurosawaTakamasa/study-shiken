/*
  ================================================================
  入口のトップページの本文（2026-11-29 の SEO の対策。開発者の依頼「検索ページの上位に食い込むように」）
  ================================================================
  それまでのトップは「試験を選ぶカード」と「お知らせ」だけで、本文がとても少ないページでした。
  検索エンジンは「このページで何が分かるか」を本文から判断するので、資格の勉強をする人が知りたいこと
  （どんなサイトか・2つの試験の違い・よくある質問）と、各試験のサイトの解説記事へのリンクを足します。

  ■ 試験の事実
    基本情報 … IPA の公式資料で確かめた事実集（docs/research/fe-kamoku-b-facts-2026-11-14.md）と、
               基本情報のアプリの記事・よくある質問（apps/fe/src/lib/faq.ts）にあることだけ
    AWS AI  … AWS の公式（試験ガイド・認定のページ）で確かめたこと（apps/aif/src/lib/faq.ts）だけ
    情報処理安全確保支援士 … docs/research/sc/official-facts.md（2026-12-03 に IPA の公式で確かめたこと）と apps/sc/src/lib/faq.ts だけ（2026-12-05）
    AWS AI Business Strategist … docs/research/aws-aib/official-facts.md（2026-12-03 に公式で確かめたこと）と apps/aib/src/lib/faq.ts だけ。
               ベータ試験の最中なので、問題数・時間はベータの値と書く
    情報Ⅰ・高校生物 … このサイトでの使い方（登録なし・記録はその端末の中だけ）だけを書く（src/lib/exams.ts と、
               情報Ⅰのアプリの apps/joho1/src/lib/faq.ts にあること）。試験の数字は、各アプリの記事に任せる
    どちらも、公式の発表で変わったら、ここと各アプリの faq.ts をいっしょに直します。

  ■ よくある質問
    画面の質問と、構造化データ（FAQPage。src/lib/seo.ts の faqJsonLd）を、下の FAQ の1つの配列から作ります
    （Google は、画面にない質問を構造化データにだけ書くことを認めていないため）。

  ■ 記事へのリンク
    記事の題名は、各アプリの src/lib/articles.ts の題名と同じにしています（入口のアプリからは読めないのでコピー）。
    記事の題名を変えたときは、ここも直します。
    どの試験の記事かは examId（src/lib/exams.ts の EXAMS の id）で書き、リンク先の URL と試験の名前は EXAMS から作ります
    （2026-11-29。試験が増えても、トップで「その試験の分野」の中に自動で並ぶように）。

  ■ まず読む3本（featured。2026-12-06 G-3。docs/spec/17-growth.md 3章）
    トップでは、試験ごとに featured: true の記事（3本まで）を、絵柄つきのサムネイルで開いた形で出し、
    残りは「◯◯の記事をすべて見る（n本）」のリンクと、たたんだ「ほかの記事」に入れます（どの記事のリンクも HTML には残す）。
    選び方：
      1本め … 入門の記事（「〜とは？」「概要」）。初めての人が最初に知りたい「どんな試験か」に答えるため
      2・3本め … 検索でよく探されそうな話題（合格点・勉強法・新制度・Bedrock など、試験の名前と一緒に検索されやすい言葉の記事）
    記事が3本より少ない試験（AI Business Strategist）は、ある分だけ出します。featured を付けすぎないよう、単体テスト（home-content.test.ts）で3本までを確かめます。

  ■ 比べる表
    「どちらから受けるか」迷いやすい試験の組は、COMPARES に表を1つ足すと、トップのその分野（category）の中に出ます。
    2026-12-06（G-3）までは、分野の外の「試験を比べる」にまとめていましたが、ページが縦に長くなり、
    自分に関係のある表を探しにくかったため、関係する分野の中へ移しました。
    2つの分野にまたがる表（基本情報と AWS AI）は、ページの上にある方の分野（情報処理技術者試験）の中に出します。
    2026-11-29 の SEO の点検で、公開した情報Ⅰのアプリ（SITE_PUBLIC が true）と、
    高校生物のアプリ（apps/bio/src/lib/brand.ts の INDEXABLE が true）の記事も足しました。
*/

import type { CategoryId } from "@study-shiken/roadmap/nodes";

/** このサイトの特長（見出しと説明） */
export const FEATURES: readonly { title: string; text: string }[] = [
  {
    title: "本番の試験に近い画面",
    text: "問題番号の一覧・見直しのチェック・残り時間など、本番の CBT（コンピュータで受ける試験）に近い操作で練習できます。",
  },
  {
    title: "全問に解説",
    text: "正解だけでなく、選択肢ごとの理由も読めます。表や図を使って、比べながら覚えられるようにしています。",
  },
  {
    title: "苦手が分かるマイページ",
    text: "無料の登録をすると、結果が記録に残り、分野ごとの正答率や、間違えた問題の解き直しができます。",
  },
  {
    title: "すべて無料・1つのアカウント",
    text: "8つの試験の模擬試験・練習・解説は、すべて無料です。登録しなくても解ける回があり、アカウントは試験をまたいで共通です（情報Ⅰ・高校生物は登録なしで使います）。",
  },
];

/** 比べる表1つ */
export type CompareTable = {
  /** 表の題名 */
  title: string;
  /** 列の見出し（1つめは空＝行の見出しの列） */
  head: readonly string[];
  /** 行（1つめが行の見出し） */
  rows: readonly (readonly string[])[];
  /** 表の下の注記（出典など） */
  note: string;
  /** どの分野の中に出すか（2つの分野にまたがる表は、ページの上にある方の分野） */
  category: CategoryId;
};

/**
 * 基本情報と AWS AI の2つの試験を比べる表（行の見出し、基本情報、AWS AI）。
 * どちらも「IT の資格試験」で、どちらから受けるか迷う人が多いので、この2つを比べています（情報Ⅰ・高校生物は高校生向けで、迷う相手がちがうため）。
 */
export const COMPARE_TITLE = "基本情報と AWS AI の比べ方";
export const COMPARE_HEAD = ["", "基本情報技術者試験 科目B", "AWS 認定 AI プラクティショナー"] as const;
export const COMPARE_ROWS: readonly [string, string, string][] = [
  ["実施団体", "IPA（情報処理推進機構）", "Amazon Web Services（AWS）"],
  ["試験時間", "100分", "90分"],
  ["問題数", "20問", "65問（うち15問は採点されない）"],
  ["合格の条件", "科目A・科目Bとも、1,000点満点で600点以上", "100〜1,000 のスコアで700以上"],
  ["出題の中心", "擬似言語のプログラムを読む問題（16問）と情報セキュリティ（4問）", "AI・機械学習・生成 AI の基礎と、AWS のサービスの使い分け（5つの分野）"],
  ["このサイトで解けるもの", "模擬試験（20問）・練習（5問）・1問ずつ・擬似言語を動かすページ", "模擬試験（65問）6回・分野別の練習・1問ずつ"],
];

/**
 * AWS 認定の4つを比べる表（2026-12-03。AWS 認定が3つになり「どれから受けるか」迷う人が多くなるため。同じ日に AI Business Strategist を足して4つ）。
 * 試験の数字は、各アプリの faq.ts（AWS の公式の試験ガイド・認定のページで確かめたもの）と同じです。
 * 「このサイトで解けるもの」の回の数は、API に同梱した問題のファイル（apps/api/src/content/*-pool.json）の回の数です。
 */
export const AWS_COMPARE: CompareTable = {
  title: "AWS 認定の4つの比べ方",
  category: "cloud-ai",
  head: ["", "クラウドプラクティショナー", "AI プラクティショナー", "ソリューションアーキテクト アソシエイト", "AI Business Strategist"],
  rows: [
    ["試験コード・レベル", "CLF-C02（基礎レベル）", "AIF-C01（基礎レベル）", "SAA-C03（アソシエイト）", "AIB-C01（Business）"],
    ["問題数・時間", "65問・90分", "65問・90分", "65問・130分", "85問・170分（ベータ試験）"],
    ["合格の条件", "100〜1,000 のスコアで700以上", "100〜1,000 のスコアで700以上", "100〜1,000 のスコアで720以上", "100〜1,000 のスコアで700以上"],
    ["出題の中心", "クラウドの考え方・セキュリティ・主なサービス・料金とサポート（4分野）", "AI・機械学習・生成 AI の基礎と、AWS の AI サービスの使い分け（5分野）", "要件に合う構成を選ぶ設計の問題。セキュリティ・耐障害性・性能・コスト（4分野）", "AI の基礎・戦略と価値・ガバナンス・組織の変革を、ビジネスの場面で判断する問題（4分野）"],
    ["向いている人", "クラウドをはじめて学ぶ人・IT 以外の職種の人", "生成 AI を仕事に使う・企画する人", "AWS で仕組みを作る・設計する人", "AI の使い道・戦略・ガバナンスを判断する、ビジネスの立場の人"],
    ["このサイトで解けるもの", "模擬試験 3回・分野別の練習 30回・1問ずつ", "模擬試験 6回・分野別の練習 42回・1問ずつ", "模擬試験 3回・分野別の練習 30回・1問ずつ", "模擬試験 2回・分野別の練習・1問ずつ"],
  ],
  note: "試験の数字は AWS の公式の試験ガイドと認定のページで確かめた内容です。65問の3つは、65問のうち15問が採点されない問題です。AI Business Strategist は2026年12月3日の時点でベータ試験中で、問題数・時間はベータ試験の値です。試験の決まりは変わることがあるので、受ける前に公式のページもご確認ください。",
};

/** 比べる表（トップの、それぞれの分野の中に、この順に出す） */
export const COMPARES: readonly CompareTable[] = [
  AWS_COMPARE,
  {
    title: COMPARE_TITLE,
    // 基本情報（情報処理技術者試験）と AWS AI（AWS 認定）にまたがるので、ページの上にある方の分野の中に出す
    category: "ipa",
    head: COMPARE_HEAD,
    rows: COMPARE_ROWS,
    note: "基本情報は IPA、AWS AI は AWS の公式の資料で確かめた内容です。試験の決まりは変わることがあるので、受ける前に公式のページもご確認ください。",
  },
];

/** 解説記事1本（題名は各アプリの articles.ts と同じ） */
export type ArticleLink = {
  /** 記事の URL の最後の部分（https://<試験>.study-shiken.com/articles/<slug>） */
  slug: string;
  /** 記事の題名 */
  title: string;
  /** トップで「まず読む」として開いた形で出すか（試験ごとに3本まで。選び方は、このファイルの先頭の説明） */
  featured?: true;
};

/** 解説記事へのリンク（試験ごと。読む順に。examId は EXAMS の id） */
export const ARTICLE_LINKS: readonly { examId: string; items: readonly ArticleLink[] }[] = [
  {
    examId: "fe",
    items: [
      { slug: "kamoku-b-overview", title: "基本情報 科目Bとは？ 試験の形式・出題範囲・合格の条件", featured: true },
      { slug: "kamoku-b-passing-score", title: "基本情報 科目Bの合格点は何問正解？ 600点の意味とIRTのしくみ", featured: true },
      { slug: "kamoku-b-study-method", title: "基本情報 科目B対策の勉強法｜読めない・追えない・間に合わない別", featured: true },
      { slug: "kamoku-b-pseudocode", title: "基本情報 科目Bの擬似言語の読み方｜記号の早見表と間違えやすい点" },
      { slug: "kamoku-b-trace", title: "基本情報 科目Bのトレースのやり方｜トレース表の書き方を1問で解説" },
      { slug: "kamoku-b-past-questions", title: "基本情報 科目Bの過去問はどこにある？ 公開問題・サンプル問題の一覧と使い方" },
    ],
  },
  {
    // 情報処理安全確保支援士 科目A-2（2026-12-05。開発者の指示「記事については公開まで進めてね」）。題名は apps/sc/src/lib/articles.ts と同じ
    // 2026-12-06：SEO の担当が6本を足した（新制度の科目B・1か月の計画・分野ごとの頻出論点4本。docs/research/sc/seo-keywords-2026-12-06.md）
    examId: "sc",
    items: [
      { slug: "sc-overview", title: "情報処理安全確保支援士試験とは？科目・合格基準・合格率と難易度", featured: true },
      { slug: "sc-new-system-2027", title: "情報処理安全確保支援士の新制度：2027年度から何が変わるか", featured: true },
      { slug: "sc-kamoku-b-multiple-choice", title: "支援士 新制度の科目B（選択式12問）の解き方の見通し" },
      { slug: "sc-a2-topics", title: "支援士 科目A-2（午前Ⅱ）の頻出論点と勉強のしかた", featured: true },
      { slug: "sc-a2-study-plan", title: "支援士 科目A-2（午前Ⅱ）の勉強の進め方と1か月の計画" },
      { slug: "sc-a2-crypto-auth", title: "支援士 午前Ⅱ 暗号・認証・PKI の頻出論点：SAML・OAuth・CRL と OCSP・CRYPTREC" },
      { slug: "sc-a2-network", title: "支援士 午前Ⅱ ネットワークの頻出論点：OP25B・DNSSEC・IEEE 802.1X・ファイアウォール" },
      { slug: "sc-a2-attacks-web", title: "支援士 午前Ⅱ 攻撃手法と Web の頻出論点：サイドチャネル・DDoS・MITB・HSTS・CSRF" },
      {
        slug: "sc-a2-management-law",
        title: "支援士 午前Ⅱ 管理・制度・インシデント対応の頻出論点：ISMAP・NOTICE・フォレンジック・不正アクセス禁止法",
      },
    ],
  },
  {
    examId: "aif",
    items: [
      { slug: "aif-overview", title: "AWS 認定 AI プラクティショナー（AIF-C01）とは？ 試験の形式・出題範囲・合格点", featured: true },
      { slug: "aif-domains", title: "AIF-C01 の出題範囲：5つの分野で問われること" },
      { slug: "aif-study-method", title: "AWS 認定 AI プラクティショナーの勉強の進め方：前提の知識と範囲外のこと", featured: true },
      {
        slug: "aif-bedrock",
        title: "Amazon Bedrock とは？ 基盤モデルの選び方・ナレッジベース・エージェント・ガードレール・料金【AIF-C01】",
        featured: true,
      },
      { slug: "aif-rag", title: "RAG（検索拡張生成）とは？ しくみとファインチューニング・継続的な事前トレーニングとの違い" },
      {
        slug: "aif-ai-services",
        title: "AWS の AI サービスの使い分け：Comprehend・Rekognition・Textract・Transcribe・Polly・Lex など（AIF-C01）",
      },
    ],
  },
  {
    examId: "clf",
    items: [
      { slug: "clf-overview", title: "AWS 認定 クラウドプラクティショナー（CLF-C02）とは？ 試験の形式・4つの分野・合格点・受け方", featured: true },
      { slug: "clf-domains", title: "CLF-C02 の出題範囲：4つの分野と配点で問われること" },
      { slug: "clf-passing-score", title: "CLF-C02 の合格点 700 の意味：スケールスコアと採点のしくみ", featured: true },
      { slug: "clf-study-method", title: "AWS 認定 クラウドプラクティショナーの勉強の進め方：対象の人・範囲外のこと・演習の使い方", featured: true },
      { slug: "clf-shared-responsibility", title: "CLF の責任共有モデル：AWS とお客様の分担と、EC2・RDS・Lambda・S3 での違い" },
      { slug: "clf-pricing-support", title: "CLF の料金とサポートプラン：オンデマンド・Savings Plans・スポットと、コスト管理の道具" },
      { slug: "clf-cloudwatch-cloudtrail-config", title: "CLF の CloudWatch・CloudTrail・Config の違い：状態の監視・操作の記録・設定の記録" },
    ],
  },
  {
    examId: "saa",
    items: [
      {
        slug: "saa-overview",
        title: "AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）とは？ 試験の形式・4つの分野・合格点・受け方",
        featured: true,
      },
      {
        slug: "saa-domains",
        title: "SAA-C03 の出題範囲：4つの分野（セキュア・レジリエント・高パフォーマンス・コスト最適化）で問われること",
      },
      { slug: "saa-passing-score", title: "SAA-C03 の合格点 720 の意味：スケールスコアと採点のしくみ", featured: true },
      { slug: "saa-study-method", title: "AWS SAA の勉強の進め方：要件と「最優先の制約」の読み方と、練習から模擬試験への順番", featured: true },
      { slug: "saa-iam-policy", title: "SAA の IAM ポリシーの読み方：JSON の要素・評価の順序（明示的な Deny → Allow → 暗黙的な拒否）・SCP と境界" },
      { slug: "saa-s3-storage-classes", title: "SAA の S3 ストレージクラスの選び方：取り出しの速さ・最小保存期間・Intelligent-Tiering・ライフサイクル" },
      { slug: "saa-rds-multi-az-read-replica", title: "SAA の RDS マルチ AZ とリードレプリカの違い：可用性と読み取りの性能、Aurora レプリカと Aurora Global Database" },
    ],
  },
  {
    // AI Business Strategist（2026-12-03）。記事はまず1本。ほかの記事は別の担当があとで足す（足したら、ここにも足す）
    examId: "aib",
    items: [
      { slug: "aib-overview", title: "AWS 認定 AI Business Strategist（AIB-C01）とは？ 対象の人・試験の形式・4つの分野・合格点", featured: true },
    ],
  },
  {
    examId: "joho1",
    items: [
      { slug: "joho1-overview", title: "共通テスト「情報Ⅰ」とは？ 試験の日程・時間・配点と大問の形", featured: true },
      { slug: "joho1-program-notation", title: "共通テスト「情報Ⅰ」のプログラム表記の読み方：添字は0から？ ÷と％、繰り返しの｜と⎿", featured: true },
      {
        slug: "joho1-data-analysis",
        title: "情報Ⅰ データの活用（第4問型）の頻出テーマ：箱ひげ図・四分位数・散布図と相関係数・回帰直線と残差",
      },
      {
        slug: "joho1-design-network",
        title: "情報Ⅰ 情報デザインとネットワークの頻出テーマ：データ量の計算・圧縮・ユニバーサルデザイン・IPアドレスとDNS・セキュリティ",
      },
      { slug: "joho1-study-plan", title: "共通テスト「情報Ⅰ」の勉強法：試験までの時期ごとの進め方と分野の配分", featured: true },
    ],
  },
  {
    examId: "bio",
    items: [
      { slug: "kyotsu-kiso-overview", title: "共通テスト「生物基礎」とは？ 試験時間・配点・出題の形と分野", featured: true },
      { slug: "kiso-ch1-points", title: "生物基礎 第1章「生物の特徴」の要点：細胞・代謝とATP・酵素・光合成と呼吸" },
      { slug: "graph-experiment-reading", title: "生物基礎のグラフ・実験の問題の読み取り方：軸・対照実験・条件の比べ方", featured: true },
      { slug: "kiso-word-memorize", title: "生物基礎の用語の覚え方：カード・4択・間をあけたくり返し" },
      { slug: "kiso-study-plan", title: "共通テスト 生物基礎の勉強の進め方：用語 → 章別の練習 → 模擬試験", featured: true },
    ],
  },
];

/** 質問1つ（答えは文字だけ。構造化データにもそのまま入る） */
export type FaqItem = { q: string; a: string };

/** よくある質問 */
export const FAQ: readonly FaqItem[] = [
  {
    q: "スタディしけんは無料ですか？",
    a: "すべて無料です。基本情報技術者試験 科目Bは模擬試験の第1〜3回と練習の第1〜5回、情報処理安全確保支援士 科目A-2と AWS 認定（クラウドプラクティショナー・AI プラクティショナー・ソリューションアーキテクト アソシエイト・AI Business Strategist）は模擬試験の第1回と各分野の練習の第1回を、登録しなくても解けます。無料の登録をすると、すべての回が解けて、結果が記録に残ります。中小企業診断士は各科目の練習50問と2026年度の過去問を登録なしで、全問を無料登録後に解けます。共通テスト 情報Ⅰと高校生物は、登録なしですべての問題を解けます。",
  },
  {
    q: "1つのアカウントで、ほかの試験も使えますか？",
    a: "基本情報技術者試験 科目B・情報処理安全確保支援士 科目A-2と AWS 認定の4つ（クラウドプラクティショナー・AI プラクティショナー・ソリューションアーキテクト アソシエイト・AI Business Strategist）は、1つの共通のアカウントで使えます。中小企業診断士も共通アカウントで全問を利用でき、ログイン中の履歴がアカウントに保存されます。連続学習日数も、試験をまたいで1つに数えます。共通テスト 情報Ⅰと高校生物は登録なしで使うサイトで、記録はその端末の中だけに残ります。",
  },
  {
    q: "基本情報と AWS AI は、どちらから勉強するとよいですか？",
    a: "目的によります。プログラムを読む力と IT の基礎を国家試験で示したいなら基本情報技術者試験、AI・生成 AI と AWS のサービスの基礎を確かめたいなら AWS 認定 AI プラクティショナーが向いています。それぞれのサイトの「試験とは？」の記事で、形式と出題範囲をくわしく説明しています。",
  },
  {
    q: "AWS 認定は、どれから受けるとよいですか？",
    a: "はじめての方は、基礎レベルのクラウドプラクティショナーか AI プラクティショナーからがおすすめです。どちらも65問・90分で、受ける順の決まりはありません。AWS で仕組みを設計する力を示したいなら、次にソリューションアーキテクト アソシエイト（65問・130分）に進みます。AI の使い道・戦略・ガバナンスをビジネスの立場で判断する方には、AI Business Strategist（ベータ試験は85問・170分）が向いています。トップの「AWS 認定の4つの比べ方」で違いをまとめています。",
  },
  {
    q: "問題は本番の試験問題ですか？",
    a: "いいえ。すべてこのサイトのオリジナルの問題です。たとえば、基本情報は IPA の公開資料、AWS 認定は AWS の公式ドキュメントで内容を確かめて作っています。",
  },
  {
    q: "スマートフォンでも解けますか？",
    a: "解けます。スマートフォンの幅でも、問題・選択肢・解説が読めるように作っています。本番に近い操作で練習したいときは、パソコンの画面もおすすめです。",
  },
  {
    q: "だれが運営していますか？",
    a: "専門学校で情報処理技術者試験の授業を担当する教員が、個人で運営しています。くわしくは「運営者について」のページをご覧ください。",
  },
];

/**
 * 試験1つ分の記事の段（トップの ArticleShelf に渡す形）に分ける。
 *
 * @param examId 試験の id（EXAMS の id）
 * @returns featured ＝ まず読む記事（3本まで。ARTICLE_LINKS の順）、rest ＝ 残りの記事、total ＝ 全部の本数。記事がなければ total は 0
 */
export function articleShelf(examId: string): { featured: ArticleLink[]; rest: ArticleLink[]; total: number } {
  const items = ARTICLE_LINKS.find((a) => a.examId === examId)?.items ?? [];
  // 3本までにしぼる（featured を付けすぎても、トップが長くならないように。付けすぎはテストでも見つける）
  const featured = items.filter((a) => a.featured).slice(0, 3);
  const rest = items.filter((a) => !featured.includes(a));
  return { featured, rest, total: items.length };
}

/**
 * その分野の中に出す比べる表（COMPARES の順）。
 *
 * @param categoryId 分野の id
 * @returns 比べる表の配列（なければ空）
 */
export function comparesOf(categoryId: string): CompareTable[] {
  return COMPARES.filter((t) => t.category === categoryId);
}
