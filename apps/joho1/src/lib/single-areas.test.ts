/*
  1問ずつの「分野をいくつでも選ぶ」ための道具（src/lib/single-areas.ts の parseAreas・areasLabel）の単体テスト。
  今までのリンク（?area=1）が同じ意味のまま読めること、複数（?area=1,3）が読めることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { areasLabel, parseAreas } from "./single-areas";

describe("parseAreas（URL の ?area= を読む）", () => {
  it("?area= がなければ、すべての分野", () => {
    expect(parseAreas(null)).toEqual([1, 2, 3, 4]);
  });
  it("今までの1つの分野の形（?area=3）は、その分野だけ", () => {
    expect(parseAreas("3")).toEqual([3]);
  });
  it("複数（?area=3,1）は、分野の順にそろえて読む。重なりや知らない値は捨てる", () => {
    expect(parseAreas("3,1,3,9")).toEqual([1, 3]);
  });
  it("読める値がなければ、すべての分野（今までの「知らない値はすべて」と同じ）", () => {
    expect(parseAreas("x")).toEqual([1, 2, 3, 4]);
    expect(parseAreas("")).toEqual([1, 2, 3, 4]);
  });
});

describe("areasLabel（出題範囲の呼び名）", () => {
  it("すべて・1つ・2つ以上・0", () => {
    expect(areasLabel([1, 2, 3, 4])).toBe("すべての分野");
    expect(areasLabel([3])).toBe("分野(3) コンピュータとプログラミング");
    expect(areasLabel([1, 3])).toBe("2つの分野（分野(1) 情報社会の問題解決、分野(3) コンピュータとプログラミング）");
    expect(areasLabel([])).toBe("分野を選んでいません");
  });
});
