/*
  用語・論点のページの SNS 用の画像（og-label-image.tsx）の単体テスト。
  同梱のフォントに入っていない字は「□」になってしまうので、すべての用語・論点の名前が、そのまま（「Ⅰ」→「I」だけ直して）描けることを確かめます。
  描けない字が見つかったら、用語の書き方を変えるか、フォントに字を足すかを決めます（og-label-image.tsx の先頭の説明）。
*/
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { areaName } from "@study-shiken/joho1-core/topics";
import { WORDS } from "@study-shiken/joho1-core/words";

import { glyphChecker } from "./font-glyphs";
import { OG_FONT_BOLD, OG_FONT_PATH } from "./og-fonts";
import { ogSafeText as ogSafeTextWith, topicOgTitle as topicOgTitleWith } from "./og-label-image";
import { shortTopicName, topicsWithPage } from "./topic-pages";

// server-only（サーバーの外で読むとエラーにする印）は、テストでは空にする（questions.server.test.ts と同じ）
vi.mock("server-only", () => ({}));

/*
  画像を作るときと同じ太字のフォントから、字を調べる関数を作る。
  画像の部品（og-fonts.ts）の読み方は Next.js の "use cache" を使うので、テスト（Next.js の外）ではディスクから直接読む。
*/
const hasGlyph = glyphChecker(new Uint8Array(readFileSync(join(process.cwd(), "public", OG_FONT_PATH, OG_FONT_BOLD))));
const ogSafeText = (text: string) => ogSafeTextWith(text, hasGlyph);
const topicOgTitle = (id: string, shortName: string) => topicOgTitleWith(id, shortName, hasGlyph);

describe("ogSafeText", () => {
  it("「Ⅰ」は「I」に直す。フォントにない字があれば null", () => {
    expect(ogSafeText("情報Ⅰ")).toBe("情報I");
    expect(ogSafeText("比喩")).toBeNull(); // 「喩」は JIS 第2水準の漢字（同梱のフォントにない）
  });
  it("すべての用語の名前と読みが、そのまま描ける", () => {
    const bad = WORDS.filter((w) => ogSafeText(`${w.term}とは`) === null || ogSafeText(`読み：${w.reading}`) === null).map((w) => w.term);
    expect(bad).toEqual([]);
  });
  it("ページのある論点の題名（描けない字があれば ID）と分野が描ける", () => {
    expect(topicOgTitle("P15", "貪欲法")).toBe("論点 P15");
    const bad = topicsWithPage()
      .filter((t) => ogSafeText(topicOgTitle(t.id, shortTopicName(t.name))) === null || ogSafeText(`分野(${t.area}) ${areaName(t.area)}`) === null)
      .map((t) => t.id);
    expect(bad).toEqual([]);
  });
});
