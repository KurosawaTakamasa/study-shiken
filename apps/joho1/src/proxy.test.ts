/*
  src/proxy.ts（知らない回・用語・論点の URL を 404 へ回す）の単体テスト。
    1. ページを作るときの一覧（generateStaticParams と同じ：loadSets・WORDS・topicsWithPage）と、Proxy の一覧が同じ
       （Proxy は正解の入ったファイルを取り込まないよう、同じ決まりを別に書いているので、ずれていないかを確かめる）
    2. 知っている ID は、そのまま通す（ページ・SNS 用の画像・/words/cards などの決まったページ）
    3. 知らない ID は、404 の画面の中身に差し替える
*/
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

import { WORDS } from "@study-shiken/joho1-core/words";

// server-only（サーバーの外で読むとエラーにする印）は、テストでは空にする（questions.server.test.ts と同じ）
vi.mock("server-only", () => ({}));

const { proxy, SET_IDS, TOPIC_IDS, WORD_SLUGS } = await import("./proxy");
const { loadSets } = await import("./lib/questions.server");
const { topicsWithPage } = await import("./lib/topic-pages");

/**
 * Proxy に URL を1つ渡して、差し替え先（rewrite）を返す。
 *
 * @param path 開く道（例："/words/array"）
 * @returns 差し替えたときはその URL の道、そのまま通したときは null
 */
function rewriteOf(path: string): string | null {
  const res = proxy(new NextRequest(`https://example.com${path}`));
  // NextResponse.rewrite は、差し替え先を x-middleware-rewrite という見出しに入れる
  const to = res.headers.get("x-middleware-rewrite");
  return to ? new URL(to).pathname : null;
}

describe("Proxy の一覧は、ページを作るときの一覧と同じ", () => {
  it("回", () => {
    expect([...SET_IDS].sort()).toEqual(loadSets().map((s) => s.id).sort());
  });
  it("用語（と、決まったページ cards・quiz）", () => {
    expect([...WORD_SLUGS].sort()).toEqual([...WORDS.map((w) => w.slug), "cards", "quiz"].sort());
  });
  it("論点", () => {
    expect([...TOPIC_IDS].sort()).toEqual(topicsWithPage().map((t) => t.id).sort());
  });
});

describe("Proxy の動き", () => {
  it("知っている ID は、そのまま通す", () => {
    const set = loadSets()[0].id;
    const topic = topicsWithPage()[0].id;
    for (const p of [
      `/sets/${set}`,
      "/words/array",
      "/words/array/opengraph-image",
      "/words/cards",
      "/words/quiz",
      `/topics/${topic}`,
      `/topics/${topic}/twitter-image`,
    ]) {
      expect(rewriteOf(p), p).toBeNull();
    }
  });
  it("知らない ID は、404 の画面に差し替える", () => {
    for (const p of ["/sets/nope", "/words/nope", "/words/nope/opengraph-image", "/topics/ZZZ", "/sets/constructor", "/sets/%E0%A4"]) {
      expect(rewriteOf(p), p).toBe("/__unknown-page");
    }
  });
});
