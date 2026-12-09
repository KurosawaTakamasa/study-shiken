/*
  1問ずつのモードの画面の関数のテスト（single-ui.ts）。
*/
import { describe, expect, it } from "vitest";

import { parseAppliedQuery, parseOrderQuery, parseShuffleQuery } from "./single-ui";

describe("parseOrderQuery", () => {
  it("知っている出し方を読む", () => {
    expect(parseOrderQuery("order=wrong")).toBe("wrong");
    expect(parseOrderQuery("?order=unanswered")).toBe("unanswered");
  });
  it("ない・知らない値は、おすすめ順にする", () => {
    expect(parseOrderQuery("")).toBe("recommended");
    expect(parseOrderQuery("order=all")).toBe("recommended");
  });
});

describe("parseShuffleQuery（未解答の問題の順番。2026-12-06）", () => {
  it("shuffle=1 のときだけランダム", () => {
    expect(parseShuffleQuery("?order=unanswered&shuffle=1")).toBe(true);
  });
  it("ない・知らない値は、順番どおり", () => {
    expect(parseShuffleQuery("")).toBe(false);
    expect(parseShuffleQuery("shuffle=true")).toBe(false);
    expect(parseShuffleQuery("shuffle=0")).toBe(false);
  });
});

describe("parseAppliedQuery（応用問題だけ。2026-12-09）", () => {
  it("applied=1 のときだけ、応用問題だけ", () => {
    expect(parseAppliedQuery("?applied=1")).toBe(true);
    expect(parseAppliedQuery("order=wrong&applied=1")).toBe(true);
  });
  it("ない・知らない値は、すべての問題", () => {
    expect(parseAppliedQuery("")).toBe(false);
    expect(parseAppliedQuery("applied=true")).toBe(false);
    expect(parseAppliedQuery("applied=0")).toBe(false);
  });
});
