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
  it("PM-3 で移した試験も、それぞれの住所へ（G検定・Python は住所の名前が試験の ID と違う）", () => {
    expect(newLocationFor(new URL("https://aib.study-shiken.com/mock"))).toBe("https://study-shiken.com/aib/mock");
    expect(newLocationFor(new URL("https://saa.study-shiken.com/mock"))).toBe("https://study-shiken.com/saa/mock");
    expect(newLocationFor(new URL("https://sc.study-shiken.com/mock"))).toBe("https://study-shiken.com/sc/mock");
    expect(newLocationFor(new URL("https://gkentei.study-shiken.com/mock"))).toBe("https://study-shiken.com/gkentei/mock");
    expect(newLocationFor(new URL("https://python-jissen.study-shiken.com/mock"))).toBe("https://study-shiken.com/python-jissen/mock");
    expect(newLocationFor(new URL("https://aif.study-shiken.com/mock"))).toBe("https://study-shiken.com/aif/mock");
  });
  it("PM-4 で移した基本情報・情報Ⅰ・生物も、それぞれの住所へ", () => {
    expect(newLocationFor(new URL("https://fe.study-shiken.com/"))).toBe("https://study-shiken.com/fe/");
    expect(newLocationFor(new URL("https://fe.study-shiken.com/q/sns-0001?utm_source=x"))).toBe("https://study-shiken.com/fe/q/sns-0001?utm_source=x");
    expect(newLocationFor(new URL("https://joho1.study-shiken.com/words/array"))).toBe("https://study-shiken.com/joho1/words/array");
    expect(newLocationFor(new URL("https://bio.study-shiken.com/history"))).toBe("https://study-shiken.com/bio/history");
  });
  it("基本情報の前の規約・ポリシーは、入口のページへ1回で送る（2回の転送にしない）", () => {
    expect(newLocationFor(new URL("https://fe.study-shiken.com/legal/terms"))).toBe("https://study-shiken.com/legal/terms");
    expect(newLocationFor(new URL("https://fe.study-shiken.com/legal/privacy?x=1"))).toBe("https://study-shiken.com/legal/privacy?x=1");
    // ほかのサイトの /legal/… は、ふつうどおり頭を付ける（そのサイトには規約のページがないので、404 になる）
    expect(newLocationFor(new URL("https://aif.study-shiken.com/legal/terms"))).toBe("https://study-shiken.com/aif/legal/terms");
  });
  it("知らないホストは null", () => {
    expect(newLocationFor(new URL("https://evil.example.com/"))).toBeNull();
    expect(newLocationFor(new URL("https://study-shiken.com/"))).toBeNull();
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
