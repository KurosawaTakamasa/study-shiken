/*
  review.ts（結果の画面からの逆引き。M-1。docs/spec/19-mini-quiz-backlinks.md）の単体テスト。
  決まり（60%未満の分野をすべて・最大3つ、なければいちばん低い分野1つ、まちがえた問題の分野・論点で残りの枠を埋める、
  同じ記事は1回だけ、記事のない分野は出さない）を、小さな作りものの成績で確かめます。
*/
import { describe, expect, it } from "vitest";

import {
  articlesForDomain,
  MAX_LINKS_PER_GROUP,
  MAX_REVIEW_GROUPS,
  pickReviewGroups,
  tallyByKey,
  WEAK_RATE_THRESHOLD,
  type ReviewArea,
} from "./review";

/**
 * テスト用の分野を作る。記事は、指定がなければ「その分野だけの記事」1本。
 *
 * @param key 分野のキー
 * @param correct 正解数
 * @param total 問題数
 * @param links 記事の slug の並び（省略すると [key]）
 */
function area(key: string, correct: number, total: number, links: string[] = [key]): ReviewArea {
  return { key, label: `分野${key}`, correct, total, links: links.map((s) => ({ href: `/articles/${s}`, title: `記事${s}` })) };
}

describe("pickReviewGroups", () => {
  it("しきい値は 60%（計画書 19 の決まり）", () => {
    expect(WEAK_RATE_THRESHOLD).toBe(0.6);
    expect(MAX_REVIEW_GROUPS).toBe(3);
  });

  it("60%未満が0のときは、満点でない分野のうち、いちばん低い分野を1つだけ出す", () => {
    const areas = [area("a", 4, 5), area("b", 3, 4), area("c", 5, 5)];
    const groups = pickReviewGroups({ areas });
    expect(groups.map((g) => [g.key, g.reason, g.ratePercent])).toEqual([["b", "lowest", 75]]);
  });

  it("全問正解なら何も出さない", () => {
    expect(pickReviewGroups({ areas: [area("a", 5, 5), area("b", 2, 2)], missed: [area("a", 5, 5)] })).toEqual([]);
  });

  it("60%ちょうどは苦手に入れない（未満だけ）", () => {
    const groups = pickReviewGroups({ areas: [area("a", 3, 5), area("b", 2, 5)] });
    expect(groups.map((g) => [g.key, g.reason])).toEqual([["b", "weak"]]);
  });

  it("60%未満が1つなら、それを出し、残りの枠はまちがえた問題の分野で埋める", () => {
    const areas = [area("a", 1, 5), area("b", 4, 5), area("c", 5, 5), area("d", 3, 4)];
    const groups = pickReviewGroups({ areas, missed: areas });
    // a（20%）が苦手。b（80%）・d（75%）はまちがえた問題がある → 低い順に d、b
    expect(groups.map((g) => [g.key, g.reason])).toEqual([
      ["a", "weak"],
      ["d", "missed"],
      ["b", "missed"],
    ]);
  });

  it("60%未満が4つ以上でも、出すのは低い順に3つまで（まちがえた問題の分野で4つめが入り込まない）", () => {
    const areas = [area("a", 2, 5), area("b", 0, 5), area("c", 1, 5), area("d", 1, 4), area("e", 2, 4)];
    const groups = pickReviewGroups({ areas, missed: areas });
    expect(groups).toHaveLength(3);
    // b 0% → c 20% → d 25%（a 40%・e 50% は入らない）
    expect(groups.map((g) => g.key)).toEqual(["b", "c", "d"]);
    expect(groups.every((g) => g.reason === "weak")).toBe(true);
  });

  it("同じ正答率なら、問題の多い分野を先にする", () => {
    const groups = pickReviewGroups({ areas: [area("a", 1, 2), area("b", 2, 4)] });
    expect(groups.map((g) => g.key)).toEqual(["b", "a"]);
  });

  it("記事がない分野は出さず、その枠は次の分野に回す", () => {
    const areas = [area("a", 0, 5, []), area("b", 1, 5), area("c", 2, 5), area("d", 2, 4)];
    const groups = pickReviewGroups({ areas });
    expect(groups.map((g) => g.key)).toEqual(["b", "c", "d"]);
  });

  it("同じ記事は1回だけ出す（上の分野で出した記事は、下の分野で外す。全部外れた分野は出さない）", () => {
    const areas = [area("a", 0, 5, ["x", "y"]), area("b", 1, 5, ["y", "z"]), area("c", 2, 5, ["x"])];
    const groups = pickReviewGroups({ areas });
    expect(groups.map((g) => [g.key, g.links.map((l) => l.href)])).toEqual([
      ["a", ["/articles/x", "/articles/y"]],
      ["b", ["/articles/z"]],
    ]);
  });

  it("exclude に渡した記事（画面のほかの場所にあるもの）は出さない", () => {
    const groups = pickReviewGroups({ areas: [area("a", 0, 5, ["x", "y"])], exclude: ["/articles/x", null] });
    expect(groups[0].links.map((l) => l.href)).toEqual(["/articles/y"]);
  });

  it("1つの分野の記事は MAX_LINKS_PER_GROUP 本まで", () => {
    const groups = pickReviewGroups({ areas: [area("a", 0, 5, ["p", "q", "r", "s"])] });
    expect(groups[0].links).toHaveLength(MAX_LINKS_PER_GROUP);
  });

  it("分野と論点のくくり方が違う試験（情報Ⅰ）：苦手な分野のあとに、まちがえた論点を足す", () => {
    const areas = [area("area-1", 2, 10, ["art1"]), area("area-2", 9, 10, ["art2"])];
    const missed = [area("P05", 0, 4, ["/topics/P05"]), area("P09", 3, 4, ["/topics/P09"])];
    const groups = pickReviewGroups({ areas, missed });
    expect(groups.map((g) => [g.key, g.reason])).toEqual([
      ["area-1", "weak"],
      ["P05", "missed"],
      ["P09", "missed"],
    ]);
  });
});

describe("tallyByKey", () => {
  it("同じキーの点を足し、初めて出た順に並べる", () => {
    const m = tallyByKey([
      { key: "b", correct: 1, total: 1 },
      { key: "a", correct: 0, total: 1 },
      { key: "b", correct: 0, total: 1 },
    ]);
    expect([...m.entries()]).toEqual([
      ["b", { correct: 1, total: 2 }],
      ["a", { correct: 0, total: 1 }],
    ]);
  });
});

describe("articlesForDomain", () => {
  it("その分野を持つ記事を、分野の数が少ない順（同じなら一覧の順）に返す", () => {
    const articles = [
      { slug: "overview", title: "全体" },
      { slug: "domains", title: "出題範囲", relatedDomains: [1, 2, 3] },
      { slug: "one", title: "分野1", relatedDomains: [1] },
      { slug: "onetwo", title: "分野1と2", relatedDomains: [1, 2] },
    ];
    expect(articlesForDomain(articles, 1).map((a) => a.slug)).toEqual(["one", "onetwo", "domains"]);
    expect(articlesForDomain(articles, 4)).toEqual([]);
  });
});
