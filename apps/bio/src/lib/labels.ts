/*
  回の中の中問の、画面に出す名前（「第1問 A」や「問題1」）を作る。
  解答画面（ExamRunner）と結果画面（ResultView）の両方で使うので、別のファイルにしています
  （2つの部品がおたがいを読み込む形〈循環参照〉にならないように）。
*/

import type { BioSet } from "@study-shiken/bio-core/sets";

/** 回の中の1問（中問）の名前 */
export type EntryLabel = { questionId: string; label: string };

/**
 * 回の並びから、中問ごとの名前を作る。
 *
 * @param set 回（模擬試験は「第1問 A」、章別の練習は「問題1」の形）
 * @returns 出す順の中問と名前
 */
export function entryLabels(set: Pick<BioSet, "mode" | "sections">): EntryLabel[] {
  return set.sections.flatMap((s) =>
    s.entries.map((e) => ({ questionId: e.questionId, label: set.mode === "mock" ? `${s.title} ${e.label}` : `問題${e.label}` })),
  );
}
