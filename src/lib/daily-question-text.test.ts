/*
  今日のおすすめ問題の画面に出す文（daily-question-text.ts）の単体テストです。
*/
import { describe, expect, it } from "vitest";

import { dailyMetaText, dailyReasonText, dailyTodayText } from "./daily-question-text";
import type { QuestionBody } from "@/types/question";

describe("dailyReasonText", () => {
  it("苦手分野から選んだときは、分野の名前を出す", () => {
    expect(dailyReasonText({ reason: "weak", subCategory: "recursion" }, true)).toBe(
      "正答率が低い分野「再帰」から選びました。",
    );
  });

  it("範囲から選んだときは、ログインした人には問題の数の目安、ゲストにはログインの案内", () => {
    expect(dailyReasonText({ reason: "daily", subCategory: null }, true)).toContain("10問以上解くと");
    expect(dailyReasonText({ reason: "daily", subCategory: null }, false)).toContain("ログインして");
  });
});

describe("dailyMetaText・dailyTodayText", () => {
  it("分野・細かい分野・難易度を「・」でつなぐ", () => {
    const question = { category: "security", subCategory: "auth", difficulty: 2 } as QuestionBody;
    expect(dailyMetaText({ question })).toMatch(/^情報セキュリティ・.+・.+$/);
  });

  it("今日の正誤を文字で出す。解いていなければ null", () => {
    expect(dailyTodayText({ todayResult: { correct: true } })).toBe("今日は解きました（正解）");
    expect(dailyTodayText({ todayResult: { correct: false } })).toBe("今日は解きました（不正解）");
    expect(dailyTodayText({ todayResult: null })).toBeNull();
  });
});
