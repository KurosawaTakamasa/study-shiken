/*
  src/proxy.ts（まだ解説が載っていない問題ページに「X-Robots-Tag: noindex, follow」を付ける）の単体テスト。
  2026-11-21 の SEO の更新。

  Proxy の関数に、本物と同じ形のリクエスト（NextRequest）を渡して、返ってきた応答のヘッダーを確かめます。
  「今日」は Vitest の偽物の時計で動かし、配信の前日・当日・翌日でヘッダーが変わることを見ます
  （ビルドし直さなくても、配信の翌日から noindex が外れることの確認）。
*/
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import queueJson from "../content/sns/queue.json";
import { addDays } from "../shared/date";
import { snsQueueSchema } from "../shared/sns";

import { config, proxy } from "./proxy";

const queue = snsQueueSchema.parse(queueJson);
const sample = queue.find((item) => item.approved);

/**
 * 日本の日付 day の昼に「今日」を合わせて、問題ページへのリクエストを Proxy に通し、X-Robots-Tag の値を返す。
 *
 * @param questionId 問題ID
 * @param day 日本の日付（"YYYY-MM-DD"）
 * @returns X-Robots-Tag の値（付いていなければ null）
 */
function robotsOn(questionId: string, day: string): string | null {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${day}T03:00:00Z`)); // UTC の 3 時 ＝ 日本時間の 12 時
  const response = proxy(new NextRequest(`https://example.com/q/${questionId}?utm_source=x`));
  return response.headers.get("X-Robots-Tag");
}

afterEach(() => {
  vi.useRealTimers();
});

describe("proxy（問題ページの noindex）", () => {
  it("配信の当日までは noindex, follow を付け、配信の翌日から外す", () => {
    expect(sample).toBeDefined();
    if (!sample) return;
    expect(robotsOn(sample.questionId, addDays(sample.date, -1))).toBe("noindex, follow");
    expect(robotsOn(sample.questionId, sample.date)).toBe("noindex, follow");
    expect(robotsOn(sample.questionId, addDays(sample.date, 1))).toBeNull();
  });

  it("配信の予定にない問題には noindex を付ける", () => {
    expect(robotsOn("sns-9999", "2027-12-31")).toBe("noindex, follow");
  });

  it("動くのは /q/<問題ID> だけ（一覧 /q や画像 /q/…/x-image には付けない）", () => {
    expect(config.matcher).toBe("/q/:questionId");
  });
});
