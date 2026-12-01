/*
  ================================================================
  AWS 認定（CLF・SAA）の問題の型
  ================================================================
  形は AWS AI（packages/aif-core/src/types.ts）と同じく、1問を2つのファイルに分けます
  （docs/spec/13-aws-clf-saa.md 5-1。置き場所は apps/clf/content/questions/body/clf-0001.json・key/clf-0001.json の予定）。

    body … 問題文・コードのかたまり・選択肢・正解の数。画面（ブラウザ）に送ってよい部分
    key  … 正解・解説・事実を確かめた記録。サーバーだけが読み、提出のあとにだけ画面へ返す部分

  分ける理由は、正解と解説をブラウザに先に送らないためです（CLAUDE.md の「絶対に守るルール」1）。
  ブラウザに届いたデータは、開発者ツールでだれでも見られるので、解く前に正解が分かってしまいます。

  ■ AWS AI との違い
    - exam が "clf" | "saa"（試験の設定 exam-spec.ts と対応）。分野の番号は試験ごとに 1〜4
    - body に code（コードのかたまり）を持てる（開発者の決定 Q9。SAA の JSON のポリシー・CloudFormation の一部）
    - key に factCheck（数値・提供状況を公式の文書で確かめた日と URL）を持てる（5-1・5-4 の6）
  ※ 問題の置き場所とファイルの形の細かい決まりは、問題を作る準備（AWS-1）で決めている最中です。
    この型は cert-core に置き、AWS-1 で項目が増えたら、ここに足します。
*/

import type { DomainId, ExamId, Level } from "./exam-spec";
import type { CertExplBlock } from "./explanation";

/** 選択肢の記号（本番の AWS の試験と同じ A〜E。choices の並び順） */
export const LABELS = ["A", "B", "C", "D", "E"] as const;
/** 選択肢の記号の型 */
export type Label = (typeof LABELS)[number];

/** 問題の状態（draft ＝ 下書き、reviewed ＝ 確認済み、published ＝ 公開済み） */
export type QuestionStatus = "draft" | "reviewed" | "published";

/** 回に入れてよい（＝本番に出してよい）状態。CLAUDE.md のルール6 */
export const USABLE_STATUSES: readonly QuestionStatus[] = ["reviewed", "published"];

/** コードのかたまりの言語（等幅で出すだけで、色分けはしない） */
export const CODE_LANGS = ["json", "yaml", "text"] as const;
/** コードの言語の型 */
export type CodeLang = (typeof CODE_LANGS)[number];

/**
 * コードのかたまり（問題文と選択肢の間に、等幅・折り返さない形で出す。13-aws-clf-saa.md 5-5）。
 * 画面は React で文字として書き出し、HTML として流し込まない（CLAUDE.md のルール7の考え方）。
 * 正解ではないので、ブラウザに送ってよい。
 */
export type CodeBlock = {
  lang: CodeLang;
  text: string;
  /** かたまりの上に出す説明（例：「S3 バケットのバケットポリシー」） */
  caption?: string;
};

/** コードのかたまりの行の数の上限（傾向メモ：読み取りの資料は15行前後まで。長すぎるとスマホで読めないので余裕をみて） */
export const CODE_MAX_LINES = 40;

/** 問題文のファイル（body）の中身 */
export type QuestionBody = {
  id: string; //            clf-0001 の形
  exam: ExamId;
  domain: DomainId;
  topic: string; //         テーマ（画面に出す短い題）
  level: Level;
  status: QuestionStatus;
  question: string;
  code?: CodeBlock;
  choices: string[]; //     択一は4つ（A〜D）、複数選択は5つ（A〜E）
  answerCount: number; //   正解の数。2なら「（2つ選択）」と出す（本番でも出る情報なので、画面に送ってよい）
};

/** 事実を確かめた記録（数値・提供状況・既定の動きを問題や解説に使ったら必ず書く） */
export type FactCheck = {
  checkedOn: string; //   確かめた日（YYYY-MM-DD）
  sources: string[]; //   確かめた公式の文書の URL
};

/** 正解・解説のファイル（key）のうち、このアプリが使う部分 */
export type QuestionKey = {
  id: string;
  answer: Label[];
  explanation: string;
  /** 読みやすい形の解説（見出し・箇条書き・表・図・コードの部品の並び。./explanation.ts） */
  expl?: CertExplBlock[];
  choiceNotes?: [Label, string][]; // 選択肢ごとの解説
  /** よく似た問題の ID（同じ回に一緒に入れないために使う。AWS AI と同じ） */
  overlapWith?: string[];
  /** 出題から外す印と理由（提供状況が変わって正解が古くなった問題など） */
  exclude?: { reason: string };
  factCheck?: FactCheck;
};

/**
 * 画面に送る問題（body から、画面に要らない項目〈状態・難易度〉を除いたもの）。
 * サーバーから返す値は、画面が必要なものだけにする。
 */
export type PublicQuestion = Pick<QuestionBody, "id" | "domain" | "topic" | "question" | "code" | "choices" | "answerCount">;

/**
 * コードのかたまりが決まりどおりかを確かめる（回を組むときと形式チェックで使う）。
 * 崩れたもの（読めない JSON・長すぎるもの）が本番の画面に出ないよう、ファイルを作る時点で止めるため。
 *
 * @param code body の code（JSON から読んだ値なので、型は分からない前提で調べる）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkCode(code: unknown): string[] {
  if (code === null || typeof code !== "object" || Array.isArray(code)) return ["code は { lang, text } の形にしてください"];
  const c = code as Record<string, unknown>;
  const errors: string[] = [];
  const extra = Object.keys(c).filter((k) => !["lang", "text", "caption"].includes(k));
  if (extra.length > 0) errors.push(`code：使えない項目 ${extra.join("・")}`);
  if (!(CODE_LANGS as readonly unknown[]).includes(c.lang)) errors.push(`code：lang は ${CODE_LANGS.join("・")} のどれかにしてください`);
  if (typeof c.text !== "string" || c.text.trim() === "") {
    errors.push("code：text が空です");
    return errors;
  }
  const lines = c.text.split("\n").length;
  if (lines > CODE_MAX_LINES) errors.push(`code：${lines} 行あります（${CODE_MAX_LINES} 行まで）`);
  if (c.lang === "json") {
    try {
      JSON.parse(c.text);
    } catch {
      errors.push("code：JSON として読めません");
    }
  }
  if (c.caption !== undefined && (typeof c.caption !== "string" || c.caption.trim() === "")) errors.push("code：caption が空です");
  return errors;
}
