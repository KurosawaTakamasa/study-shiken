/*
  ================================================================
  AWS 認定（CLF・SAA）の「読みやすい解説」の形
  ================================================================
  解説の部品（段落・見出し・箇条書き・表・覚えるポイント・流れの図・入れ子の図）は、
  AWS AI と同じものを使います（packages/aif-core/src/explanation.ts。部品の意味と決まりはそちらの説明）。
  同じ形にしておくと、画面の部品（このあと packages/cert-ui に移す ExplanationView）が
  AWS AI・CLF・SAA の解説を1つの部品で描けるためです（開発者の決定 Q10：画面は部品を共有する）。

  CLF・SAA ではそれに、コードのかたまりの部品（code）を1つ足します（開発者の決定 Q9）。
  SAA の解説で、ポリシーの JSON のどの行が効いているかを示すときなどに使います。

  aif-core のファイルは変えません（公開中の AWS AI の動きを変えないため）。
  aif-core の関数を「部品を足した形」に合わせて包んで使います。
*/

import {
  checkExpl as checkAifExpl,
  explPlainText as aifExplPlainText,
  type ExplBlock,
} from "@study-shiken/aif-core/explanation";

import { checkCode, CODE_LANGS, type CodeLang } from "./types";

export { splitBold } from "@study-shiken/aif-core/explanation";
export type { ExplBlock } from "@study-shiken/aif-core/explanation";

/** コードのかたまりの部品（中身の決まりは問題文の code と同じ。types.ts の checkCode） */
export type CodeExplBlock = { t: "code"; lang: CodeLang; text: string; caption?: string };

/** CLF・SAA の解説の部品1つ（AWS AI の部品 ＋ コード） */
export type CertExplBlock = ExplBlock | CodeExplBlock;

/**
 * 解説の部品の並びが、決まりどおりかを確かめる。
 *
 * コードの部品は、ここで types.ts の checkCode を使って確かめます。
 * それ以外の部品は aif-core の checkExpl に任せますが、コードの部品をそのまま渡すと「知らない部品」と言われるので、
 * コードの部品のところには「正しい段落」を仮に置いてから渡します。並びの番号（expl[3] など）がずれず、
 * エラーの文の番号が、もとの並びの番号と合うようにするためです。
 *
 * @param expl key の expl（JSON から読んだ値なので、型は分からない前提で調べる）
 * @param langs コードの部品に使ってよい言語（試験の設定の codeLangs。省略すると AWS 認定の言語。SC は Java なども使える）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkExpl(expl: unknown, langs: readonly string[] = CODE_LANGS): string[] {
  if (!Array.isArray(expl) || expl.length === 0) return ["expl は1つ以上の部品の並びにしてください"];
  const errors: string[] = [];
  const stand = expl.map((b: unknown, i) => {
    if (b && typeof b === "object" && (b as { t?: unknown }).t === "code") {
      const { t: _t, ...code } = b as Record<string, unknown>;
      errors.push(...checkCode(code, langs).map((e) => `expl[${i}]（code）：${e.replace(/^code：/, "")}`));
      return { t: "p", text: "（コード）" };
    }
    return b;
  });
  return [...checkAifExpl(stand), ...errors];
}

/**
 * 画面に出す解説の部品を返す。expl があればそれを、なければ explanation を1つの段落にして返す。
 *
 * @param key 正解・解説のうち、explanation と expl
 * @returns 解説の部品の並び
 */
export function explBlocksOf(key: { explanation: string; expl?: CertExplBlock[] }): CertExplBlock[] {
  return key.expl && key.expl.length > 0 ? key.expl : [{ t: "p", text: key.explanation }];
}

/**
 * 解説の部品の中の文をすべてつなげる（中身の比べ合わせ・検索などに使う）。
 *
 * @param expl 解説の部品の並び
 * @returns 文をつなげたもの（** は外す。コードは中身をそのまま入れる）
 */
export function explPlainText(expl: CertExplBlock[]): string {
  return expl
    .map((b) => (b.t === "code" ? [b.caption ?? "", b.text].filter(Boolean).join("\n") : aifExplPlainText([b])))
    .join("\n");
}
