/*
  ================================================================
  AWS AI プラクティショナーの問題の型
  ================================================================
  問題は1問ごとに2つのファイルに分かれています（content/questions/。scripts/import-stock.mjs が作る）。

    body … 問題文・選択肢・正解の数。画面（ブラウザ）に送ってよい部分
    key  … 正解・解説。サーバーだけが読み、提出のあとにだけ画面へ返す部分

  分ける理由は、正解と解説をブラウザに先に送らないためです（CLAUDE.md の「絶対に守るルール」1）。
  ブラウザに届いたデータは、開発者ツールでだれでも見られるので、解く前に正解が分かってしまいます。
*/

import type { ExplBlock } from "./explanation";

/** 選択肢の記号（本番の AWS の試験と同じ A〜E。choices の並び順） */
export const LABELS = ["A", "B", "C", "D", "E"] as const;
/** 選択肢の記号の型 */
export type Label = (typeof LABELS)[number];

/** 分野の番号（1〜5。docs/spec/10-multi-exam.md 3-1） */
export type DomainId = 1 | 2 | 3 | 4 | 5;

/** 問題の状態（draft ＝ 下書き、reviewed ＝ 確認済み、published ＝ 公開済み） */
export type QuestionStatus = "draft" | "reviewed" | "published";

/** 問題文のファイル（content/questions/body/aif-XXXX.json）の中身 */
export type QuestionBody = {
  id: string;
  exam: "aif";
  domain: DomainId;
  topic: string;
  level: "basic" | "advanced";
  status: QuestionStatus;
  question: string;
  choices: string[];
  answerCount: number; // 正解の数。2以上なら複数選択（本番でも「（2つ選択）」と出る情報なので、画面に送ってよい）
};

/** 正解・解説のファイル（content/questions/key/aif-XXXX.json）のうち、このアプリが使う部分 */
export type QuestionKey = {
  id: string;
  answer: Label[];
  explanation: string;
  /*
    読みやすい形の解説（2026-11-29）。見出し・箇条書き・表・図の部品の並び（./explanation.ts）。
    あれば画面はこちらを出し、なければ explanation を1つの段落として出す。
  */
  expl?: ExplBlock[];
  choiceNotes?: [Label, string][]; // 選択肢ごとの解説（ある問題だけ）
  /*
    よく似た問題の ID（2026-11-28。別ファイルの35問をブラッシュアップしたときに記録）。
    開発者の決定で「両方残す」ことにしたので、出題から外すのではなく、同じ回に一緒に入れないために使う。
  */
  overlapWith?: string[];
  /*
    出題から外す印と理由（2026-11-28）。新しい利用者を受け付けていない AWS のサービスを正解にしていて、
    今の出題範囲のサービスでは書き直せなかった問題などに付く。
  */
  exclude?: { reason: string };
};

/**
 * 画面に送る問題（body から、画面に要らない項目〈状態・難易度〉を除いたもの）。
 * サーバーから返す値は、画面が必要なものだけにする（Next.js の Server Functions の注意）。
 */
export type PublicQuestion = Pick<QuestionBody, "id" | "domain" | "topic" | "question" | "choices" | "answerCount">;

/** 解答：問題の ID → 選んだ記号の並び */
export type Answers = Record<string, Label[]>;
