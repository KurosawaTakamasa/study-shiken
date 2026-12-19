/*
  redirect.ts と index.ts（古い住所 → 新しい住所）のテスト
*/
import { describe, expect, it } from "vitest";

import worker from "./index";
import { newLocationFor } from "./redirect";

describe("newLocationFor", () => {
  it("いちばん上は /clf/ へ", () => {
    expect(newLocationFor(new URL("https://clf.study-shiken.com/"))).toBe("https://study-shiken.com/clf/");
  });
  it("道と問い合わせを引き継ぐ", () => {
    expect(newLocationFor(new URL("https://clf.study-shiken.com/sets/clf-mock-01?from=x"))).toBe(
      "https://study-shiken.com/clf/sets/clf-mock-01?from=x",
    );
  });
  it("知らないホストは null", () => {
    expect(newLocationFor(new URL("https://evil.example.com/"))).toBeNull();
    expect(newLocationFor(new URL("https://fe.study-shiken.com/"))).toBeNull();
  });
});

describe("worker.fetch", () => {
  it("301 で新しい住所へ送る", async () => {
    const res = await worker.fetch(new Request("https://clf.study-shiken.com/articles/clf-overview"));
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://study-shiken.com/clf/articles/clf-overview");
  });
  it("/sw.js は、片付けの中身を 200 で返す", async () => {
    const res = await worker.fetch(new Request("https://clf.study-shiken.com/sw.js"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("javascript");
    expect(await res.text()).toContain("unregister");
  });
  it("知らないホストは 404", async () => {
    const res = await worker.fetch(new Request("https://other.example.com/"));
    expect(res.status).toBe(404);
  });
});
