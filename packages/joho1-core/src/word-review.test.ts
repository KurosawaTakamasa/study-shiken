/*
  間をあけてくり返す決まり（word-review.ts）と、4択の作り方（word-quiz.ts）の単体テスト。
  「今日」と乱数の種を決めて渡すので、いつ動かしても同じ結果になります。
*/
import { describe, expect, it } from "vitest";

import { buildQuestion, makeRng, pickDistractors, shuffle } from "./word-quiz";
import {
  addDays,
  applyReview,
  buildQueue,
  isDue,
  isIsoDate,
  localToday,
  MAX_LEVEL,
  requeue,
  summarizeProgress,
  type WordProgress,
} from "./word-review";
import type { Word } from "./word-types";

const TODAY = "2026-11-29";

describe("日付の計算", () => {
  it("日数を足す（月・年をまたぐ。うるう年の2月29日）", () => {
    expect(addDays(TODAY, 1)).toBe("2026-11-30");
    expect(addDays(TODAY, 3)).toBe("2026-12-02");
    expect(addDays("2026-12-30", 7)).toBe("2027-01-06");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("日付の形かどうか（ない日付は false）", () => {
    expect(isIsoDate("2026-11-29")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026/11/29")).toBe(false);
    expect(isIsoDate(20261129)).toBe(false);
  });
  it("端末の時計の今日（地域の時刻のまま年月日にする）", () => {
    expect(localToday(new Date(2027, 0, 17, 23, 59))).toBe("2027-01-17");
  });
});

describe("applyReview：覚えたら1日・3日・7日とあけ、まだなら今日また出す", () => {
  it("初めて「覚えた」→ 段階1・1日後", () => {
    expect(applyReview(undefined, "know", TODAY)).toEqual({ level: 1, due: "2026-11-30", seen: 1, lapses: 0, last: TODAY });
  });
  it("続けて「覚えた」→ 3日後 → 7日後 → いちばん上の段階のまま7日後", () => {
    let p = applyReview(undefined, "know", TODAY);
    p = applyReview(p, "know", "2026-11-30");
    expect(p).toMatchObject({ level: 2, due: "2026-12-03" });
    p = applyReview(p, "know", "2026-12-03");
    expect(p).toMatchObject({ level: 3, due: "2026-12-10" });
    p = applyReview(p, "know", "2026-12-10");
    expect(p).toMatchObject({ level: MAX_LEVEL, due: "2026-12-17", seen: 4 });
  });
  it("「まだ」→ 段階0に戻り、今日のうちにまた出す。まちがえた回数が増える", () => {
    const p = applyReview({ level: 3, due: TODAY, seen: 5, lapses: 1, last: "2026-11-22" }, "again", TODAY);
    expect(p).toEqual({ level: 0, due: TODAY, seen: 6, lapses: 2, last: TODAY });
    expect(isDue(p, TODAY)).toBe(true);
  });
  it("前の値を書き換えない", () => {
    const prev: WordProgress = { level: 1, due: TODAY, seen: 1, lapses: 0, last: "2026-11-28" };
    applyReview(prev, "know", TODAY);
    expect(prev.level).toBe(1);
  });
});

describe("buildQueue：覚えていない用語ほど先に、時期の来ていない用語は出さない", () => {
  const order = ["a", "b", "c", "d", "e", "f"];
  const progress: Record<string, WordProgress> = {
    a: { level: 2, due: "2026-11-28", seen: 2, lapses: 0, last: "2026-11-25" }, // 時期が来ている・段階2
    b: { level: 0, due: TODAY, seen: 1, lapses: 1, last: TODAY }, // 「まだ」・段階0
    c: { level: 1, due: "2026-11-30", seen: 1, lapses: 0, last: TODAY }, // 明日（まだ出さない）
    d: { level: 1, due: "2026-11-27", seen: 1, lapses: 0, last: "2026-11-26" }, // 時期が来ている・段階1
  };
  it("復習（段階の低い順）→ 新しい用語（重要度の順）", () => {
    expect(buildQueue(order, progress, TODAY, { newLimit: 5, max: 20 })).toEqual(["b", "d", "a", "e", "f"]);
  });
  it("新しい用語の数と、全体の数の上限", () => {
    expect(buildQueue(order, progress, TODAY, { newLimit: 1, max: 20 })).toEqual(["b", "d", "a", "e"]);
    expect(buildQueue(order, progress, TODAY, { newLimit: 5, max: 2 })).toEqual(["b", "d"]);
  });
  it("まとめの数", () => {
    expect(summarizeProgress(order, progress, TODAY)).toEqual({ total: 6, learned: 3, mastered: 0, due: 3, fresh: 2 });
  });
});

describe("requeue：「まだ」の用語を少しあとにもう一度入れる", () => {
  it("3枚あとに入れる。残りが少なければ最後に。すでにあれば入れない", () => {
    expect(requeue(["b", "c", "d", "e"], "a")).toEqual(["b", "c", "d", "a", "e"]);
    expect(requeue(["b"], "a")).toEqual(["b", "a"]);
    expect(requeue([], "a")).toEqual(["a"]);
    expect(requeue(["b", "a"], "a")).toEqual(["b", "a"]);
  });
});

/** テスト用の用語を作る */
function w(slug: string, topics: string[], confusables: string[] = []): Word {
  return {
    slug,
    term: `用語${slug}`,
    reading: "ようご",
    meaning: `${slug} の意味`,
    topics,
    example: "例",
    confusables,
    sources: [{ title: "資料", url: "https://example.com/", checked: TODAY }],
  };
}

describe("4択", () => {
  const all = [
    w("target", ["S01"], ["conf"]),
    w("conf", ["S01"], ["target"]),
    w("same-topic", ["S01"]),
    w("shares", ["S02", "S01"]),
    w("same-area", ["S04"]),
    w("other-area", ["P01"]),
    w("other-area2", ["A02"]),
  ];
  it("乱数の種が同じなら同じ並び。シャッフルは中身を変えない", () => {
    expect(shuffle([1, 2, 3, 4, 5], makeRng(1))).toEqual(shuffle([1, 2, 3, 4, 5], makeRng(1)));
    expect(shuffle([1, 2, 3, 4, 5], makeRng(7)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it("誤答は、まちがえやすい用語 → 同じ論点 → 論点が重なる用語の順に選ぶ", () => {
    for (let seed = 0; seed < 20; seed++) {
      const picked = pickDistractors(all[0], all, 3, makeRng(seed)).map((x) => x.slug);
      expect(picked).toEqual(["conf", "same-topic", "shares"]);
    }
    // 4つめ以降は同じ分野（分野(1)）の用語が先
    expect(pickDistractors(all[0], all, 4, makeRng(3)).map((x) => x.slug)[3]).toBe("same-area");
  });
  it("意味から用語：選択肢は用語で、正解の位置が正しい。同じ選択肢は出ない", () => {
    for (let seed = 0; seed < 20; seed++) {
      const q = buildQuestion(all[0], all, "meaning-to-term", makeRng(seed));
      expect(q.prompt).toBe("target の意味");
      expect(q.choices).toHaveLength(4);
      expect(q.choices[q.answerIndex]).toEqual({ slug: "target", text: "用語target" });
      expect(new Set(q.choices.map((c) => c.slug)).size).toBe(4);
    }
  });
  it("用語から意味：選択肢は意味", () => {
    const q = buildQuestion(all[1], all, "term-to-meaning", makeRng(5));
    expect(q.prompt).toBe("用語conf");
    expect(q.choices[q.answerIndex].text).toBe("conf の意味");
  });
  it("用語が4つより少なければ、あるだけの選択肢にする", () => {
    const q = buildQuestion(all[0], all.slice(0, 2), "meaning-to-term", makeRng(1));
    expect(q.choices).toHaveLength(2);
  });
});
