/*
  src/proxy.ts（まだ解説が載っていない問題ページに「X-Robots-Tag: noindex, follow」を付ける）の単体テスト。
  2026-11-21 の SEO の更新。

  Proxy の関数に、本物と同じ形のリクエスト（NextRequest）を渡して、返ってきた応答のヘッダーを確かめます。
  2026-12-02 から、知らない回・問題の URL を 404 の画面に差し替えること（Cloudflare 移行のあとの SEO の直し）も確かめます。
  「今日」は Vitest の偽物の時計で動かし、配信の前日・当日・翌日でヘッダーが変わることを見ます
  （ビルドし直さなくても、配信の翌日から noindex が外れることの確認）。
*/
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import queueJson from "../content/sns/queue.json";
import { addDays } from "../shared/date";
import { isShareId } from "../shared/share-card";
import { snsQueueSchema } from "../shared/sns";

import { allSnsQuestionIds } from "./lib/sns-questions";
import { config, PUBLIC_SNS_IDS, proxy, SET_IDS } from "./proxy";

// server-only（サーバーの外で読むとエラーにする印）は、テストでは空にする（src/lib/sets.ts を読むため）
vi.mock("server-only", () => ({}));
const { getAllSets } = await import("./lib/sets");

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

/**
 * Proxy に URL を1つ渡して、差し替え先（rewrite）を返す。
 *
 * @param path 開く道（例："/sets/nope"）
 * @returns 差し替えたときはその URL の道、そのまま通したときは null
 */
function rewriteOf(path: string): string | null {
  const res = proxy(new NextRequest(`https://example.com${path}`));
  // NextResponse.rewrite は、差し替え先を x-middleware-rewrite という見出しに入れる
  const to = res.headers.get("x-middleware-rewrite");
  return to ? new URL(to).pathname : null;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Proxy の一覧は、ページを作るときの一覧と同じ", () => {
  it("回（getAllSets と同じ）", () => {
    expect([...SET_IDS].sort()).toEqual(getAllSets().map((s) => s.id).sort());
  });
  it("問題（配信専用の問題。テストは開発と同じく確認前の問題も出す決まり）", () => {
    expect([...PUBLIC_SNS_IDS].sort()).toEqual(allSnsQuestionIds().sort());
  });
});

describe("proxy（問題ページの noindex）", () => {
  it("配信の当日までは noindex, follow を付け、配信の翌日から外す", () => {
    expect(sample).toBeDefined();
    if (!sample) return;
    expect(robotsOn(sample.questionId, addDays(sample.date, -1))).toBe("noindex, follow");
    expect(robotsOn(sample.questionId, sample.date)).toBe("noindex, follow");
    expect(robotsOn(sample.questionId, addDays(sample.date, 1))).toBeNull();
  });

  it("知らない問題・回は、404 の画面に差し替える（2026-12-02。ページを作る前に 404 にする）", () => {
    for (const p of ["/q/sns-9999", "/q/nope", "/q/alg-0001", "/q/constructor", "/sets/nope", "/sets/constructor", "/sets/%E0%A4", "/share/nope"]) {
      expect(rewriteOf(p), p).toBe("/__unknown-page");
    }
  });

  it("知っている回・問題は、そのまま通す", () => {
    // シェアのカードは ID の形だけを見る（カードがあるかは、ページの側で確かめる）
    const shareId = "a".repeat(22);
    expect(isShareId(shareId)).toBe(true);
    for (const p of [`/sets/${getAllSets()[0].id}`, `/q/${allSnsQuestionIds()[0]}`, `/share/${shareId}`]) {
      expect(rewriteOf(p), p).toBeNull();
    }
  });

  it("動くのは /q/<問題ID>・/sets/<回の ID>・/share/<カードの ID> だけ（一覧 /q や画像 /q/…/x-image には付けない）", () => {
    expect(config.matcher).toEqual(["/q/:questionId", "/sets/:setId", "/share/:shareId"]);
  });
});
