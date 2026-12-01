/*
  ================================================================
  検証の照合：検証の担当が「正解を見ずに解いた答え」と、作った正解を比べる
  ================================================================
  作る担当と確かめる担当を分けます（docs/spec/13-aws-clf-saa.md 5-6）。確かめる担当は、別の文脈（別のセッション）で
  body だけを読んで解き、答えを apps/<試験>/content/verify/<バッチ名>/answers.json に書きます。
  確かめる担当が key（正解）を開くと検証の意味がなくなるので、比べるのはこの関数（scripts/compare.ts から呼ぶ）に任せます。

  ■ reviewed にしてよい問題（すべてを満たすもの）
    - 解いた答えと正解が、記号の組として同じ（複数選択は順番を問わない）
    - 確かめる担当が「あいまい」「範囲外」「提供終了」「似すぎ」などの指摘（concerns）を書いていない
    - 自信（confidence）が low でない（自信がないのに合っていたのは、たまたまかもしれないため）
  それ以外は「要確認」として作る担当に戻します。
*/

import { LABELS, type Label } from "@study-shiken/cert-core/types";

/** 検証の担当が1問ごとに書く答え（answers.json の1行） */
export type VerifyAnswer = {
  id: string;
  /** 選んだ記号（複数選択は2つ） */
  answer: string[];
  confidence: "high" | "medium" | "low";
  /** なぜその答えか（問題文のどの言葉で決めたか、ほかの選択肢がなぜ違うか） */
  reasoning: string;
  /**
   * 気になったこと。正解が2つありうる・条件が足りない・範囲外のサービスの知識が要る・
   * 提供終了のサービスが正解に見える・よく知られた問題集の問題に似すぎている・誤字 など。
   */
  concerns: string[];
};

/** 1問の照合の結果 */
export type CompareRow = {
  id: string;
  expected: Label[];
  got: string[];
  match: boolean;
  /** reviewed にしてよいか */
  pass: boolean;
  /** 要確認の理由 */
  reasons: string[];
};

/** 記号の組を、順番によらず比べられる形にする */
const norm = (a: readonly string[]) => [...a].map((x) => x.trim().toUpperCase()).sort().join(",");

/**
 * 答えと正解を比べる。
 *
 * @param ids バッチの問題 ID の並び
 * @param answers 検証の担当が書いた答えの並び
 * @param keys 問題 ID → 正解の記号
 * @returns 1問ずつの結果（ids の順）
 */
export function compareAnswers(ids: readonly string[], answers: readonly VerifyAnswer[], keys: Readonly<Record<string, Label[]>>): CompareRow[] {
  return ids.map((id) => {
    const a = answers.find((x) => x.id === id);
    const expected = keys[id] ?? [];
    const reasons: string[] = [];
    if (!a) return { id, expected, got: [], match: false, pass: false, reasons: ["答えがありません"] };
    const got = Array.isArray(a.answer) ? a.answer : [];
    if (got.some((g) => !(LABELS as readonly string[]).includes(g.trim().toUpperCase()))) reasons.push(`知らない記号があります：${got.join("・")}`);
    const match = expected.length > 0 && norm(got) === norm(expected);
    if (!match) reasons.push("答えが正解と違います");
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
  const lines = [
    `# 検証の照合：${batch}`,
    "",
    `- 問題：${rows.length} 問／一致：${rows.filter((r) => r.match).length} 問／reviewed にしてよい：${pass} 問／要確認：${rows.length - pass} 問`,
    "",
    "| ID | 正解 | 解いた答え | 結果 | 理由 |",
    "| --- | --- | --- | --- | --- |",
    ...rows.map((r) => `| ${r.id} | ${r.expected.join("・")} | ${r.got.join("・") || "-"} | ${r.pass ? "合格" : "要確認"} | ${r.reasons.join("。") || "-"} |`),
    "",
  ];
  return lines.join("\n");
}
