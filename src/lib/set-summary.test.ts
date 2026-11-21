/*
  src/lib/set-summary.ts（セットの内訳と、開始画面の説明文）の単体テスト。

  前半は、小さな見本のデータで、数え方と並び方を確かめます。
  後半は、本物のセット（content/sets/sets.json）と問題本文（content/questions/body/）を読んで、
  すべてのページ（40ページ以上）の説明文が重ならないこと（内訳が同じ回どうしは回の番号だけが違う形を認める。2026-11-21）と、
  検索結果で切れない長さ（120文字以内）に収まることを確かめます（2026-11-18 の SEO の更新のねらい）。
  src/lib/sets.ts は "server-only"（サーバー側でだけ読み込める印）が付いていてテストから読み込めないので、
  ここではファイルを直接読みます。読むのは本文（body）だけで、正解（key）は読みません。
*/
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { isGuestSet } from "../../shared/guest-access";
import { setsFileSchema } from "../../shared/types/set-schema";
import {
  DESCRIPTION_MAX_LENGTH,
  featureSubCategoryLimit,
  setFeatureText,
  setPageDescription,
  summarizeSet,
  type SetSummary,
  type SummaryInput,
} from "./set-summary";

/** 見本の問題（分野・細かい分野・難易度だけ） */
const SAMPLE: SummaryInput[] = [
  { category: "algorithm", subCategory: "sort", difficulty: 2 },
  { category: "algorithm", subCategory: "array", difficulty: 1 },
  { category: "algorithm", subCategory: "sort", difficulty: 3 },
  { category: "algorithm", subCategory: "tree-graph", difficulty: 2 },
  { category: "security", subCategory: "auth", difficulty: 2 },
];

describe("summarizeSet（内訳を数える）", () => {
  it("細かい分野を、分野ごとに、多い順（同じ数なら型の定義の順）に並べる", () => {
    const s = summarizeSet(SAMPLE);
    expect(s.groups.map((g) => [g.category, g.count])).toEqual([
      ["algorithm", 4],
      ["security", 1],
    ]);
    // 整列 2問が先頭。配列と木・グラフは同じ1問なので、型の定義の順（array → tree-graph）
    expect(s.groups[0].subCategories.map((r) => [r.label, r.count])).toEqual([
      ["整列", 2],
      ["配列", 1],
      ["木・グラフ", 1],
    ]);
  });

  it("難易度は、基礎・標準・応用の順に、0問のものも含めて数える", () => {
    expect(summarizeSet(SAMPLE).difficulties.map((d) => [d.label, d.count])).toEqual([
      ["基礎", 1],
      ["標準", 3],
      ["応用", 1],
    ]);
    expect(summarizeSet([SAMPLE[0]]).difficulties.map((d) => d.count)).toEqual([0, 1, 0]);
  });

  it("問題のない分野は、まとまりを作らない", () => {
    expect(summarizeSet(SAMPLE.slice(0, 4)).groups.map((g) => g.category)).toEqual(["algorithm"]);
  });
});

describe("setFeatureText（特徴の文）", () => {
  it("書ききれないときは「おもな分野は…など」、全部書けるときは「分野は…」", () => {
    const s = summarizeSet(SAMPLE);
    expect(setFeatureText(s, 2)).toBe("おもな分野は整列2問、配列1問など。難易度は基礎1問・標準3問・応用1問。");
    expect(setFeatureText(s, 5)).toBe(
      "分野は整列2問、配列1問、木・グラフ1問、認証・アクセス制御1問。難易度は基礎1問・標準3問・応用1問。",
    );
  });

  it("0問の難易度は書かない", () => {
    expect(setFeatureText(summarizeSet([SAMPLE[0]]), 5)).toBe("分野は整列1問。難易度は標準1問。");
  });
});

// ----------------------------------------------------------------
// 本物のセットで確かめる
// ----------------------------------------------------------------

const ROOT = process.cwd();
const SETS = setsFileSchema.parse(JSON.parse(fs.readFileSync(path.join(ROOT, "content", "sets", "sets.json"), "utf8"))).sets;

/** 問題本文から、内訳に使う3つの値だけを読む */
function readInput(id: string): SummaryInput {
  const body = JSON.parse(fs.readFileSync(path.join(ROOT, "content", "questions", "body", `${id}.json`), "utf8"));
  return { category: body.category, subCategory: body.subCategory, difficulty: body.difficulty };
}

/**
 * 説明文どうしを比べるときの「内訳」を、比べやすい1つの文字列にする（下のテストの説明を参照）。
 * JSON.stringify ＝ 値を文字列にする関数。文字列にすると、中身が同じかを === で比べられます。
 *
 * @param summary セットの内訳（summarizeSet の結果）
 * @returns 分野ごとの問題数・細かい分野の問題数の並び・難易度ごとの問題数をまとめた文字列
 */
function summaryShape(summary: SetSummary): string {
  return JSON.stringify({
    groups: summary.groups.map((g) => ({
      category: g.category,
      count: g.count,
      subCounts: g.subCategories.map((s) => s.count), // 多い順に並んでいる（summarizeSet）
    })),
    difficulties: summary.difficulties.map((d) => d.count),
  });
}

describe("本物のセットの説明文", () => {
  const rows = SETS.map((set) => {
    const summary = summarizeSet(set.questionIds.map(readInput));
    return {
      id: set.id,
      title: set.title,
      questionCount: set.questionIds.length,
      summary,
      // 画面（src/app/sets/[setId]/page.tsx の generateMetadata）と同じ引数で作る
      description: setPageDescription({
        title: set.title,
        summary,
        maxSubCategories: featureSubCategoryLimit(set.mode),
        guestOk: isGuestSet(set),
      }),
    };
  });

  it("模擬試験と練習のセットがすべてある（40ページ以上）", () => {
    expect(rows.length).toBeGreaterThanOrEqual(40);
  });

  it("内訳の合計が、セットの問題数と同じになる", () => {
    for (const r of rows) {
      const bySub = r.summary.groups.reduce((n, g) => n + g.subCategories.reduce((m, s) => m + s.count, 0), 0);
      const byDiff = r.summary.difficulties.reduce((n, d) => n + d.count, 0);
      expect([r.id, bySub, byDiff]).toEqual([r.id, r.questionCount, r.questionCount]);
    }
  });

  it("説明文がページごとに違う", () => {
    expect(new Set(rows.map((r) => r.description)).size).toBe(rows.length);
  });

  /*
    説明文には「第◯回」が入るので、それだけでも文は違います。
    ここでは、セットの名前を除いた部分（特徴の文など）が、内訳の違うセットどうしで違うことを確かめます。

    ■ 内訳が同じセットどうしは、同じでもよい（2026-11-21 の開発者の決定。docs/spec/00-overview.md の Q6）
      模擬試験 第11〜16回は、アルゴリズムの細かい分野ごとの問題数と、難易度ごとの問題数がまったく同じになるように組んでいます
      （違うのは、1問ずつのセキュリティの分野の顔ぶれだけ）。
      説明文に出してよいのは内訳（分野・難易度の数）だけで、テーマ名は出さない決まりです
      （src/lib/set-summary.ts の先頭。解く前に中身が分かってしまうため）。
      そのため、内訳が同じ回は、どう書いても「第◯回」のほかは同じ文になります。
      それでも、ページの題名（title）・見出し（h1）・本文の回の番号は回ごとに違い、出てくる問題も違うので、
      検索エンジンは別のページとして扱えます。そこで「回の番号だけが違う形」を認めることにしました。

    ■ 内訳が違うセットどうしは、違わなければいけない
      内訳が違うのに説明文が同じなら、分野の書き方（多い順・上限の数など）が足りず、
      回ごとの違いを説明文に出せていないということです。これは直すべきなので、ここで見つけます。

    ■ ここで比べる「内訳」（summaryShape）
      分野（アルゴリズム・セキュリティ）ごとの問題数、細かい分野の問題数の並び（例：3・2・2・1・1…）、
      難易度ごとの問題数、の3つです。1問ずつの細かい分野の「名前」までは比べません。
      模擬試験の説明文は、多い順に4個まで書いて残りを「など」にする決まり（featureSubCategoryLimit）なので、
      1問ずつで同じ数の分野（第11〜16回ではセキュリティの4問）は、名前が違っても説明文には出てこないからです。
      数の並びまで同じなら、今の書き方では区別のしようがなく、Q6 の決定で認めた「回の番号だけが違う形」になります。
      逆に、たとえば一方にだけ2問の分野があるのに説明文が同じなら、書き方を直せば区別できるので、このテストで落とします。
  */
  it("セットの名前を除いた部分は、内訳が同じセットどうしのほかは、ページごとに違う", () => {
    // 名前を除いた説明文 → 最初に見つけたセット（id と内訳）
    const seen = new Map<string, { id: string; summaryKey: string }>();
    for (const r of rows) {
      const rest = r.description.replace(r.title, "");
      const summaryKey = summaryShape(r.summary);
      const other = seen.get(rest);
      if (other) {
        expect(
          summaryKey,
          `${r.id} と ${other.id} は内訳が違うのに、説明文がセットの名前のほかは同じです：${rest}`,
        ).toBe(other.summaryKey);
      } else {
        seen.set(rest, { id: r.id, summaryKey });
      }
    }
  });

  /*
    上の決まりで説明文が同じになってよいのは「名前を除いた部分」だけです。
    名前（第◯回）まで含めた説明文と、セットの名前そのものは、すべてのページで違うことも確かめます。
  */
  it("内訳が同じセットどうしも、セットの名前は違う", () => {
    expect(new Set(rows.map((r) => r.title)).size).toBe(rows.length);
  });

  /*
    説明文が長すぎると、検索結果で後ろ（「会員登録なしでも解けます」「全問に解説つき」）が切れます。
    分野の名前の長さは回ごとに違うので、本物の全セットで確かめます。
  */
  it(`どの説明文も ${DESCRIPTION_MAX_LENGTH} 文字以内で、最後まで書かれている`, () => {
    for (const r of rows) {
      expect([r.id, r.description.length <= DESCRIPTION_MAX_LENGTH], r.description).toEqual([r.id, true]);
      expect(r.description.endsWith("全問に解説つき。"), r.description).toBe(true);
    }
  });
});

describe("setPageDescription（説明文の長さの調整）", () => {
  // 名前の長い分野ばかりの、架空の内訳（5分野）
  const LONG: SummaryInput[] = [
    { category: "algorithm", subCategory: "oop", difficulty: 1 },
    { category: "algorithm", subCategory: "control", difficulty: 2 },
    { category: "algorithm", subCategory: "numeric", difficulty: 2 },
    { category: "algorithm", subCategory: "stack-queue", difficulty: 3 },
    { category: "security", subCategory: "network", difficulty: 2 },
  ];

  it("上限を超えるときは、分野の数を減らして上限に収める", () => {
    const summary = summarizeSet(LONG);
    const text = setPageDescription({ title: "練習 第99回", summary, maxSubCategories: 5, guestOk: true });
    expect(text.length).toBeLessThanOrEqual(DESCRIPTION_MAX_LENGTH);
    expect(text).toContain("など。");
    expect(text.endsWith("無料で、会員登録なしでも解けます。全問に解説つき。")).toBe(true);
  });

  it("上限に収まるときは、分野をすべて書く", () => {
    const summary = summarizeSet(SAMPLE);
    const text = setPageDescription({ title: "練習 第1回", summary, maxSubCategories: 5, guestOk: false });
    expect(text).toBe(
      "基本情報技術者試験 科目Bの練習 第1回。分野は整列2問、配列1問、木・グラフ1問、認証・アクセス制御1問。" +
        "難易度は基礎1問・標準3問・応用1問。ログインして無料で解けます。全問に解説つき。",
    );
  });
});
