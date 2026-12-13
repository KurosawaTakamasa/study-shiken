/*
  入口のホームの並べ方（portal-home.ts）の単体テスト（2026-12-14）。
*/

import { describe, expect, it } from "vitest";

import { arrangeByLayout, parsePortalHomeLayout, readPortalHomeLayout } from "./portal-home";
import type { PortalExamId } from "./portal-overview";

const items = (...ids: PortalExamId[]) => ids.map((exam) => ({ exam }));

describe("arrangeByLayout", () => {
  it("並べ方がなければ、渡された順のまま", () => {
    expect(arrangeByLayout(items("aif", "fe"), null)).toEqual(items("aif", "fe"));
  });

  it("order の順に並べ、hidden の試験は外す", () => {
    expect(arrangeByLayout(items("aif", "fe", "gk", "sc"), { order: ["gk", "sc", "fe", "aif"], hidden: ["sc"] })).toEqual(items("gk", "fe", "aif"));
  });

  it("order にない試験（あとで始めた試験）は、渡された順でいちばん下に出る", () => {
    expect(arrangeByLayout(items("clf", "fe", "saa", "gk"), { order: ["gk", "fe"], hidden: [] })).toEqual(items("gk", "fe", "clf", "saa"));
  });

  it("元の配列は変えない", () => {
    const src = items("aif", "fe");
    arrangeByLayout(src, { order: ["fe", "aif"], hidden: [] });
    expect(src).toEqual(items("aif", "fe"));
  });
});

describe("parsePortalHomeLayout", () => {
  it("正しい形はそのまま返す", () => {
    expect(parsePortalHomeLayout({ order: ["fe"], hidden: ["gk"] })).toEqual({ order: ["fe"], hidden: ["gk"] });
  });

  it.each([null, "x", { order: ["zz"], hidden: [] }, { order: ["fe", "fe"], hidden: [] }, { order: [], hidden: "fe" }, { order: Array(8).fill("fe"), hidden: [] }])(
    "形の違う値は断る（%j）",
    (v) => {
      expect(() => parsePortalHomeLayout(v)).toThrow();
    },
  );
});

describe("readPortalHomeLayout", () => {
  it("空や壊れた文字は null", () => {
    expect(readPortalHomeLayout(null)).toBeNull();
    expect(readPortalHomeLayout("{")).toBeNull();
    expect(readPortalHomeLayout('{"order":["zz"],"hidden":[]}')).toBeNull();
  });

  it("保存した文字を並べ方に戻す", () => {
    expect(readPortalHomeLayout('{"order":["sc"],"hidden":[]}')).toEqual({ order: ["sc"], hidden: [] });
  });
});
