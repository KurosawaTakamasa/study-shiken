/*
  検索結果の題名の決まり（src/lib/seo.ts の titleWidth・searchTitle・fitTitle）の単体テスト（2026-11-29 の SEO の点検）。
  1. 幅の数え方（全角1・半角0.5）
  2. fitTitle は、長い名前の後ろを削って「…」を付け、前と後ろの言葉は残し、「｜スタディしけん」を付けても幅の上限以内にする
  3. すべての用語のページ・論点のページの題名が、幅の上限以内で、ほかのページと重ならない
     （ページの数が多く、E2E で1ページずつ開くより速く確かめられるため。全ページの通しの確認は E2E の seo.spec.ts）
*/
import { describe, expect, it, vi } from "vitest";

import { findTopic } from "@study-shiken/joho1-core/topics";
import { WORDS } from "@study-shiken/joho1-core/words";

import { fitTitle, SEARCH_TITLE_MAX_WIDTH, searchTitle, titleWidth } from "./seo";

// topic-pages.ts が読む questions.server.ts の「サーバーでだけ使う」印（server-only）を、テストでは空にする
vi.mock("server-only", () => ({}));

describe("題名の幅", () => {
  it("全角は1、半角は0.5と数える", () => {
    expect(titleWidth("情報Ⅰ")).toBe(3);
    expect(titleWidth("IPv4とIPv6")).toBe(5);
    expect(searchTitle("用語集")).toBe("用語集｜スタディしけん");
  });

  it("fitTitle：入るときはそのまま、入らないときは名前の後ろを削って「…」を付ける", () => {
    expect(fitTitle("情報Ⅰ ", "配列と添字", "の用語と練習問題")).toBe("情報Ⅰ 配列と添字の用語と練習問題");
    const long = fitTitle("情報Ⅰ ", "1・2・4・8 と番号を付けると、足しても組合せを区別できる", "の練習問題 第1回");
    expect(long.startsWith("情報Ⅰ 1・2・4・8")).toBe(true);
    expect(long.endsWith("…の練習問題 第1回")).toBe(true);
    expect(titleWidth(searchTitle(long))).toBeLessThanOrEqual(SEARCH_TITLE_MAX_WIDTH);
  });
});

describe("用語・論点のページの題名", () => {
  it("用語のページの題名は、幅の上限以内で、重ならない", () => {
    const titles = WORDS.map((w) => searchTitle(fitTitle("", w.term, "とは？意味と例（情報Ⅰ）")));
    for (const t of titles) expect(titleWidth(t), t).toBeLessThanOrEqual(SEARCH_TITLE_MAX_WIDTH);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("論点のページの題名は、幅の上限以内で、重ならない", async () => {
    const { shortTopicName, topicsWithPage } = await import("./topic-pages");
    const titles = topicsWithPage().map((t) => searchTitle(fitTitle("情報Ⅰ ", shortTopicName(findTopic(t.id)!.name), "の用語と練習問題")));
    for (const t of titles) expect(titleWidth(t), t).toBeLessThanOrEqual(SEARCH_TITLE_MAX_WIDTH);
    expect(new Set(titles).size).toBe(titles.length);
  });
});
