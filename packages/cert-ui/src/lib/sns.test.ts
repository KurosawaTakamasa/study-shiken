/*
  答えのページ（/q/<ID>）の決まり（sns.ts・sns-proxy.ts・sns-image.tsx の文字の大きさ）の単体テスト（S-2）。
  確かめること：
    - 配信の問題の ID だけを出す（練習・模擬試験の問題の ID・ほかの試験の ID は出さない）。本番では確認済みだけ
    - 採点は、出してよい問題・正しい形の答えのときだけ、正解・解説を返す
    - Proxy：出せない ID は 404 の画面へ、配信の当日までは noindex
    - 画像の文字の大きさは、長い問題ほど小さくなる
*/
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SnsBody, SnsKey } from "@study-shiken/cert-core/sns";

import { createSnsContent, gradeSnsAnswer, NO_SNS_YET, snsStaticParams } from "./sns";
import { fitFontSize } from "./sns-image";
import { jstToday, snsProxyResponse } from "./sns-proxy";

/** テスト用の本文 */
const body = (id: string, status: SnsBody["status"] = "reviewed", extra: Partial<SnsBody> = {}): SnsBody => ({
  id,
  exam: "clf",
  domain: 1,
  topic: "テーマ",
  level: "basic",
  status,
  question: "問題文",
  choices: ["一", "二", "三", "四"],
  answerCount: 1,
  ...extra,
});
const BODIES = [body("clf-sns-0001"), body("clf-sns-0002", "draft"), body("clf-0001")];
const KEYS: SnsKey[] = [{ id: "clf-sns-0001", answer: ["C"], explanation: "解説", choiceNotes: [["C", "正しい"]] }];
const getKey = (id: string) => KEYS.find((k) => k.id === id);
/** 2026-12-08（火）に clf-sns-0001 を配信する予定 */
const QUEUE = [{ date: "2026-12-08", questionId: "clf-sns-0001", xText: "x #AWS認定 #クラウドプラクティショナー", altText: "a", approved: true }];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("出してよい問題", () => {
  it("本番では、配信の問題の ID で確認済みのものだけ", () => {
    vi.stubEnv("NODE_ENV", "production");
    const c = createSnsContent("clf", BODIES, QUEUE);
    expect(c.getPublicBody("clf-sns-0001")?.id).toBe("clf-sns-0001");
    expect(c.getPublicBody("clf-sns-0002")).toBeUndefined(); // 下書き
    expect(c.getPublicBody("clf-0001")).toBeUndefined(); // 練習・模擬試験の問題の ID
    expect(c.getPublicBody("sc-sns-0001")).toBeUndefined(); // ほかの試験
    expect(c.publicIds()).toEqual(["clf-sns-0001"]);
  });

  it("開発サーバーでは、下書きも見た目を確かめるために出す（練習の問題の ID は出さない）", () => {
    vi.stubEnv("NODE_ENV", "development");
    const c = createSnsContent("clf", BODIES, QUEUE);
    expect(c.getPublicBody("clf-sns-0002")?.id).toBe("clf-sns-0002");
    expect(c.getPublicBody("clf-0001")).toBeUndefined();
  });

  it("出してよい問題がないときは、ビルドのために代わりの ID を1つ返す", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(snsStaticParams(createSnsContent("clf", [body("clf-sns-0002", "draft")], []))).toEqual([{ questionId: NO_SNS_YET }]);
  });

  it("形の違う予定は読まない", () => {
    expect(() => createSnsContent("clf", BODIES, [{ ...QUEUE[0], questionId: "clf-0001" }])).toThrow();
  });
});

describe("採点", () => {
  it("出してよい問題・正しい形の答えのときだけ、正解・解説を返す", () => {
    vi.stubEnv("NODE_ENV", "production");
    const c = createSnsContent("clf", BODIES, QUEUE);
    expect(gradeSnsAnswer(c, getKey, "clf-sns-0001", ["C"])).toEqual({
      ok: true,
      correct: true,
      selected: ["C"],
      answer: ["C"],
      expl: [{ t: "p", text: "解説" }],
      choiceNotes: [["C", "正しい"]],
    });
    expect(gradeSnsAnswer(c, getKey, "clf-sns-0001", ["A"])).toMatchObject({ ok: true, correct: false });
    expect(gradeSnsAnswer(c, getKey, "clf-0001", ["A"])).toEqual({ ok: false }); // 練習の問題の正解は引き出せない
    expect(gradeSnsAnswer(c, getKey, "clf-sns-0002", ["A"])).toEqual({ ok: false }); // 本番で下書き
    expect(gradeSnsAnswer(c, getKey, "clf-sns-0001", ["ア"])).toEqual({ ok: false });
    expect(gradeSnsAnswer(c, getKey, 1, ["A"])).toEqual({ ok: false });
  });
});

describe("Proxy", () => {
  // 本番と同じ決まりで見る（下書きは出さない）。afterEach で元に戻るので、テストごとに入れ直す
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
  });
  const c = createSnsContent("clf", BODIES, QUEUE);
  const req = (path: string) => new NextRequest(new URL(path, "https://clf.example"));
  /** 日本の日付 day の正午 */
  const at = (day: string) => new Date(`${day}T03:00:00Z`);

  it("/q でない URL は見ない", () => {
    expect(snsProxyResponse(req("/sets/clf-mock-01"), c, "/__nf")).toBeNull();
  });

  it("出せない ID は 404 の画面へ回す", () => {
    for (const id of ["clf-0001", "clf-sns-0002", "clf-sns-9999", "nope"]) {
      const r = snsProxyResponse(req(`/q/${id}`), c, "/__nf");
      expect(r?.headers.get("x-middleware-rewrite")).toContain("/__nf");
    }
  });

  it("配信の当日までは noindex、翌日から外す", () => {
    expect(snsProxyResponse(req("/q/clf-sns-0001"), c, "/__nf", at("2026-12-08"))?.headers.get("X-Robots-Tag")).toBe("noindex, follow");
    expect(snsProxyResponse(req("/q/clf-sns-0001"), c, "/__nf", at("2026-12-09"))?.headers.get("X-Robots-Tag")).toBeNull();
  });

  it("日本の日付は、UTC の 15:00 で次の日になる", () => {
    expect(jstToday(new Date("2026-12-08T14:59:00Z"))).toBe("2026-12-08");
    expect(jstToday(new Date("2026-12-08T15:00:00Z"))).toBe("2026-12-09");
  });
});

describe("画像の文字の大きさ", () => {
  it("短い問題は大きく、長い問題は小さく（16px より小さくはしない）", () => {
    const short = fitFontSize(body("clf-sns-0001"));
    const long = fitFontSize(body("clf-sns-0001", "reviewed", { question: "長い問題文。".repeat(40), choices: Array(4).fill("長い選択肢の文。".repeat(8)) }));
    expect(short).toBe(30);
    expect(long).toBeLessThan(short);
    expect(long).toBeGreaterThanOrEqual(16);
  });
});
