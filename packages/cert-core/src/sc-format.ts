/*
  ================================================================
  情報処理安全確保支援士（SC）の問題のファイルを、回を組む形（QuestionBody・QuestionKey）に直す
  ================================================================
  SC の問題は、AWS 認定とは少し違う形で apps/sc/content/questions/ に置いています（packages/sc-content の形。docs/spec/15-sc.md 5-4）。
    body … subject（科目。"a2" ＝ 科目A-2、"b" ＝ 科目B）・blocks（表・コード）・choices（4つ）・source（過去問の出典）
    key  … answer は ["ウ"] の形（記号は ア〜エ）・choiceNotes・explanation・expl・factCheck など
  画面・採点・回の組み方は AWS 認定と同じもの（cert-core・cert-ui）を使いたいので、回を組むスクリプトが読むときに、
  ここで AWS 認定と同じ形に直します（2026-12-05。15-sc.md 9-2）。

  ■ 直し方
    - 科目A-2（subject が "a2"）の問題だけを使う。科目B（"b"）は、このサイトではまだ出さないので読み飛ばす
      （科目B は「長文に設問3つ」などの別の形で、画面ができる SC-9 まで使わない）
    - answerCount は 1（科目A-2 は四肢択一。本番に複数選択はない）
    - 記号（ア〜エ）は、そのまま使う（試験の設定 SC の labels が ア〜エ なので、採点も保存もこの記号のまま）

  ■ 正解をブラウザに送らないために（CLAUDE.md の「絶対に守るルール」1）
    body の項目は、決まった名前のものだけを1つずつ選んで写します（...body のように丸ごと写さない）。
    もし body に正解のメモのような知らない項目が混ざっていても、画面に送る側に付いていかないようにするためです
    （sc-content の形式チェックも、body に知らない項目があれば止めます）。

  ■ なぜ sc-content の型を読まないのか
    packages/sc-content は cert-core を読んでいるので、cert-core から sc-content を読むと「読み合い」になります。
    そこで、ここでは JSON から読んだ値を「型の分からない値」として受け取り、要る項目だけを確かめて取り出します。

  ファイルに触れない純粋な関数なので、sc-format.test.ts で単体テストしています（ファイルを読むのは scripts/question-files.ts）。
*/

import type { Level } from "./exam-spec";
import type { Label, PastSource, QuestionBlock, QuestionBody, QuestionKey, QuestionStatus } from "./types";

/** SC の問題のうち、このサイト（科目A-2）で使う科目 */
export const SC_SITE_SUBJECT = "a2";

/** JSON から読んだ値を、項目の名前で読めるようにする（オブジェクトでなければ空のオブジェクト） */
const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * SC の body 1つを、回を組む形の body に直す。科目A-2 でなければ null（読み飛ばす）。
 *
 * @param raw SC の body のファイルの中身（JSON から読んだ値）
 * @returns 回を組む形の body。科目A-2 でなければ null
 */
export function scBodyToQuestion(raw: unknown): QuestionBody | null {
  const b = asRecord(raw);
  if (b.subject !== SC_SITE_SUBJECT) return null;
  return {
    id: String(b.id),
    exam: "sc",
    domain: Number(b.domain),
    topic: String(b.topic ?? ""),
    level: b.level as Level,
    status: b.status as QuestionStatus,
    question: String(b.question ?? ""),
    // 表・コード（ある問題だけ）。形は回を組むときに checkQuestionBlocks が確かめる
    ...(b.blocks !== undefined ? { blocks: b.blocks as QuestionBlock[] } : {}),
    // 過去問の出典（ある問題だけ。2026-12-05 の時点では、過去問はまだない）
    ...(b.source !== undefined ? { source: b.source as PastSource } : {}),
    choices: Array.isArray(b.choices) ? (b.choices as string[]) : [],
    answerCount: 1,
  };
}

/**
 * SC の key 1つを、回を組む形の key に直す。
 * 作業の記録（factCheck・pastCheck・topicIds）は、Lambda に同梱しないので写さない（build-files.ts も使わない）。
 *
 * @param raw SC の key のファイルの中身（JSON から読んだ値）
 * @returns 回を組む形の key
 */
export function scKeyToQuestion(raw: unknown): QuestionKey {
  const k = asRecord(raw);
  return {
    id: String(k.id),
    answer: Array.isArray(k.answer) ? (k.answer as Label[]) : [],
    explanation: String(k.explanation ?? ""),
    ...(Array.isArray(k.expl) ? { expl: k.expl as QuestionKey["expl"] } : {}),
    ...(Array.isArray(k.choiceNotes) ? { choiceNotes: k.choiceNotes as [Label, string][] } : {}),
    ...(Array.isArray(k.overlapWith) ? { overlapWith: k.overlapWith as string[] } : {}),
    ...(k.exclude && typeof k.exclude === "object" ? { exclude: k.exclude as { reason: string } } : {}),
  };
}

/**
 * SC の body・key の並びを、回を組む形に直す（科目A-2 の問題だけ）。
 * key は、科目A-2 の body がある問題の分だけを残します（科目B の key を回の材料に混ぜないため）。
 *
 * @param bodies SC の body の並び（JSON から読んだ値）
 * @param keys SC の key の並び（JSON から読んだ値）
 * @returns 回を組む形の body と key の並び
 */
export function fromScFiles(bodies: readonly unknown[], keys: readonly unknown[]): { bodies: QuestionBody[]; keys: QuestionKey[] } {
  const a2 = bodies.map(scBodyToQuestion).filter((b): b is QuestionBody => b !== null);
  const ids = new Set(a2.map((b) => b.id));
  return { bodies: a2, keys: keys.map(scKeyToQuestion).filter((k) => ids.has(k.id)) };
}
