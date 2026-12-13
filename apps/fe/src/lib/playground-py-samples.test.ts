/*
  src/lib/playground-py-samples.ts（「Python から訳す」の見本の Python）の単体テスト。
  見本は、初めての人が最初に「擬似言語に訳す」を押すプログラムです。
  どの見本も、訳す関数（shared/py2pseudo/）で訳せて、訳した擬似言語を実行エンジン（shared/pseudo/）で
  動かすと、Python で動かしたときと同じ出力になることを確かめます。
  期待する出力は、Python のプログラムを紙の上で1行ずつ追って求めたものです。
  配列の要素番号の始まりは、画面で選べる 1 と 0 の両方で確かめます（どちらで訳しても、同じ動きになるはずのため）。
*/

import { describe, expect, it } from "vitest";

import { runPseudo } from "../../shared/pseudo";
import { translatePython } from "../../shared/py2pseudo";
import { PY_SAMPLES } from "./playground-py-samples";

/** 見本の名前と、Python で動かしたときに出るはずの出力（print 1回につき1つ） */
const EXPECTED: Record<string, string[]> = {
  // 6200 + 8100 + 4500 + 9800 + 7300 = 35900、いちばん多いのは 9800
  "py-steps": ["35900", "9800"],
  // 2 から 19 までの素数
  "py-prime": ["2", "3", "5", "7", "11", "13", "17", "19"],
  // [3, 1, 4, 1, 5] を逆の順に並べる
  "py-reverse": ["{5, 1, 4, 1, 3}"],
  // 学生券は 1200 ÷ 2 = 600。合計は 1200 + 600 + 500 = 2300（python3 で実行した出力と同じ）
  "py-class": ["大人: 1200円", "学生: 600円", "子ども: 500円", "2300"],
};

describe("見本の Python", () => {
  it("2〜3個あり、名前（id）が重なっていない。どの見本にも期待する出力がある", () => {
    expect(PY_SAMPLES.length).toBeGreaterThanOrEqual(2);
    expect(new Set(PY_SAMPLES.map((s) => s.id)).size).toBe(PY_SAMPLES.length);
    for (const sample of PY_SAMPLES) expect(EXPECTED[sample.id]).toBeDefined();
  });

  for (const base of [1, 0] as const) {
    for (const sample of PY_SAMPLES) {
      it(`${sample.title}：要素番号が ${base} からの設定で訳せて、実行すると期待どおりの出力になる`, () => {
        const translated = translatePython(sample.source, { arrayBase: base });
        if (!translated.ok) {
          throw new Error(`見本 ${sample.id} が訳せません：${translated.errors.map((e) => `${e.line}行目 ${e.message}`).join(" / ")}`);
        }
        // lineMap は、擬似言語の行と同じ数だけある
        expect(translated.lineMap.length).toBe(translated.pseudo.split("\n").length);

        const result = runPseudo(translated.pseudo, { arrayBase: base });
        if (!result.ok) throw new Error(`見本 ${sample.id} の擬似言語が動きません：${result.error.line}行目 ${result.error.message}\n${translated.pseudo}`);
        expect(result.output).toEqual(EXPECTED[sample.id]);
      });
    }
  }
});
