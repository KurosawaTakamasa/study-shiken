/*
  base-path.ts（住所の頭を扱う関数）のテスト。
  basePath を使わないアプリ（"")では、今までと同じ道が返ることを特に確かめる。
*/
import { describe, expect, it } from "vitest";

import { normalizeBasePath, stripBasePath, withBasePath } from "./base-path";

describe("normalizeBasePath", () => {
  it("空・undefined・'/' は ''", () => {
    expect(normalizeBasePath(undefined)).toBe("");
    expect(normalizeBasePath("")).toBe("");
    expect(normalizeBasePath("/")).toBe("");
  });
  it("頭の '/' を足し、最後の '/' を外す", () => {
    expect(normalizeBasePath("clf")).toBe("/clf");
    expect(normalizeBasePath("/clf/")).toBe("/clf");
    expect(normalizeBasePath("/python-jissen")).toBe("/python-jissen");
  });
});

describe("withBasePath", () => {
  it("頭が '' なら、そのまま（今までと同じ）", () => {
    expect(withBasePath("/api/v1/getSet", "")).toBe("/api/v1/getSet");
    expect(withBasePath("/", "")).toBe("/");
  });
  it("頭を付ける", () => {
    expect(withBasePath("/api/v1/getSet", "/clf")).toBe("/clf/api/v1/getSet");
    expect(withBasePath("/", "/clf")).toBe("/clf/");
    expect(withBasePath("/sw.js", "/clf")).toBe("/clf/sw.js");
  });
});

describe("stripBasePath", () => {
  it("頭が '' なら、そのまま", () => {
    expect(stripBasePath("/api/v1/getSet", "")).toBe("/api/v1/getSet");
  });
  it("頭を外す", () => {
    expect(stripBasePath("/clf/api/v1/getSet", "/clf")).toBe("/api/v1/getSet");
    expect(stripBasePath("/clf", "/clf")).toBe("/");
  });
  it("頭が付いていない道・似た名前の道は、そのまま", () => {
    expect(stripBasePath("/api/v1/getSet", "/clf")).toBe("/api/v1/getSet");
    expect(stripBasePath("/clfx/api", "/clf")).toBe("/clfx/api");
  });
});
