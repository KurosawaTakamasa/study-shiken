/*
  1問ずつモードの URL のクエリ（parseSingleQuery・singleHref）のテスト。
  マイページから開いたときに正しい状態になることと、知らない値を無視することを確かめます。
*/
import { describe, expect, it } from "vitest";

import { parseSingleQuery, singleHref } from "./single-query";

const DEFAULT = { tab: "filter", category: null, subCategory: null, order: "recommended", shuffle: false };

describe("parseSingleQuery", () => {
  it("クエリがなければ、いつもの初めの状態（分野・難易度を選ぶ、すべて）", () => {
    expect(parseSingleQuery("")).toEqual(DEFAULT);
  });

  it("?tab=retry なら、間違えた問題を解き直すタブ", () => {
    expect(parseSingleQuery("?tab=retry")).toEqual({ tab: "retry", category: null, subCategory: null, order: "recommended", shuffle: false });
  });

  it("?sub= の細かい分野と、それが入っている分野を選んだ状態にする", () => {
    expect(parseSingleQuery("?sub=array")).toEqual({ ...DEFAULT, category: "algorithm", subCategory: "array" });
    expect(parseSingleQuery("?sub=auth")).toEqual({ ...DEFAULT, category: "security", subCategory: "auth" });
  });

  it("?order= の出し方を選んだ状態にする（2026-11-30。マイページの「1問ずつの記録」のボタン）", () => {
    expect(parseSingleQuery("?order=wrong")).toEqual({ ...DEFAULT, order: "wrong" });
    expect(parseSingleQuery("?order=unanswered")).toEqual({ ...DEFAULT, order: "unanswered" });
    // 細かい分野と一緒にも指定できる
    expect(parseSingleQuery("?sub=array&order=random")).toEqual({
      tab: "filter",
      category: "algorithm",
      subCategory: "array",
      order: "random",
      shuffle: false,
    });
  });

  it("知らない出し方は無視して、おすすめ順にする", () => {
    expect(parseSingleQuery("?order=xxx")).toEqual(DEFAULT);
    expect(parseSingleQuery("?order=toString")).toEqual(DEFAULT);
  });

  it("?shuffle=1 で「未解答の問題の順番：ランダム」を選んだ状態にする（2026-12-06）。知らない値は順番どおり", () => {
    expect(parseSingleQuery("?order=unanswered&shuffle=1")).toEqual({ ...DEFAULT, order: "unanswered", shuffle: true });
    expect(parseSingleQuery("?shuffle=1")).toEqual({ ...DEFAULT, shuffle: true });
    expect(parseSingleQuery("?order=unanswered&shuffle=yes")).toEqual({ ...DEFAULT, order: "unanswered" });
    expect(parseSingleQuery("?shuffle=0")).toEqual(DEFAULT);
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
      order: "recommended",
      shuffle: false,
    });
    expect(singleHref({ order: "wrong" })).toBe("/single?order=wrong");
    expect(parseSingleQuery(singleHref({ order: "unanswered" }).slice("/single".length)).order).toBe("unanswered");
  });
});
