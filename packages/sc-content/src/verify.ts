/*
  ================================================================
  検証の照合：検証の担当が「正解を見ずに解いた答え」と、作った正解を比べる（SC）
  ================================================================
  作る担当と確かめる担当を分けます（docs/spec/15-sc.md 5-5。AWS 認定の packages/cert-content/src/verify.ts と同じ考え方）。
  確かめる担当は、別の文脈（別のセッション）で body だけを読んで解き、答えを
  apps/sc/content/verify/<バッチ名>/answers.json に書きます。
  確かめる担当が key（正解）を開くと検証の意味がなくなるので、比べるのはこの関数（scripts/compare.ts から呼ぶ）に任せます。

  ■ 答えの形
    SC は本番と同じく「1つの設問に1つの記号」です。答えは設問ごとの記号の並びで書きます。
      科目A-2・科目B の1問1答 … ["ウ"]
      科目B の1問3答           … ["イ", "エ", "ウ"]（設問1・2・3 の順）

  ■ reviewed にしてよい問題（すべてを満たすもの）
    - すべての設問で、解いた答えと正解が同じ
    - 確かめる担当が指摘（concerns）を書いていない
    - 自信（confidence）が low でない（自信がないのに合っていたのは、たまたまかもしれないため）
  それ以外は「要確認」として作る担当に戻します。
*/

import { KANA_LABELS } from "./spec";

/** 検証の担当が1問ごとに書く答え（answers.json の1行） */
export type VerifyAnswer = {
  id: string;
  /** 設問ごとに選んだ記号（ア〜ク）の並び */
  answer: string[];
  confidence: "high" | "medium" | "low";
  /** なぜその答えか（事例・問題文のどの言葉で決めたか、ほかの選択肢がなぜ違うか） */
  reasoning: string;
  /** 気になったこと（正解が2つありうる・条件が足りない・事実の誤り・過去問に似すぎている・誤字 など） */
  concerns: string[];
};

/** 1問の照合の結果 */
export type CompareRow = {
  id: string;
  expected: string[];
  got: string[];
  match: boolean;
  /** reviewed にしてよいか */
  pass: boolean;
  /** 要確認の理由 */
  reasons: string[];
};

/**
 * key から、設問ごとの正解の記号の並びを取り出す。
 *
 * @param key key のファイルの中身
 * @returns 正解の記号の並び（1問3答は設問の順）
 */
export function expectedOf(key: { answer?: string[]; parts?: { answer: string[] }[] }): string[] {
  if (Array.isArray(key.parts)) return key.parts.map((p) => p.answer[0] ?? "");
  return Array.isArray(key.answer) ? key.answer : [];
}

/**
 * 答えと正解を比べる。
 *
 * @param ids バッチの問題 ID の並び
 * @param answers 検証の担当が書いた答えの並び
 * @param keys 問題 ID → 設問ごとの正解の記号
 * @returns 1問ずつの結果（ids の順）
 */
export function compareAnswers(ids: readonly string[], answers: readonly VerifyAnswer[], keys: Readonly<Record<string, string[]>>): CompareRow[] {
  return ids.map((id) => {
    const a = answers.find((x) => x.id === id);
    const expected = keys[id] ?? [];
    const reasons: string[] = [];
    if (!a) return { id, expected, got: [], match: false, pass: false, reasons: ["答えがありません"] };
    const got = Array.isArray(a.answer) ? a.answer.map((g) => String(g).trim()) : [];
    if (got.some((g) => !(KANA_LABELS as readonly string[]).includes(g))) reasons.push(`知らない記号があります：${got.join("・")}`);
    // 設問の順に1つずつ比べる（1問3答で「設問2 だけ違う」ことが報告で分かるように）
    const wrong = expected.map((e, i) => (got[i] === e ? null : i + 1)).filter((x) => x !== null);
    const match = expected.length > 0 && got.length === expected.length && wrong.length === 0;
    if (!match) reasons.push(expected.length > 1 ? `答えが正解と違います（設問${wrong.join("・") || "の数"}）` : "答えが正解と違います");
    const concerns = Array.isArray(a.concerns) ? a.concerns.filter((c) => typeof c === "string" && c.trim() !== "") : [];
    if (concerns.length > 0) reasons.push(`指摘：${concerns.join("／")}`);
    if (a.confidence === "low") reasons.push("自信が low です");
    return { id, expected, got, match, pass: reasons.length === 0, reasons };
  });
}

/**
 * 照合の結果を、作る担当が読む報告（Markdown）にする。
 *
 * @param batch バッチの名前
 * @param rows compareAnswers の結果
 * @returns report.md の中身
 */
export function reportMarkdown(batch: string, rows: readonly CompareRow[]): string {
  const pass = rows.filter((r) => r.pass).length;
  return [
    `# 検証の照合：${batch}`,
    "",
    `- 問題：${rows.length} 問／一致：${rows.filter((r) => r.match).length} 問／reviewed にしてよい：${pass} 問／要確認：${rows.length - pass} 問`,
    "",
    "| ID | 正解 | 解いた答え | 結果 | 理由 |",
    "| --- | --- | --- | --- | --- |",
    ...rows.map((r) => `| ${r.id} | ${r.expected.join("・")} | ${r.got.join("・") || "-"} | ${r.pass ? "合格" : "要確認"} | ${r.reasons.join("。").replaceAll("|", "｜") || "-"} |`),
    "",
  ].join("\n");
}
