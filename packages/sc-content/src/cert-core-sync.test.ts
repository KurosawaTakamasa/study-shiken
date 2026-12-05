/*
  cert-core の SC の試験の設定と、このパッケージ（sc-content）の設定が、食い違っていないかを確かめるテスト（2026-12-05）。

  ■ なぜ同じ値が2か所にあるのか
    サイトの画面・採点・回の組み方は packages/cert-core の試験の設定（exam-spec.ts の SC）で動き、
    問題作りの形式チェックは、このパッケージの spec.ts（A2）・types.ts（SC_CODE_LANGS）で動きます。
    このパッケージはすでに cert-core を読んでいるので、cert-core からこのパッケージを読むと「読み合い」になってしまい、
    cert-core の側に値を写しています（packages/cert-core/src/sc-format.ts の説明）。
    写した値がずれると、「形式チェックは通るのに、回を組むと止まる」（またはその逆）が起きるので、ここで同じであることを確かめます。
*/
import { getExamSpec } from "@study-shiken/cert-core/exam-spec";
import { KANA_LABELS as CERT_KANA_LABELS, SC_CODE_LANGS as CERT_SC_CODE_LANGS } from "@study-shiken/cert-core/types";
import { describe, expect, it } from "vitest";

import { A2, KANA_LABELS } from "./spec";
import { SC_CODE_LANGS } from "./types";

describe("cert-core の SC の設定と、sc-content の設定が同じ", () => {
  const sc = getExamSpec("sc");

  it("科目A-2 の7つの分野（番号・名前・割合）が同じ", () => {
    expect(sc.domains.map((d) => ({ id: d.id, name: d.name, weight: d.weight }))).toEqual(
      A2.domains.map((d) => ({ id: d.id, name: d.name, weight: d.weight })),
    );
  });

  it("模擬試験の問題数と時間が同じ（新制度の 25問・35分）", () => {
    expect(sc.mock.total).toBe(A2.mock.total);
    expect(sc.mock.minutes).toBe(A2.mock.minutes);
  });

  it("選択肢の記号は ア〜エ（科目A-2 は四肢択一）で、並びも同じ", () => {
    expect(sc.labels).toEqual(KANA_LABELS.slice(0, 4));
    expect(CERT_KANA_LABELS).toEqual(KANA_LABELS);
  });

  it("問題・解説で使ってよいコードの言語が同じ", () => {
    expect([...CERT_SC_CODE_LANGS]).toEqual([...SC_CODE_LANGS]);
    expect([...sc.codeLangs]).toEqual([...SC_CODE_LANGS]);
  });
});
