/*
  ================================================================
  試験の設定（ExamSpec）：AWS 認定 クラウドプラクティショナー（CLF-C02）と
  ソリューションアーキテクト アソシエイト（SAA-C03）
  ================================================================
  AWS AI のロジック（packages/aif-core）は、分野が1〜5・時間が90分・ID の頭が「aif-」と、
  1つの試験の値をコードの中に直接書いていました（決め打ち）。CLF・SAA は分野が4つ、SAA は130分なので、
  そのままでは使えません（docs/spec/13-aws-clf-saa.md 4-1）。

  そこで cert-core では、試験ごとに違う値をこの「設定」1つにまとめ、採点・回の組み方・集計などの関数は、
  設定を引数で受け取ります。こうすると、
    - CLF と SAA で同じ関数を使える（直すときは1か所）
    - このあと試験を足すとき（G検定など、同じ択一・複数選択の形）は、設定を足すだけでよい
  という良さがあります。

  ■ 値の出どころ（2026-12-01 に AWS の公式の日本語の試験ガイドで確かめた。13-aws-clf-saa.md 2-2・2-3・2-5）
    - 分野の名前と配点 … 試験ガイドの「試験内容の概要」（コンテンツ分野 1〜4 と「採点対象コンテンツの ◯%」）
    - 問題数 … 本番は65問（採点される50問＋採点されない15問。どれが採点外かは分からない）。
                このサイトは65問を出し、すべてを採点する（どれが採点外かを決める根拠がないため。2-2）
    - 時間 … CLF 90分・SAA 130分（認定のページ）
    - 合格の目安 … 本番は 100〜1,000 の換算スコアで CLF 700・SAA 720。換算のしかたは公開されていないので、
                   このサイトは換算せず、正答率で「このサイトの目安：CLF 70%・SAA 72%」と出す（開発者の決定 Q8）
  ■ 開発者の決定（2026-12-01）
    - 模擬試験は各試験3回＋分野別の練習。設定に模擬試験の回数の上限を持たせる（Q7）
    - 難易度は2段（basic・advanced）。CLF は 60:40、SAA は 35:65（5-3）
    - ゲストが解けるのは、模擬試験の第1回と、分野別の練習の各分野の第1回（AWS AI と同じ。3-2）

  ■ 情報処理安全確保支援士（SC。2026-12-05 に足した。docs/spec/15-sc.md 9章）
    AWS 以外で初めての試験です。AWS と違うところを、設定の項目で持つようにしました（AWS の3つの試験の値は今までと同じ）。
      - labels        … 選択肢の記号（AWS は A〜E、SC は ア〜エ）。画面の表示・採点の答えの記号・保存する答えに使う
      - codeLangs     … 問題・解説のコードに使ってよい言語（SC は Java・ログ・設定なども読ませる）
      - questionIdPattern … 問題の ID の形（SC は sc-a2-0001・過去問の sc-r07a-01 の形）
      - contentFormat … 問題のファイルの形（SC は packages/sc-content の形。回を組むときに sc-format.ts で直す）
      - passNote      … 結果の画面に出す「本番の合格点」の説明（AWS は 1,000点中の換算スコアの説明）

  ■ G検定（gk。2026-12-12 に足した。docs/spec/21-g-kentei.md）
    問題のファイルの形・記号（A〜D）は AWS 認定と同じです。違うのは「本番の合格点が公開されていない」ことで、
    換算スコア（scaledPassScore）を持たず、passNote でそのことを出します。

  ■ Python 3 エンジニア認定実践試験（pyj。2026-12-15 に足した。docs/spec/22-python-jissen.md）
    ファイルの形・記号（A〜D）は G検定と同じです。違うのは2つです。
      - 分野ごとの問題数が公式に決まっている（主教材の章ごと。合計 40問）。weight には「問題数 × 2.5」の
        割合（2.5% きざみ）を入れ、模擬試験の分野ごとの数が公式の数とぴったり同じになるようにする
      - 合格ライン 70% が公式に公開されている（passNote でそのことを出す）

  ■ AWS 認定 デベロッパー アソシエイト（dva。2026-12-21 に足した。docs/spec/25-aws-dva.md）
    SAA と同じアソシエイトの試験で、問題数・時間・合格スコア（65問・130分・720）も同じです。
    違うのは分野（開発・セキュリティ・テストとデプロイ・トラブルシューティングと最適化）と配点だけなので、
    ほかの値（模擬試験は3回・難易度 35:65・複数選択は2つまで）は SAA にならいます。

  画面にも DB にも触れない純粋なデータと関数なので、ブラウザ・Lambda・スクリプトのどこからでも読めます。
*/

import { CODE_LANGS, KANA_LABELS, LABELS, SC_CODE_LANGS, type CodeLang, type Label } from "./types";

/** 試験の ID（URL・DB の exam の項目・問題の ID の頭に使う） */
export const EXAM_IDS = ["clf", "saa", "aib", "sc", "gk", "pyj", "dva"] as const;
/**
 * 試験の ID の型（"clf" | "saa" | "aib" | "sc" | "gk" | "pyj" | "dva"）。
 * sc ＝ 情報処理安全確保支援士〈2026-12-05〉、gk ＝ G検定〈2026-12-12〉、pyj ＝ Python 3 エンジニア認定実践試験〈2026-12-15〉、
 * dva ＝ AWS 認定 デベロッパー アソシエイト〈2026-12-21〉
 */
export type ExamId = (typeof EXAM_IDS)[number];

/** 分野の番号（1 から。試験ごとに数が違うので、ただの数にして、設定で確かめる） */
export type DomainId = number;

/** 難易度（body の level。5-3） */
export const LEVELS = ["basic", "advanced"] as const;
/** 難易度の型（basic ＝ 基本：名前と役割・頻出の対比、advanced ＝ 本番：状況と制約から選ぶ・読み取り） */
export type Level = (typeof LEVELS)[number];

/**
 * 回の種類（模擬試験・分野別の練習・応用問題）。
 * applied（応用問題）は 2026-12-09 に足した。本番に近い長文の事例問題だけを、分野ごとに少ない数で出す回
 * （docs/spec/16-aws-aib.md 6章）。試験の設定に applied がある試験（今は AIB だけ）にだけ作られる。
 */
export type SetMode = "mock" | "practice" | "applied";

/** 分野1つ分の情報 */
export type Domain = {
  id: DomainId;
  name: string; //   画面に出す名前（公式の日本語の試験ガイドの名前）
  weight: number; // 採点される問題に占める割合（%）
};

/** 1つの試験の設定 */
export type ExamSpec = {
  id: ExamId;
  /** 試験コード（画面・記事に出す） */
  code: string;
  /** 試験の正式な名前 */
  name: string;
  /** サイトの名前（13-aws-clf-saa.md 1章 Q2） */
  siteName: string;
  /**
   * 問題の ID と回の ID の頭（"clf" なら問題は clf-0001、回は clf-mock-01・clf-p1-01）。
   * 試験の ID と同じ値だが、「ID の形」を決める値であることが分かるように別の名前で持つ。
   */
  idPrefix: string;
  /** 分野（番号の順。番号は 1 から続けて付ける） */
  domains: readonly Domain[];
  /** 模擬試験：問題数・時間（分）・回の数の上限 */
  mock: { total: number; minutes: number; maxSets: number };
  /** 分野別の練習：1回の問題数（時間の制限なし） */
  practice: { total: number };
  /**
   * 応用問題：1回の問題数（時間の制限なし）。この項目がない試験には、応用問題の回を作らない。
   * 長文なので、分野別の練習（10問）より少ない数にする。
   */
  applied?: { total: number };
  /** 合格の目安（正答率 %。「このサイトの目安」として出す。本番の合格点ではない） */
  passRate: number;
  /** 難易度の割合（%。合計 100）。模擬試験・練習の各回をこの割合に近づけて組む */
  levelMix: Record<Level, number>;
  /** ゲスト（ログインしない人）が解ける回の数（種類ごと。練習と応用問題は分野ごとにこの数） */
  guestSetLimit: Record<SetMode, number>;
  /** 複数選択で選ぶ数の上限（このサイトは「2つ選ぶ」まで。2-2）。複数選択のない試験（SC）は 1 */
  maxAnswerCount: number;
  /** 選択肢の記号（並び順に付ける。AWS は A〜E、SC は ア〜エ）。選択肢の数の上限もこの長さ */
  labels: readonly Label[];
  /** 問題文・解説のコードに使ってよい言語 */
  codeLangs: readonly CodeLang[];
  /**
   * 問題の ID の形（正規表現の文字。省略すると「<idPrefix>-0001」の形）。
   * 文字で持つのは、この設定をブラウザの部品にも読ませるため（ただのデータにしておく）。
   */
  questionIdPattern?: string;
  /** 問題のファイルの形。省略すると AWS 認定の形。"sc" は packages/sc-content の形（sc-format.ts で直して読む） */
  contentFormat?: "sc";
  /**
   * 結果の画面の「合格の目安」の後ろに出す、本番の合格点の説明（省略すると AWS の換算スコアの説明）。
   * 本番の合格点と、このサイトの目安を取りちがえないように出す文。
   */
  passNote?: string;
  /**
   * 本番の合格スコア（100〜1,000 の換算スコア。AWS 認定だけ。SC のように換算スコアでない試験は持たない）。
   * 2026-12-06 に足した（docs/spec/20-glossary-badge-gauge.md の H-1）。
   * それまでは画面で「目安の正答率 × 10」（70% → 700）と計算していたが、合格スコアと目安の正答率は別のもので、
   * たまたま数字が合っていただけだった。値を別に持って、試験ガイドの数字をそのまま出す。
   * ※ 換算スコア ＝ 問題の難しさの違いをならすために、正解の数から換算した点数。換算の方法は公開されていない。
   */
  scaledPassScore?: number;
};

/** 合格の目安に添える言葉（本番の合格点と取りちがえないように、必ず一緒に出す） */
export const PASS_RATE_NOTE = "このサイトの目安";

/** AWS 認定 クラウドプラクティショナー（CLF-C02） */
export const CLF: ExamSpec = {
  id: "clf",
  code: "CLF-C02",
  name: "AWS Certified Cloud Practitioner",
  siteName: "AWS クラウドプラクティショナー模試",
  idPrefix: "clf",
  domains: [
    { id: 1, name: "クラウドのコンセプト", weight: 24 },
    { id: 2, name: "セキュリティとコンプライアンス", weight: 30 },
    { id: 3, name: "クラウドテクノロジーとサービス", weight: 34 },
    { id: 4, name: "請求、料金、サポート", weight: 12 },
  ],
  mock: { total: 65, minutes: 90, maxSets: 3 },
  practice: { total: 10 },
  passRate: 70,
  // 試験ガイドの「試験の結果」：100〜1,000 の換算スコアで、合格スコアは 700（2026-12-06 に確かめた）
  scaledPassScore: 700,
  levelMix: { basic: 60, advanced: 40 },
  guestSetLimit: { mock: 1, practice: 1, applied: 1 },
  maxAnswerCount: 2,
  labels: LABELS,
  codeLangs: CODE_LANGS,
};

/** AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03） */
export const SAA: ExamSpec = {
  id: "saa",
  code: "SAA-C03",
  name: "AWS Certified Solutions Architect - Associate",
  siteName: "AWS ソリューションアーキテクト アソシエイト模試",
  idPrefix: "saa",
  domains: [
    { id: 1, name: "セキュアなアーキテクチャの設計", weight: 30 },
    { id: 2, name: "レジリエントなアーキテクチャの設計", weight: 26 },
    { id: 3, name: "高パフォーマンスなアーキテクチャの設計", weight: 24 },
    { id: 4, name: "コストを最適化したアーキテクチャの設計", weight: 20 },
  ],
  mock: { total: 65, minutes: 130, maxSets: 3 },
  practice: { total: 10 },
  passRate: 72,
  // 試験ガイドの「試験の結果」：合格スコアは 720（基礎レベルの CLF・AIF の 700 と違う。2026-12-06 に確かめた）
  scaledPassScore: 720,
  levelMix: { basic: 35, advanced: 65 },
  guestSetLimit: { mock: 1, practice: 1, applied: 1 },
  maxAnswerCount: 2,
  labels: LABELS,
  codeLangs: CODE_LANGS,
};

/**
 * AWS 認定 AI Business Strategist（AIB-C01。2026-12-03 に追加。docs/spec/16-aws-aib.md）
 *
 * 値の出どころ（2026-12-03 に公式の認定のページと試験ガイドで確かめた。docs/research/aws-aib/official-facts.md）
 *   - 分野と配点 … 試験ガイドの4分野（24・28・24・24%）
 *   - 問題数・時間 … ベータ試験の 85問・170分（2026-12-03 の時点でベータ中。標準版の値は未発表なので、発表されたら直す）
 *     開発者の決定（2026-12-03）：標準版が出たら、時間を試験ガイドの 130分に変える（16-aws-aib.md 2章 A）
 *   - 合格の目安 … 本番は 100〜1,000 の換算スコアで 700。換算のしかたは公開されていないので、正答率 70% を目安にする（CLF と同じ考え）
 * 開発者の判断を待たずに決めたこと（16-aws-aib.md の要確認事項に書いた）
 *   - 模擬試験は2回（85問×2 ＝ 170問を重ねずに使うため。問題が増えたら3回に）
 *   - 難易度は basic 30%・advanced 70%（公式のサンプル問題は、ほぼすべて場面から判断する形のため）
 *   - 応用問題は1回5問（2026-12-09。長文の事例問題なので、1回を短くする。16-aws-aib.md 6-1）
 */
export const AIB: ExamSpec = {
  id: "aib",
  code: "AIB-C01",
  name: "AWS Certified AI Business Strategist",
  siteName: "AWS AI ビジネスストラテジスト模試",
  idPrefix: "aib",
  domains: [
    { id: 1, name: "AI の基礎とリテラシー", weight: 24 },
    { id: 2, name: "AI 戦略とビジネス価値の創造", weight: 28 },
    { id: 3, name: "AI ガバナンスと責任ある AI リーダーシップ", weight: 24 },
    { id: 4, name: "ビジネス準備状況、リーダーシップ、AI トランスフォーメーション", weight: 24 },
  ],
  mock: { total: 85, minutes: 170, maxSets: 2 },
  practice: { total: 10 },
  applied: { total: 5 },
  passRate: 70,
  // 試験ガイドの「試験の結果」：合格スコアは 700（2026-12-06 に確かめた）
  scaledPassScore: 700,
  levelMix: { basic: 30, advanced: 70 },
  guestSetLimit: { mock: 1, practice: 1, applied: 1 },
  maxAnswerCount: 2,
  labels: LABELS,
  codeLangs: CODE_LANGS,
};

/**
 * 情報処理安全確保支援士試験 科目A-2（SC。2026-12-05 に追加。docs/spec/15-sc.md）
 *
 * 値の出どころ
 *   - 分野と重み … packages/sc-content/src/spec.ts の科目A-2 の7分野（過去問 13回・325問の分類の割合を丸めたもの。15-sc.md 3-2）。
 *                  cert-core から sc-content は読めない（sc-content が cert-core を読んでいるので、読み合いになる）ため写しを置き、
 *                  同じ値かどうかは sc-content の単体テスト（spec.test.ts）で確かめる
 *   - 問題数・時間 … 新制度（2027年度〜）の科目A-2：25問・35分（IPA 2026-03-31 公表。docs/research/sc/official-facts.md 1章）
 *   - 合格の目安 … 本番の科目A群（A-1・A-2）は、100点満点で60点以上が基準点（試験要綱 Ver.5.6。official-facts.md 2章）。
 *                  このサイトは正答率 60% を目安にする（開発者の指示 2026-12-05）
 *   - 模擬試験は最大4回・難易度は basic 40%・advanced 60%・ゲストは第1回（開発者の指示 2026-12-05。15-sc.md 5-1・9-1）
 *   - 選択肢の記号は ア〜エ（四肢択一。複数選択はない）
 */
export const SC: ExamSpec = {
  id: "sc",
  code: "科目A-2",
  name: "情報処理安全確保支援士試験",
  siteName: "情報処理安全確保支援士 模試",
  idPrefix: "sc",
  domains: [
    { id: 1, name: "暗号・認証・PKI", weight: 22 },
    { id: 2, name: "攻撃手法・マルウェア", weight: 14 },
    { id: 3, name: "ネットワークセキュリティ", weight: 13 },
    { id: 4, name: "Web・セキュア開発", weight: 8 },
    { id: 5, name: "セキュリティ管理・規格・法規・インシデント対応", weight: 12 },
    { id: 6, name: "ネットワーク", weight: 11 },
    { id: 7, name: "データベース・開発・サービスマネジメント・システム監査", weight: 20 },
  ],
  mock: { total: 25, minutes: 35, maxSets: 4 },
  practice: { total: 10 },
  passRate: 60,
  levelMix: { basic: 40, advanced: 60 },
  guestSetLimit: { mock: 1, practice: 1, applied: 1 },
  maxAnswerCount: 1,
  labels: KANA_LABELS.slice(0, 4),
  codeLangs: SC_CODE_LANGS,
  // 自作の問題 sc-a2-0001、IPA の過去問 sc-r07a-01（年度・期の記号＋問番号2けた。15-sc.md 5-4）
  questionIdPattern: "^sc-(a2-\\d{4}|[hr]\\d{2}[a-z]-\\d{2})$",
  contentFormat: "sc",
  passNote: "本番の科目A-2 は、100点満点で60点以上が基準点です。",
};

/**
 * G検定（JDLA Deep Learning for GENERAL。2026-12-12 に追加。docs/spec/21-g-kentei.md）
 *
 * 値の出どころ（2026-12-12 に JDLA の公式のページとシラバスで確かめた。21-g-kentei.md 1章・docs/research/g-kentei/syllabus.md）
 *   - 分野 … シラバス（G2024#6～）の10の大項目。名前は公式のまま
 *   - 重み … **公式の配点・出題の割合は公開されていない**。このサイトの判断で、例題の分け方と、
 *            シラバスの中項目の数・キーワードの数から決めた（21-g-kentei.md 3-1）。画面・記事で公式の割合のように書かない
 *   - 問題数・時間 … オンライン試験の 145問程度・100分（開発者の決定 Q4。会場の試験は 120分）
 *   - 合格の目安 … **本番の合格基準は公開されていない**。このサイトの目安として正答率 70% を出し、
 *                  passNote で「本番の合格基準は公開されていない」と必ず添える。換算スコアの試験ではないので scaledPassScore は持たない
 * 開発者の決定（2026-12-12、8章 Q1〜Q8 は「すべておすすめ」）
 *   - 模擬試験は2回（145問×2 ＝ 290問を重ねずに使う）・難易度は basic 50%・advanced 50%
 *   - 選択肢は A〜D の4つから1つ（公式の例題がすべてこの形。複数選択はない）
 */
export const GK: ExamSpec = {
  id: "gk",
  code: "G検定",
  name: "JDLA Deep Learning for GENERAL",
  siteName: "G検定 模試",
  idPrefix: "gk",
  domains: [
    { id: 1, name: "人工知能とは", weight: 6 },
    { id: 2, name: "人工知能をめぐる動向", weight: 8 },
    { id: 3, name: "機械学習の概要", weight: 11 },
    { id: 4, name: "ディープラーニングの概要", weight: 10 },
    { id: 5, name: "ディープラーニングの要素技術", weight: 15 },
    { id: 6, name: "ディープラーニングの応用例", weight: 17 },
    { id: 7, name: "AIの社会実装に向けて", weight: 5 },
    { id: 8, name: "AIに必要な数理・統計知識", weight: 7 },
    { id: 9, name: "AIに関する法律と契約", weight: 10 },
    { id: 10, name: "AI倫理・AIガバナンス", weight: 11 },
  ],
  mock: { total: 145, minutes: 100, maxSets: 2 },
  practice: { total: 10 },
  passRate: 70,
  levelMix: { basic: 50, advanced: 50 },
  guestSetLimit: { mock: 1, practice: 1, applied: 1 },
  maxAnswerCount: 1,
  // 4択（A〜D）だけ。LABELS の5つめ（E）は複数選択のときだけ使う記号なので外す
  labels: LABELS.slice(0, 4),
  codeLangs: CODE_LANGS,
  passNote: "G検定の本番の合格基準は公開されていません",
};

/**
 * Python 3 エンジニア認定実践試験（2026-12-15 に追加。docs/spec/22-python-jissen.md）
 *
 * 値の出どころ（2026-12-15 に一般社団法人Pythonエンジニア育成推進協会の試験のページで確かめた。
 * docs/research/python-jissen/official-facts.md）
 *   - 分野 … 主教材『改訂新版 Python実践レシピ』の章のうち、問題数が 1問以上の 15章（2026-12-01 からの出題範囲）。
 *            0問の章（7・12・15・19章）は分野に入れない（模擬試験にも練習にも出ないため）。
 *            そのため、分野の番号と主教材の章の番号は 7章から後でずれる（対応は pyj-syllabus.ts の chapter）
 *   - 重み … 公式の章ごとの問題数 × 2.5（40問 → 100%）。2.5% きざみの小数になるが、
 *            .5 は2進数で正確に表せるので、合計はちょうど 100 になる。最大剰余法（exam-plan.ts）で 40問に割ると、
 *            公式の問題数とぴったり同じになる（exam-spec.test.ts で確かめる）
 *   - 問題数・時間 … 40問・75分
 *   - 合格 … 正答率 70%（公式に公開されている。1000点中 700点）。換算スコアの試験ではないので scaledPassScore は持たない
 * 開発者の決定（2026-12-15、8章 Q1〜Q8 は「すべておすすめ」）
 *   - 模擬試験は4回（40問×4 ＝ 160問を重ねずに使う）・難易度は basic 50%・advanced 50%
 *   - 選択肢は A〜D の4つから1つ（公式の例題がすべてこの形）。コードは Python（問題のコード・解説のコード）と、出力を見せる text
 */
export const PYJ: ExamSpec = {
  id: "pyj",
  code: "Python 3 実践試験",
  name: "Python 3 エンジニア認定実践試験",
  siteName: "Python 3 実践試験 模試",
  idPrefix: "pyj",
  domains: [
    { id: 1, name: "Pythonの環境", weight: 2.5 },
    { id: 2, name: "コーディング規約", weight: 5 },
    { id: 3, name: "Pythonの言語仕様", weight: 17.5 },
    { id: 4, name: "Pythonのクラス", weight: 7.5 },
    { id: 5, name: "型ヒント", weight: 5 },
    { id: 6, name: "テキストの処理", weight: 10 },
    { id: 7, name: "日付と時刻の処理", weight: 5 },
    { id: 8, name: "データ型とアルゴリズム", weight: 12.5 },
    { id: 9, name: "汎用OS・ランタイムサービス", weight: 5 },
    { id: 10, name: "ファイルとディレクトリへのアクセス", weight: 5 },
    { id: 11, name: "特定のデータフォーマットを扱う", weight: 5 },
    { id: 12, name: "インターネット上のデータを扱う", weight: 5 },
    { id: 13, name: "テスト", weight: 7.5 },
    { id: 14, name: "デバッグ", weight: 5 },
    { id: 15, name: "暗号関連", weight: 2.5 },
  ],
  mock: { total: 40, minutes: 75, maxSets: 4 },
  practice: { total: 10 },
  passRate: 70,
  levelMix: { basic: 50, advanced: 50 },
  guestSetLimit: { mock: 1, practice: 1, applied: 1 },
  maxAnswerCount: 1,
  labels: LABELS.slice(0, 4),
  codeLangs: ["python", "text"],
  passNote: "本番の合格ラインは正答率 70%（1000点中 700点）で、このサイトの目安と同じです",
};

/**
 * AWS 認定 デベロッパー アソシエイト（DVA-C03。2026-12-21 に追加。docs/spec/25-aws-dva.md）
 *
 * 値の出どころ（2026-12-21 に AWS の公式の日本語の試験ガイド〈developer-associate-03〉と認定のページで確かめた）
 *   - 版 … DVA-C03（2026-12-01 から。前の DVA-C02 は 2026-11-30 で終わった）
 *   - 分野と配点 … 試験ガイドの「試験内容の概要」の4分野（30・26・22・22%）。名前は日本語の試験ガイドのまま
 *   - 問題数・時間 … 65問（採点される50問＋採点されない15問）・130分（SAA と同じ。65問すべてを採点する考え方も同じ）
 *   - 合格 … 100〜1,000 の換算スコアで 720。換算のしかたは公開されていないので、このサイトの目安は正答率 72%（SAA と同じ考え）
 * SAA にならったこと（開発者の依頼「SAA と同じ作りで」。決めたことは 25-aws-dva.md 1章）
 *   - 模擬試験は3回まで・難易度は basic 35%・advanced 65%・ゲストは第1回・複数選択は「2つ選ぶ」まで
 */
export const DVA: ExamSpec = {
  id: "dva",
  code: "DVA-C03",
  name: "AWS Certified Developer - Associate",
  siteName: "AWS デベロッパー アソシエイト模試",
  idPrefix: "dva",
  domains: [
    { id: 1, name: "AWS のサービスによる開発", weight: 30 },
    { id: 2, name: "セキュリティ", weight: 26 },
    { id: 3, name: "テストとデプロイ", weight: 22 },
    { id: 4, name: "トラブルシューティングと最適化", weight: 22 },
  ],
  mock: { total: 65, minutes: 130, maxSets: 3 },
  practice: { total: 10 },
  passRate: 72,
  // 試験ガイドの「試験の結果」：合格スコアは 720（2026-12-21 に確かめた）
  scaledPassScore: 720,
  levelMix: { basic: 35, advanced: 65 },
  guestSetLimit: { mock: 1, practice: 1, applied: 1 },
  maxAnswerCount: 2,
  labels: LABELS,
  codeLangs: CODE_LANGS,
};

/** 試験の ID → 設定 */
export const EXAM_SPECS: Readonly<Record<ExamId, ExamSpec>> = { clf: CLF, saa: SAA, aib: AIB, sc: SC, gk: GK, pyj: PYJ, dva: DVA };

/**
 * 届いた値を試験の ID として読む。
 * Lambda の引数や URL から届いた値は、だれでも書き換えられるので、知っている ID だけを受け付ける
 * （知らない試験の問題ファイルを読もうとしたり、別の試験の記録と混ざったりしないようにするため）。
 *
 * @param value 届いた値
 * @returns 試験の ID。知らない値なら null
 */
export function parseExamId(value: unknown): ExamId | null {
  return typeof value === "string" && (EXAM_IDS as readonly string[]).includes(value) ? (value as ExamId) : null;
}

/**
 * 試験の ID から設定を返す。
 *
 * @param id 試験の ID（parseExamId で確かめたもの）
 * @returns 試験の設定
 */
export function getExamSpec(id: ExamId): ExamSpec {
  return EXAM_SPECS[id];
}

/**
 * 問題の ID の形の正規表現を返す（回を組むときに、ID が決まりどおりかを確かめるのに使う）。
 *
 * @param spec 試験の設定
 * @returns 正規表現（questionIdPattern があればそれ、なければ「<idPrefix>-0001」の形）
 */
export function questionIdRegex(spec: ExamSpec): RegExp {
  return new RegExp(spec.questionIdPattern ?? `^${spec.idPrefix}-\\d{4}$`);
}

/**
 * 分野の番号から名前を返す。
 *
 * @param spec 試験の設定
 * @param id 分野の番号
 * @returns 分野の名前（知らない番号なら「分野◯」）
 */
export function domainName(spec: ExamSpec, id: number): string {
  return spec.domains.find((d) => d.id === id)?.name ?? `分野${id}`;
}

/**
 * 文字列などから分野の番号を読む（URL や画面から届いた値は信用せず、ここで確かめる）。
 *
 * @param spec 試験の設定
 * @param value 届いた値
 * @returns その試験にある分野の番号なら番号、それ以外は null
 */
export function parseDomain(spec: ExamSpec, value: unknown): DomainId | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && value.trim() === "") return null; // Number("") は 0 になるので先に断る
  const n = Number(value);
  return spec.domains.some((d) => d.id === n) ? n : null;
}

/**
 * 設定そのものに、おかしなところがないか確かめる（単体テストで使う）。
 * 配点の合計が 100 でないと、模擬試験の問題数の割り振り（exam-plan.ts の domainCounts）がずれるため、
 * 設定を足したり直したりしたときに、ここで気づけるようにする。
 *
 * @param spec 試験の設定
 * @returns 見つかった問題点の文の並び（なければ空）
 */
export function checkExamSpec(spec: ExamSpec): string[] {
  const errors: string[] = [];
  const weight = spec.domains.reduce((s, d) => s + d.weight, 0);
  if (weight !== 100) errors.push(`${spec.id}：配点の合計が ${weight}% です（100% のはず）`);
  spec.domains.forEach((d, i) => {
    if (d.id !== i + 1) errors.push(`${spec.id}：分野の番号は 1 から続けて付けてください（${i + 1} 番めが ${d.id}）`);
  });
  const mix = spec.levelMix.basic + spec.levelMix.advanced;
  if (mix !== 100) errors.push(`${spec.id}：難易度の割合の合計が ${mix}% です（100% のはず）`);
  if (spec.idPrefix !== spec.id) errors.push(`${spec.id}：ID の頭（${spec.idPrefix}）が試験の ID と違います`);
  if (spec.mock.maxSets < 1) errors.push(`${spec.id}：模擬試験の回数の上限は 1 以上にしてください`);
  if (spec.passRate <= 0 || spec.passRate > 100) errors.push(`${spec.id}：合格の目安は 1〜100% にしてください`);
  /*
    本番の合格点の説明は、どの試験にも必ず要る（結果の画面で、このサイトの目安と取りちがえないように出すため）。
    passNote（説明の文）がない試験は、AWS の換算スコアの説明を出すので、合格スコア（scaledPassScore）を必ず持つ。
    G検定（2026-12-12）は AWS と同じファイルの形でも換算スコアの試験ではないので、passNote を持ち、scaledPassScore は持たない。
  */
  const score = spec.scaledPassScore;
  const scoreOk = score !== undefined && score >= 100 && score <= 1000;
  if (spec.passNote === undefined && !scoreOk) {
    errors.push(`${spec.id}：本番の合格スコア（scaledPassScore）を 100〜1,000 で書くか、合格点の説明（passNote）を書いてください`);
  } else if (score !== undefined && !scoreOk) {
    errors.push(`${spec.id}：本番の合格スコア（scaledPassScore）は 100〜1,000 で書いてください`);
  }
  // 記号が2つ未満・重なりがあると、採点で選択肢を区別できないため
  if (spec.labels.length < 2 || new Set(spec.labels).size !== spec.labels.length) errors.push(`${spec.id}：記号は重ならない2つ以上にしてください`);
  if (spec.maxAnswerCount < 1 || spec.maxAnswerCount >= spec.labels.length) errors.push(`${spec.id}：maxAnswerCount は 1〜記号の数より少ない数にしてください`);
  return errors;
}
