/*
  表示の設定（display-prefs.ts）の決まりのテスト。
  「スマホ・タブレットの見た目か」「暗い表示か」の決まりは、開発者の決定（2026-12-06）そのものなので、表にして確かめる。
*/
import { describe, expect, it } from "vitest";

import { isDarkLook, isMobileLook, parseTheme, parseView } from "./display-prefs";

describe("isMobileLook", () => {
  it("選んでいなければ、幅 1024px 未満でスマホの見た目", () => {
    expect(isMobileLook(null, 390)).toBe(true);
    expect(isMobileLook(null, 768)).toBe(true);
    expect(isMobileLook(null, 1023)).toBe(true);
    expect(isMobileLook(null, 1024)).toBe(false);
  });
  it("「スマートフォン」を選ぶと、PC の幅でもスマホの見た目", () => {
    expect(isMobileLook("sp", 1440)).toBe(true);
  });
  it("「PC」を選ぶと、スマホの幅でも PC の見た目", () => {
    expect(isMobileLook("pc", 390)).toBe(false);
  });
});

describe("isDarkLook", () => {
  it("「暗い」を選べば、PC の見た目でも暗い", () => {
    expect(isDarkLook("dark", false, false)).toBe(true);
  });
  it("「明るい」を選べば、端末が暗い設定でも明るい", () => {
    expect(isDarkLook("light", true, true)).toBe(false);
  });
  it("端末に合わせるときは、スマホ・タブレットの見た目のときだけ暗くする（PC は今のまま）", () => {
    expect(isDarkLook(null, true, true)).toBe(true);
    expect(isDarkLook(null, true, false)).toBe(false);
    expect(isDarkLook(null, false, true)).toBe(false);
  });
});

describe("parseView・parseTheme", () => {
  it("知らない値は「選んでいない」とみなす", () => {
    expect(parseView("tablet")).toBeNull();
    expect(parseView("sp")).toBe("sp");
    expect(parseTheme("blue")).toBeNull();
    expect(parseTheme("dark")).toBe("dark");
  });
});
