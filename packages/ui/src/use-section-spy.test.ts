/*
  スクロールの追いかけの決まり（use-section-spy.ts の pickSection）の単体テスト。
  下のタブバーと、入口のトップの分野の札の列が、同じ決まりで「今見えている場所」を決めることを確かめます。
  （packages/ui には Vitest の設定がないので、apps/aif の npm run test から動かす）
*/
import { describe, expect, it } from "vitest";

import { pickSection } from "./use-section-spy";

/** 見出しの位置の表から、位置を返す関数を作る */
const tops = (map: Record<string, number>) => (id: string) => map[id] ?? null;

describe("pickSection（今見えている場所）", () => {
  it("どの見出しも線より下なら null（ページのいちばん上にいるとき）", () => {
    expect(pickSection(["a", "b"], tops({ a: 500, b: 900 }), 320)).toBeNull();
  });

  it("線より上に来た見出しのうち、いちばん後ろのもの", () => {
    expect(pickSection(["a", "b", "c"], tops({ a: -800, b: 100, c: 700 }), 320)).toBe("b");
  });

  it("線とちょうど同じ位置なら、来たとみなす", () => {
    expect(pickSection(["a"], tops({ a: 320 }), 320)).toBe("a");
  });

  it("ページにない見出しは飛ばす", () => {
    expect(pickSection(["a", "x", "b"], tops({ a: -10, b: 900 }), 320)).toBe("a");
  });

  it("見出しがなければ null", () => {
    expect(pickSection([], tops({}), 320)).toBeNull();
  });
});
