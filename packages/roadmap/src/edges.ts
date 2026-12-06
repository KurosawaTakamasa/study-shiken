/*
  ================================================================
  試験の地図の「線」：試験から試験への道（Edge）
  ================================================================
  「この試験の次に、どの試験へ進むとよいか」を、試験の id の組で持ちます（docs/spec/17-growth.md 5-2。G-2）。
  recommend.ts の recommendNext が、ここから「次の試験」を選びます。

  ■ 道の種類（kind）
    step-up … 一段上の試験へ進む道（向きがある。from を終えたら to へ）。結果の画面で「目安に届いた」ときに先に出す。
    related … 範囲が重なる、となりの試験（向きはない。from と to を入れかえても同じ意味として扱う）。

  ■ reason（理由）の書き方
    画面に「なぜこの試験をすすめるか」として出す1文です。やさしい日本語で、事実（試験の範囲の重なり・公式の区分）だけを書きます。
    「受かりやすい」「すぐ取れる」のような、確かめられない言い方はしません。

  ■ 道を足すとき
    EDGES に1件足すだけです。to が予定（planned）の試験でも先に書いておけます（recommendNext が planned を外すので、画面には出ない）。
    同じ組を2度書かないこと（テストで確かめる）。
*/

import type { ExamId } from "./nodes";

/** 道の種類 */
export type EdgeKind = "step-up" | "related";

/** 試験から試験への道1本 */
export type Edge = {
  from: ExamId;
  to: ExamId;
  kind: EdgeKind;
  /** すすめる理由（1文。画面に出す） */
  reason: string;
};

/**
 * 道の一覧。同じ from の中では、上に書いたものほど先にすすめる。
 * 生物（bio）は、ほかの試験と範囲が重ならないので、道を持たない。
 */
export const EDGES: readonly Edge[] = [
  /* ---- 情報（高校 → IPA の国家試験） ---- */
  {
    from: "joho1",
    to: "fe",
    kind: "step-up",
    reason: "情報Ⅰで学ぶプログラム・アルゴリズム・情報セキュリティは、基本情報の科目Bで問われる内容の土台になります。",
  },
  {
    from: "fe",
    to: "sc",
    kind: "step-up",
    reason: "基本情報の科目Bで出る情報セキュリティを、専門家のレベルまで深く問う国家試験です。",
  },
  {
    from: "fe",
    to: "ap",
    kind: "step-up",
    reason: "基本情報の一段上のレベルの国家試験で、技術から管理・経営まで広く問われます。",
  },
  {
    from: "ap",
    to: "sc",
    kind: "step-up",
    reason: "応用情報の範囲のうち、情報セキュリティとネットワークを深く問う国家試験です。",
  },

  /* ---- AWS 認定（基礎レベル → アソシエイト） ---- */
  {
    from: "clf",
    to: "saa",
    kind: "step-up",
    reason: "クラウドの全体の知識の上に、AWS で安全で止まりにくい構成を設計する力を問う、アソシエイトの認定です。",
  },
  {
    from: "aif",
    to: "saa",
    kind: "step-up",
    reason: "基礎レベルの次の段階（アソシエイト）の AWS 認定で、AWS の構成を設計する力を問います。",
  },
  {
    from: "clf",
    to: "aif",
    kind: "related",
    reason: "どちらも基礎レベルの AWS 認定で、AWS のサービスと責任共有モデルの考え方が共通しています。",
  },
  {
    from: "aif",
    to: "aib",
    kind: "related",
    reason: "AI の基礎の知識を、ビジネスの立場で AI の使い道・戦略・ガバナンスを判断する力へ広げる認定です。",
  },

  /* ---- AI（AWS 認定 → G検定） ---- */
  {
    from: "aif",
    to: "g-kentei",
    kind: "related",
    reason: "機械学習・生成 AI の基礎や、AI を使うときの倫理・法律の考え方が重なる試験です。",
  },

  /* ---- セキュリティ（IPA ↔ AWS） ---- */
  {
    from: "sc",
    to: "saa",
    kind: "related",
    reason: "支援士で学ぶ暗号・認証・ネットワークの知識が、AWS で安全な構成を設計する問題でも使えます。",
  },
];
