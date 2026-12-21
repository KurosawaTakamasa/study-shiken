/*
  migrate.ts（ゲストの記録の引き継ぎのページ。2026-12-21。docs/spec/23-path-migration.md の PM-4）のテスト。
  ページのスクリプトは、まねの localStorage と親の窓を用意して、new Function（文字の JavaScript を関数にする道具）で実際に動かして確かめる。
  スクリプトの中の window は、関数の引数として、まねのものを渡す。
*/
import { describe, expect, it } from "vitest";

import worker from "./index";
import { migrateResponse, migrateScript } from "./migrate";

/** まねの localStorage（key(i)・length・getItem だけ） */
function fakeStorage(entries: Record<string, string>) {
  const keys = Object.keys(entries);
  return { length: keys.length, key: (i: number) => keys[i] ?? null, getItem: (k: string) => entries[k] ?? null };
}

/**
 * スクリプトを動かし、親へ送った知らせを集める。
 *
 * @param script ページのスクリプト
 * @param storage まねの localStorage（読むと投げるときは "throw"）
 * @returns 送った知らせ（中身と送り先）の一覧
 */
function run(script: string, storage: ReturnType<typeof fakeStorage> | "throw") {
  const sent: { data: unknown; targetOrigin: string }[] = [];
  const parent = { postMessage: (data: unknown, targetOrigin: string) => sent.push({ data, targetOrigin }) };
  const window = {
    parent,
    get localStorage() {
      if (storage === "throw") throw new Error("使えない");
      return storage;
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-implied-eval -- テストで、ページのスクリプトをそのまま動かすため
  new Function("window", script)(window);
  return sent;
}

describe("migrateScript（ページのスクリプト）", () => {
  it("決まった頭の鍵だけを集めて、study-shiken.com にだけ送る", () => {
    const sent = run(
      migrateScript("kamokub:"),
      fakeStorage({ "kamokub:exam-date": "2027-04-19", "kamokub:last-result:fe-a-01": "{}", "ss-theme": "dark", "other": "x" }),
    );
    expect(sent).toHaveLength(1);
    expect(sent[0].targetOrigin).toBe("https://study-shiken.com");
    expect(JSON.parse(JSON.stringify(sent[0].data))).toEqual({
      type: "ss-migrate",
      items: { "kamokub:exam-date": "2027-04-19", "kamokub:last-result:fe-a-01": "{}" },
    });
  });
  it("記録がなければ、空のまま送る（新しい住所の側は、済みの印だけ付ける）", () => {
    const sent = run(migrateScript("joho1."), fakeStorage({ "ss-view": "simple" }));
    expect(JSON.parse(JSON.stringify(sent[0].data))).toEqual({ type: "ss-migrate", items: {} });
  });
  it("localStorage が読めないときは、何も送らない（「記録なし」と伝えないため）", () => {
    expect(run(migrateScript("kamokub:"), "throw")).toEqual([]);
  });
});

describe("migrateResponse（/__migrate の応答）", () => {
  it("基本情報・情報Ⅰ・生物の古い住所だけ、それぞれの鍵の頭を埋めたページを返す", async () => {
    for (const [host, prefix] of [
      ["fe.study-shiken.com", "kamokub:"],
      ["joho1.study-shiken.com", "joho1."],
      ["bio.study-shiken.com", "study-shiken-bio-"],
    ]) {
      const res = migrateResponse(new URL(`https://${host}/__migrate`));
      expect(res, host).not.toBeNull();
      expect(await res!.text()).toContain(`var prefix=${JSON.stringify(prefix)};`);
    }
  });
  it("ほかの試験の古い住所・ほかの道では null（ふつうの 301 へ進む）", () => {
    expect(migrateResponse(new URL("https://clf.study-shiken.com/__migrate"))).toBeNull();
    expect(migrateResponse(new URL("https://fe.study-shiken.com/__migrate/x"))).toBeNull();
    expect(migrateResponse(new URL("https://fe.study-shiken.com/mock"))).toBeNull();
  });
});

describe("worker.fetch の /__migrate", () => {
  it("fe の古い住所は 200 で、枠で開けるのは study-shiken.com だけ・取っておかせない", async () => {
    const res = await worker.fetch(new Request("https://fe.study-shiken.com/__migrate"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors https://study-shiken.com");
    expect(res.headers.get("content-security-policy")).not.toMatch(/frame-ancestors[^;]*\*/);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-frame-options")).toBeNull();
    const html = await res.text();
    expect(html).toContain('"https://study-shiken.com")');
    expect(html).not.toContain('"*"');
  });
  it("ほかの試験の古い住所の /__migrate は、ふつうに 301", async () => {
    const res = await worker.fetch(new Request("https://clf.study-shiken.com/__migrate"));
    expect(res.status).toBe(301);
  });
  it("fe の古い住所の /sw.js は、今までどおり片付けの中身", async () => {
    const res = await worker.fetch(new Request("https://fe.study-shiken.com/sw.js"));
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("unregister");
  });
});
