/*
  sitemap.xml（src/app/sitemap.ts）の単体テスト（2026-11-21 の SEO の更新）。

  確かめること：
    1. まだ解説が載っていない（配信の当日まで・まだ配信していない）「今日の1問」の問題ページは載らない
    2. 配信の翌日（解説が載る日）になると、ビルドし直さなくても載る
    3. セットの開始画面（/sets/…）は載らない（各回の内訳は /mock・/practice にまとめて、そちらを載せる）

  ■ 「今日」を変えて確かめる
    sitemap.ts は new Date() で今日の日付を読むので、Vitest の「偽物の時計」（vi.useFakeTimers と vi.setSystemTime）で
    日付だけを好きな日に変えて呼びます。日本の日付で決めるので、時刻は日本時間の昼（UTC の 3 時）にしています。

  ■ 偽物に差し替えるもの（vi.mock）
    - next/server の connection：本物は Next.js のサーバーの中でしか動かないので、「すぐ終わる関数」に差し替える
    - server-only：Next.js がビルドのときに扱う印で、Vitest からは読めないので、空のモジュールに差し替える
*/
import { afterEach, describe, expect, it, vi } from "vitest";

import queueJson from "../../content/sns/queue.json";
import { addDays } from "../../shared/date";
import { snsQueueSchema } from "../../shared/sns";
import { getPublicSnsBody } from "@/lib/sns-questions";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

import sitemap from "./sitemap";

/*
  配信の予定から、公開してよい問題（getPublicSnsBody）で、承認済みの予定を1つ選ぶ。
  テストでは、この問題の配信の日の前後に「今日」を動かす。
*/
const queue = snsQueueSchema.parse(queueJson);
const sample = queue.find((item) => item.approved && getPublicSnsBody(item.questionId) !== undefined);

/**
 * 日本の日付 day（"YYYY-MM-DD"）の昼に「今日」を合わせて、sitemap の URL の一覧を返す。
 *
 * @param day 日本の日付
 * @returns sitemap に載る URL
 */
async function urlsOn(day: string): Promise<string[]> {
  vi.useFakeTimers({ toFake: ["Date"] }); // 偽物にするのは日付だけ（setTimeout などはそのまま）
  vi.setSystemTime(new Date(`${day}T03:00:00Z`)); // UTC の 3 時 ＝ 日本時間の 12 時
  return (await sitemap()).map((entry) => entry.url);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("sitemap.xml", () => {
  it("配信の予定に、公開してよい問題がある（テストの前提）", () => {
    expect(sample).toBeDefined();
  });

  it("まだ解説が載っていない問題ページは載らず、配信の翌日から載る", async () => {
    if (!sample) return;
    const path = `/q/${sample.questionId}`;
    const has = (urls: string[]) => urls.some((url) => url.endsWith(path));

    expect(has(await urlsOn(addDays(sample.date, -1))), "配信の前日").toBe(false);
    expect(has(await urlsOn(sample.date)), "配信の当日").toBe(false);
    expect(has(await urlsOn(addDays(sample.date, 1))), "配信の翌日").toBe(true);
  });

  it("載っている問題ページは、どれも配信の翌日を過ぎたものだけ（今日の日付で）", async () => {
    const today = "2026-11-21";
    const urls = await urlsOn(today);
    const ids = urls.filter((url) => url.includes("/q/sns-")).map((url) => url.split("/q/")[1]);
    for (const id of ids) {
      // 承認済みの予定で、配信の日が今日より前のものがある
      expect(queue.some((item) => item.questionId === id && item.approved && item.date < today), id).toBe(true);
    }
    // まだ配信していない問題（今日より後の予定）は1つも載らない
    const future = queue.filter((item) => item.date >= today).map((item) => item.questionId);
    expect(ids.filter((id) => future.includes(id))).toEqual([]);
  });

  it("セットの開始画面（/sets/…）は載らず、模擬試験・練習の一覧（/mock・/practice）は載る", async () => {
    const urls = await urlsOn("2026-11-21");
    expect(urls.filter((url) => url.includes("/sets/"))).toEqual([]);
    expect(urls.some((url) => url.endsWith("/mock"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/practice"))).toBe(true);
  });
});
