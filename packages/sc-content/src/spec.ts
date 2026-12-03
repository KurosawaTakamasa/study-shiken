/*
  ================================================================
  情報処理安全確保支援士（SC）の試験の設定：科目・分野・選択肢の記号
  ================================================================
  計画は docs/spec/15-sc.md（開発者の決定は1章、試験の形は2章、分析の結果は3章）。

  ■ なぜ cert-core（AWS 認定の設定）に入れず、ここに置くのか
    cert-core は、公開中の AWS 認定のサイト（CLF・SAA）が使っています。SC は、選択肢の記号（ア〜エ・ア〜ク）・
    科目が3つ（A-1・A-2・B）・科目B の「長文に設問が3つ」という形など、AWS と違うところが多くあります。
    いきなり cert-core を変えると、公開中のサイトの動きを変えてしまうおそれがあるので、
    問題を作る準備（SC-1）では、SC の設定と型をこのパッケージに置きます。
    画面・採点に組み込む作業（SC-4）で、cert-core に移すか、cert-core を広げるかを決めます。

  ■ 値の出どころ
    - 新制度（2027年度〜）の科目の時間・問題数 … IPA「情報処理技術者試験及び情報処理安全確保支援士試験の見直しの検討状況について」
      （2026-03-31 公表。2026-12-03 に確認。docs/research/sc/official-facts.md 1章）
    - 科目A-2 の分野と重み … 過去問 13回・325問の分類（docs/research/sc/am2-all.csv）の割合を丸めたもの（15-sc.md 3-2）
    - 科目B の題材 … 午後 60問の分析（docs/research/sc/pm-analysis.md）で増えている題材（15-sc.md 3-4）

  画面にも DB にも触れない、ただのデータと関数なので、スクリプト・テスト・画面のどこからでも読めます。
*/

/** 科目（a1 ＝ 科目A-1〈旧 午前Ⅰ〉、a2 ＝ 科目A-2〈旧 午前Ⅱ〉、b ＝ 科目B〈旧 午後〉） */
export const SUBJECTS = ["a1", "a2", "b"] as const;
/** 科目の型 */
export type Subject = (typeof SUBJECTS)[number];

/** 分野1つ分の情報 */
export type ScDomain = {
  id: number;
  name: string;
  /** 模擬試験・練習を組むときの割合（%）。分野の合計は 100 */
  weight: number;
};

/** 科目1つ分の設定 */
export type SubjectSpec = {
  id: Subject;
  /** 画面に出す名前（新制度の名前と、旧の名前を並べる。受験者は両方の名前で調べるため） */
  name: string;
  /** 模擬試験の問題数と時間（分）。新制度の値 */
  mock: { total: number; minutes: number };
  /** 分野（科目B は「題材」）。番号は 1 から続けて付ける */
  domains: readonly ScDomain[];
};

/** 科目A-2（旧 午前Ⅱ）：25問・35分（新制度）。今の制度は 40分 */
export const A2: SubjectSpec = {
  id: "a2",
  name: "科目A-2（旧 午前Ⅱ）",
  mock: { total: 25, minutes: 35 },
  domains: [
    { id: 1, name: "暗号・認証・PKI", weight: 22 },
    { id: 2, name: "攻撃手法・マルウェア", weight: 14 },
    { id: 3, name: "ネットワークセキュリティ", weight: 13 },
    { id: 4, name: "Web・セキュア開発", weight: 8 },
    { id: 5, name: "セキュリティ管理・規格・法規・インシデント対応", weight: 12 },
    { id: 6, name: "ネットワーク", weight: 11 },
    { id: 7, name: "データベース・開発・サービスマネジメント・システム監査", weight: 20 },
  ],
};

/** 科目B（旧 午後）：12問・120分（新制度。1問1答 8問＋1問3答 4問） */
export const B: SubjectSpec = {
  id: "b",
  name: "科目B（旧 午後）",
  mock: { total: 12, minutes: 120 },
  domains: [
    { id: 1, name: "Webアプリ・セキュア開発", weight: 30 },
    { id: 2, name: "ネットワーク・メール・DNS", weight: 15 },
    { id: 3, name: "認証・認可・暗号", weight: 15 },
    { id: 4, name: "脆弱性管理・リスク評価・セキュリティ管理", weight: 15 },
    { id: 5, name: "サプライチェーン・クラウド・委託先", weight: 10 },
    { id: 6, name: "インシデント対応・ログ分析・フォレンジック", weight: 15 },
  ],
};

/** 科目B の模擬試験1回の中身（新制度のサンプル問題の注記による予定の構成） */
export const B_MOCK_LAYOUT = { single: 8, set: 4 } as const;

/** 科目 → 設定（科目A-1 は後回し〈開発者の決定 Q3〉なので、まだ持たない） */
export const SUBJECT_SPECS: Readonly<Partial<Record<Subject, SubjectSpec>>> = { a2: A2, b: B };

/**
 * 選択肢の記号（IPA の試験と同じ「ア イ ウ エ オ カ キ ク」）。
 * 科目A は四肢択一（ア〜エ）、科目B は組合せを選ぶ問題で8つ（ア〜ク）まで使う（新制度のサンプル問題）。
 */
export const KANA_LABELS = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク"] as const;
/** 選択肢の記号の型 */
export type KanaLabel = (typeof KANA_LABELS)[number];

/** 科目B の選択肢の数の範囲（4〜8。新制度のサンプル問題は8つ） */
export const B_CHOICES = { min: 4, max: 8 } as const;

/** 難易度（basic ＝ 用語・仕組みを1つ問う、advanced ＝ 場面から判断する・対比する・計算する） */
export const SC_LEVELS = ["basic", "advanced"] as const;
/** 難易度の型 */
export type ScLevel = (typeof SC_LEVELS)[number];

/**
 * 設定に、おかしなところがないか確かめる（単体テストで使う）。
 * 重みの合計が 100 でないと、模擬試験の問題数の割り振りがずれるため。
 *
 * @param spec 科目の設定
 * @returns 見つかった問題点の文の並び（なければ空）
 */
export function checkSubjectSpec(spec: SubjectSpec): string[] {
  const errors: string[] = [];
  const weight = spec.domains.reduce((s, d) => s + d.weight, 0);
  if (weight !== 100) errors.push(`${spec.id}：重みの合計が ${weight}% です（100% のはず）`);
  spec.domains.forEach((d, i) => {
    if (d.id !== i + 1) errors.push(`${spec.id}：分野の番号は 1 から続けて付けてください（${i + 1} 番めが ${d.id}）`);
  });
  return errors;
}
