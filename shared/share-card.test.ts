/*
  shared/share-card.ts（SNS シェアの結果カード）の単体テスト。
  文面・X の投稿画面の URL・カードの ID の形・DB から読んだ値の確かめ方を確かめます。
*/
import { describe, expect, it } from "vitest";

import {
  correctRate,
  defaultShareText,
  isShareId,
  parseShareCard,
  shareHeadline,
  shareMaxScore,
  type ShareCardContent,
  xIntentUrl,
} from "./share-card";

const MOCK: ShareCardContent = { mode: "mock", score: 720, correctCount: 15, total: 20, streak: 3, daysToExam: 30 };
const PRACTICE: ShareCardContent = {
  mode: "practice",
  score: null,
  correctCount: 10,
  total: 12,
  streak: null,
  daysToExam: null,
};

describe("文面", () => {
  it("模擬試験は得点、練習は正解数", () => {
    expect(shareHeadline(MOCK)).toBe("科目B模試で720点");
    expect(shareHeadline(PRACTICE)).toBe("科目Bの練習で12問中10問正解");
  });

  it("投稿の文面は仕様の例と同じ形", () => {
    expect(defaultShareText(MOCK)).toBe("基本情報技術者試験 科目B模試で720点でした！ #基本情報技術者試験 #科目B");
  });

  it("正答率は四捨五入、問題数 0 なら 0", () => {
    expect(correctRate(15, 20)).toBe(75);
    expect(correctRate(2, 3)).toBe(67);
    expect(correctRate(0, 0)).toBe(0);
  });

  it("満点は模擬試験だけ", () => {
    expect(shareMaxScore("mock")).toBe(1000);
    expect(shareMaxScore("practice")).toBe(null);
  });
});

describe("xIntentUrl（X の投稿画面の URL）", () => {
  it("日本語・#・URL を書き換えて入れる", () => {
    const url = new URL(xIntentUrl("720点 #科目B", "https://fe.study-shiken.com/share/abc"));
    expect(url.origin + url.pathname).toBe("https://x.com/intent/post");
    expect(url.searchParams.get("text")).toBe("720点 #科目B");
    expect(url.searchParams.get("url")).toBe("https://fe.study-shiken.com/share/abc");
  });
});

describe("isShareId（カードの ID の形）", () => {
  it("英数字と - _ の22文字だけ通す", () => {
    expect(isShareId("abcdefghijklmnopqrstu_")).toBe(true);
    expect(isShareId("ABCDEFGHIJ-0123456789x")).toBe(true);
    expect(isShareId("abc")).toBe(false);
    expect(isShareId("abcdefghijklmnopqrstuvw")).toBe(false); // 23文字
    expect(isShareId("abcdefghijklmnopqrst/.")).toBe(false);
  });
});

describe("parseShareCard（DB から読んだ値を確かめる）", () => {
  it("正しい値はそのまま。余分な項目（id・ttl など）は落とす", () => {
    expect(parseShareCard({ ...MOCK, id: "x", ttl: 1, createdAt: "2026" })).toEqual(MOCK);
  });

  it("連続日数などがない（undefined）なら null にする", () => {
    expect(parseShareCard({ mode: "practice", correctCount: 10, total: 12 })).toEqual(PRACTICE);
  });

  it("形のおかしい値は null", () => {
    expect(parseShareCard(null)).toBe(null);
    expect(parseShareCard({ ...MOCK, mode: "exam" })).toBe(null);
    expect(parseShareCard({ ...MOCK, total: 0, correctCount: 0 })).toBe(null);
    expect(parseShareCard({ ...MOCK, correctCount: 21 })).toBe(null);
    expect(parseShareCard({ ...MOCK, score: -1 })).toBe(null);
    expect(parseShareCard({ ...MOCK, streak: 1.5 })).toBe(null);
    expect(parseShareCard({ ...MOCK, daysToExam: "30" })).toBe(null);
  });
});
