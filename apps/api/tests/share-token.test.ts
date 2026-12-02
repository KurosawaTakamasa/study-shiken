/*
  apps/api/src/lib/share-token.ts（CF-4 で Lambda から移したもの。シェア用の署名つきトークンと、カードの ID）の単体テスト。

  確かめること
    - 作ったトークンは、同じ鍵で確かめると通り、中身がそのまま取り出せる
    - 中身や署名を1文字でも書き換えると通らない（偽の点数のカードを作れない）
    - 別の鍵では通らない
    - 1時間を過ぎると期限切れになる
    - 形のおかしい文字列・長すぎる文字列は断る
    - カードの ID は、同じ受験・同じトークンなら同じ、違えば違う。鍵が違えば違う
  鍵はテスト用の値で、本物の鍵ではありません。
*/
import { describe, expect, it } from "vitest";

import { isShareId, SHARE_TOKEN_TTL_SEC } from "../../fe/shared/share-card";
import { shareIdForAttempt, shareIdForToken, signShareToken, verifyShareToken } from "../src/lib/share-token";

const SECRET = "test-secret-for-unit-tests";
const NOW = new Date("2026-11-23T03:00:00Z");
const RESULT = { setId: "mock-01", mode: "mock" as const, score: 700, correctCount: 14, total: 20 };

/** 秒をずらした時刻 */
const later = (sec: number) => new Date(NOW.getTime() + sec * 1000);

/** base64url の中身を書き換えたトークンを作る（署名はそのまま） */
function tamper(token: string, change: (p: Record<string, unknown>) => void): string {
  const [body, sig] = token.split(".");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Record<string, unknown>;
  change(payload);
  return `${Buffer.from(JSON.stringify(payload)).toString("base64url")}.${sig}`;
}

describe("signShareToken / verifyShareToken", () => {
  it("作ったトークンは通り、中身がそのまま取り出せる", () => {
    const r = verifyShareToken(signShareToken(RESULT, SECRET, NOW), SECRET, NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.payload).toMatchObject({ v: 1, ...RESULT, exp: NOW.getTime() / 1000 + SHARE_TOKEN_TTL_SEC });
  });

  it("練習（得点が null）のトークンも通る", () => {
    const r = verifyShareToken(
      signShareToken({ ...RESULT, mode: "practice", score: null }, SECRET, NOW),
      SECRET,
      NOW,
    );
    expect(r.ok && r.payload.score).toBe(null);
  });

  it("同じ結果でも、作るたびに違うトークンになる（ゲストどうしでカードが重ならない）", () => {
    expect(signShareToken(RESULT, SECRET, NOW)).not.toBe(signShareToken(RESULT, SECRET, NOW));
  });

  it("中身の点数を書き換えると通らない", () => {
    const forged = tamper(signShareToken(RESULT, SECRET, NOW), (p) => {
      p.score = 1000;
      p.correctCount = 20;
    });
    expect(verifyShareToken(forged, SECRET, NOW)).toEqual({ ok: false, reason: "invalid" });
  });

  it("期限を書き換えて延ばすことはできない", () => {
    const forged = tamper(signShareToken(RESULT, SECRET, NOW), (p) => {
      p.exp = (p.exp as number) + 365 * 86400;
    });
    expect(verifyShareToken(forged, SECRET, later(SHARE_TOKEN_TTL_SEC + 1)).ok).toBe(false);
  });

  it("署名を書き換えると通らない", () => {
    const token = signShareToken(RESULT, SECRET, NOW);
    const last = token.at(-1) === "A" ? "B" : "A";
    expect(verifyShareToken(token.slice(0, -1) + last, SECRET, NOW)).toEqual({ ok: false, reason: "invalid" });
  });

  it("別の鍵では通らない", () => {
    expect(verifyShareToken(signShareToken(RESULT, SECRET, NOW), "another-secret", NOW).ok).toBe(false);
  });

  it("1時間ちょうどで期限切れ、その1秒前までは通る", () => {
    const token = signShareToken(RESULT, SECRET, NOW);
    expect(verifyShareToken(token, SECRET, later(SHARE_TOKEN_TTL_SEC - 1)).ok).toBe(true);
    expect(verifyShareToken(token, SECRET, later(SHARE_TOKEN_TTL_SEC))).toEqual({ ok: false, reason: "expired" });
  });

  it("形のおかしい文字列・長すぎる文字列は断る", () => {
    for (const bad of ["", "abc", "a.b.c", ".", "x".repeat(2000), `${"x".repeat(600)}.${"y".repeat(600)}`]) {
      expect(verifyShareToken(bad, SECRET, NOW)).toEqual({ ok: false, reason: "invalid" });
    }
  });
});

describe("shareIdForAttempt / shareIdForToken（カードの ID）", () => {
  it("同じ受験なら同じ ID、違う受験なら違う ID", () => {
    expect(shareIdForAttempt("attempt-1", SECRET)).toBe(shareIdForAttempt("attempt-1", SECRET));
    expect(shareIdForAttempt("attempt-1", SECRET)).not.toBe(shareIdForAttempt("attempt-2", SECRET));
  });

  it("鍵が違えば ID も違う（鍵を知らない人は、受験ID から ID を計算できない）", () => {
    expect(shareIdForAttempt("attempt-1", SECRET)).not.toBe(shareIdForAttempt("attempt-1", "another-secret"));
  });

  it("受験とトークンで同じ文字列を使っても、ID は重ならない（目的を混ぜて計算している）", () => {
    expect(shareIdForAttempt("same", SECRET)).not.toBe(shareIdForToken("same", SECRET));
  });

  it("ID は isShareId の形（英数字と - _ の22文字）", () => {
    const r = verifyShareToken(signShareToken(RESULT, SECRET, NOW), SECRET, NOW);
    if (!r.ok) throw new Error("トークンが通らない");
    expect(isShareId(shareIdForAttempt("attempt-1", SECRET))).toBe(true);
    expect(isShareId(shareIdForToken(r.signature, SECRET))).toBe(true);
  });
});
