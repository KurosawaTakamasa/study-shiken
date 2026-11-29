/*
  引っぱって更新の判定（pull-to-refresh-logic.ts）の単体テスト。
  指の動きの数を渡して、「引っぱりとみなすか」「離したら更新するか・確認を出すか」が決まりどおりかを確かめます。
  apps/aif の npm run test（vitest.config.ts の include）から動きます。
*/
import { describe, expect, it } from "vitest";

import {
  classifyGesture,
  isTextEntry,
  PULL_MAX_OFFSET_PX,
  PULL_THRESHOLD_PX,
  pullOffset,
  pullStatus,
  releaseAction,
} from "./pull-to-refresh-logic";

describe("classifyGesture（縦の下向きの動きだけを引っぱりとみなす）", () => {
  it("動きが小さいうちは決めない", () => {
    expect(classifyGesture(3, 5)).toBe("undecided");
  });
  it("下向きで、縦の動きが横より大きければ引っぱり", () => {
    expect(classifyGesture(4, 30)).toBe("pull");
  });
  it("横の動きのほうが大きければ（横の表のスワイプなど）反応しない", () => {
    expect(classifyGesture(40, 20)).toBe("ignore");
  });
  it("上向き（ページを下へ読み進める動き）には反応しない", () => {
    expect(classifyGesture(0, -30)).toBe("ignore");
  });
});

describe("pullStatus と pullOffset（上に出す印）", () => {
  it("決まった量に届くまでは「引っぱって更新」、届いたら「離すと更新」", () => {
    expect(pullStatus(0)).toBe("idle");
    expect(pullStatus(PULL_THRESHOLD_PX - 1)).toBe("pulling");
    expect(pullStatus(PULL_THRESHOLD_PX)).toBe("ready");
  });
  it("印は指の半分だけ動き、決まった位置で止まる", () => {
    expect(pullOffset(40, false)).toBe(20);
    expect(pullOffset(1000, false)).toBe(PULL_MAX_OFFSET_PX);
    expect(pullOffset(-10, false)).toBe(0);
  });
  it("動きを減らす設定のときは、指に合わせて動かさない", () => {
    expect(pullOffset(10, true)).toBe(pullOffset(100, true));
  });
});

describe("releaseAction（離したときにすること）", () => {
  it("引っぱりが足りなければ、何もしない", () => {
    expect(releaseAction(PULL_THRESHOLD_PX - 1, false)).toBe("none");
    expect(releaseAction(PULL_THRESHOLD_PX - 1, true)).toBe("none");
  });
  it("十分に引っぱれば、ふだんはすぐ更新する", () => {
    expect(releaseAction(PULL_THRESHOLD_PX, false)).toBe("reload");
  });
  it("解いている途中なら、確認を出す", () => {
    expect(releaseAction(PULL_THRESHOLD_PX + 20, true)).toBe("confirm");
  });
});

describe("isTextEntry（文字の入力欄では反応しない）", () => {
  it("文字を打つ欄", () => {
    expect(isTextEntry({ tagName: "TEXTAREA" })).toBe(true);
    expect(isTextEntry({ tagName: "INPUT", type: "email" })).toBe(true);
    expect(isTextEntry({ tagName: "input" })).toBe(true); // type を書かない input は文字の欄
    expect(isTextEntry({ tagName: "DIV", isContentEditable: true })).toBe(true);
  });
  it("文字を打たない部品（ボタン・ラジオボタンなど）", () => {
    expect(isTextEntry({ tagName: "BUTTON" })).toBe(false);
    expect(isTextEntry({ tagName: "INPUT", type: "radio" })).toBe(false);
    expect(isTextEntry({ tagName: "INPUT", type: "range" })).toBe(false);
  });
});
