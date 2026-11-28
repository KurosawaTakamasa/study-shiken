/*
  1問ずつモードの URL のクエリ（parseSingleQuery・singleHref）のテスト。
  マイページから開いたときに正しい状態になることと、知らない値を無視することを確かめます。
*/
import { describe, expect, it } from "vitest";

import { parseSingleQuery, singleHref } from "./single-query";

const DEFAULT = { tab: "filter", category: null, subCategory: null };

describe("parseSingleQuery", () => {
  it("クエリがなければ、いつもの初めの状態（分野・難易度を選ぶ、すべて）", () => {
    expect(parseSingleQuery("")).toEqual(DEFAULT);
  });

  it("?tab=retry なら、間違えた問題を解き直すタブ", () => {
    expect(parseSingleQuery("?tab=retry")).toEqual({ tab: "retry", category: null, subCategory: null });
  });

  it("?sub= の細かい分野と、それが入っている分野を選んだ状態にする", () => {
    expect(parseSingleQuery("?sub=array")).toEqual({ tab: "filter", category: "algorithm", subCategory: "array" });
    expect(parseSingleQuery("?sub=auth")).toEqual({ tab: "filter", category: "security", subCategory: "auth" });
  });

  it("知らない細かい分野・知らないタブは無視する", () => {
    expect(parseSingleQuery("?sub=xxx")).toEqual(DEFAULT);
    expect(parseSingleQuery("?tab=other")).toEqual(DEFAULT);
    // 「toString」のような、オブジェクトがもともと持っている名前も、細かい分野としては扱わない
    expect(parseSingleQuery("?sub=toString")).toEqual(DEFAULT);
  });
});

describe("singleHref", () => {
  it("作った URL を parseSingleQuery で読むと、同じ状態に戻る", () => {
    expect(singleHref({ tab: "retry" })).toBe("/single?tab=retry");
    expect(parseSingleQuery(singleHref({ sub: "recursion" }).slice("/single".length))).toEqual({
      tab: "filter",
      category: "algorithm",
      subCategory: "recursion",
    });
  });
});
