/*
  ================================================================
  SNS シェアの結果カード（createShareCard・getShareCard）の結合テスト（Cloudflare 移行の CF-4）
  ================================================================
  今の apps/fe/tests/integration/share-card.test.ts（AWS の sandbox に対して流していたもの）の確かめを、D1 に対して流します。
  トークンの署名・期限の細かい場合分けは tests/share-token.test.ts（単体テスト）で確かめているので、ここでは
  「サーバーで本当に断られるか」「カードに個人の情報が入らないか」を中心に確かめます。

    1. ゲスト：トークンでカードを作れる。数値はトークンの中身と同じ。同じトークンなら同じカード、別の採点なら別のカード
    2. 書き換えたトークン・期限を延ばしたトークン・期限切れ・形の違うトークン・どちらも渡さない・両方渡す、は断られ、カードはできない
    3. ログインした人：自分の受験ID でカードを作れる（数値は保存された Attempt と同じ。連続日数・受験日も入る）。
       同じ受験なら同じカード。ほかの人の受験ID・ない受験ID・ゲストが受験ID を渡したときは断られる
    4. カードは userId を持たず、ttl（90日後）がある。getShareCard はだれでも読めて、表示の項目だけを返す。
       ない ID・形の違う ID・ttl を過ぎたカードは null

  ■ 今のテストとの違い
    ゲストのトークンは、採点の操作（submitGuestAttempt。別の組が移す）を呼ばずに、同じ部品 signShareToken と
    テスト用の鍵で作ります。受験の記録（Attempt）・連続日数（UserStats）・受験日（UserSettings）も、表に直接入れます。
    こうすると、このテストはシェアの操作だけを確かめられます。
    今のテストの「一覧・作る・書き換える・消す API がない」の確かめは、この API では「そういう操作の名前を呼ぶと 404」で確かめます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jstDate } from "../../fe/shared/date";
import { isShareId, SHARE_CARD_TTL_DAYS, type ShareCardContent } from "../../fe/shared/share-card";
import { shareIdForAttempt, signShareToken } from "../src/lib/share-token";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

type Created = { shareId: string; card: ShareCardContent };
type ErrorJson = { error: string };

/** テスト用の鍵（tests/helpers.ts で env に入れた値） */
const secret = () => api.env.SHARE_TOKEN_SECRET as string;

/**
 * ゲストの採点の結果に、テスト用の鍵で署名したトークンを作る（submitGuestAttempt が渡すものと同じ形）。
 *
 * @param result 結果の数値（省略なら模擬試験の 600点・12/20問）
 * @param now 署名した時刻（期限切れのトークンを作るときに過去にする）
 */
function guestToken(
  result: Partial<{ setId: string; mode: "mock" | "practice"; score: number | null; correctCount: number; total: number }> = {},
  now = new Date(),
): string {
  return signShareToken(
    { setId: "mock-01", mode: "mock", score: 600, correctCount: 12, total: 20, ...result },
    secret(),
    now,
  );
}

/** トークンの中身（JSON）を書き換える。署名はそのまま（＝偽物になる） */
function tamper(token: string, change: Record<string, unknown>): string {
  const [body, signature] = token.split(".");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  const forged = Buffer.from(JSON.stringify({ ...payload, ...change })).toString("base64url");
  return `${forged}.${signature}`;
}

/** 今日から days 日あとの日本の日付 */
function daysLater(days: number): string {
  return jstDate(new Date(Date.now() + days * 86_400_000));
}

/** 受験の記録（Attempt）を表に直接入れる（提出の操作は別の組が移すため） */
async function insertAttempt(
  id: string,
  userId: string,
  values: { mode: "mock" | "practice"; correctCount: number; total: number; score: number | null },
): Promise<void> {
  const at = new Date().toISOString();
  await api.db
    .prepare(
      `INSERT INTO Attempt (id, userId, setId, mode, correctCount, total, score, durationSec, byCategory, late, submittedAt, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 600, '{}', 0, ?, ?, ?)`,
    )
    .bind(id, userId, values.mode === "mock" ? "mock-01" : "practice-01", values.mode, values.correctCount, values.total, values.score, at, at, at)
    .run();
}

/** 表のカードの行を、そのまま読む（userId がないこと・ttl を確かめるため） */
async function readCardRow(id: string): Promise<Record<string, unknown> | null> {
  return api.db.prepare("SELECT * FROM ShareCard WHERE id = ?").bind(id).first();
}

/** カードの行の数 */
async function countCards(): Promise<number> {
  const row = await api.db.prepare("SELECT COUNT(*) AS n FROM ShareCard").first<{ n: number }>();
  return row?.n ?? 0;
}

describe("1. ゲスト：採点のトークンでカードを作る", () => {
  it("トークンでカードを作ると、数値はトークンの中身と同じで、連続日数・受験日は入らない", async () => {
    const token = guestToken({ score: 720, correctCount: 15, total: 20 });
    const r = await api.call<Created>("createShareCard", { token });
    expect(r.status).toBe(200);
    expect(isShareId(r.json.shareId)).toBe(true);
    expect(r.json.card).toEqual({ mode: "mock", score: 720, correctCount: 15, total: 20, streak: null, daysToExam: null });
  });

  it("ログインした人がトークンで作っても、連続日数・受験日は入らない（トークンの結果はその人の記録ではないため）", async () => {
    const r = await api.call<Created>("createShareCard", { token: guestToken() }, "user-a");
    expect(r.status).toBe(200);
    expect(r.json.card.streak).toBeNull();
    expect(r.json.card.daysToExam).toBeNull();
  });

  it("同じトークンでもう一度作ると、同じカード（ID が同じ・行は増えない）。別の採点のトークンなら別のカード", async () => {
    const first = guestToken({ mode: "practice", score: null, correctCount: 3, total: 5 });
    const x = await api.call<Created>("createShareCard", { token: first });
    const before = await countCards();
    const y = await api.call<Created>("createShareCard", { token: first });
    expect(y.json.shareId).toBe(x.json.shareId);
    expect(await countCards()).toBe(before);

    // 同じセット・同じ点数でも、採点ごとにトークンが違う（毎回違う値 n が入る）ので、カードも別になる
    const second = guestToken({ mode: "practice", score: null, correctCount: 3, total: 5 });
    const z = await api.call<Created>("createShareCard", { token: second });
    expect(z.json.shareId).not.toBe(x.json.shareId);
  });

  it("文字列でない token は、渡さなかったのと同じに扱い、断る", async () => {
    const r = await api.call<ErrorJson>("createShareCard", { token: 123 });
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch("どちらか1つ");
  });
});

describe("2. 偽物のトークン・おかしな引数は断られる", () => {
  it("得点を書き換えたトークンは 400 で断られ、カードはできない", async () => {
    const before = await countCards();
    const forged = tamper(guestToken(), { score: 1000, correctCount: 20 });
    const r = await api.call<ErrorJson>("createShareCard", { token: forged });
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch("シェアの情報が正しくありません");
    expect(await countCards()).toBe(before);
  });

  it("期限を延ばしたトークンも断られる（期限も署名の対象）", async () => {
    const forged = tamper(guestToken(), { exp: 9_999_999_999 });
    const r = await api.call<ErrorJson>("createShareCard", { token: forged });
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch("シェアの情報が正しくありません");
  });

  it("期限（採点から1時間）を過ぎたトークンは、期限切れの文言で断られる", async () => {
    const old = guestToken({}, new Date(Date.now() - 2 * 60 * 60 * 1000));
    const r = await api.call<ErrorJson>("createShareCard", { token: old });
    expect(r.status).toBe(400);
    expect(r.json.error).toMatch("採点から1時間");
  });

  it("別の鍵で署名したトークンは断られる", async () => {
    const other = signShareToken(
      { setId: "mock-01", mode: "mock", score: 1000, correctCount: 20, total: 20 },
      "another-secret-0123456789abcdef",
      new Date(),
    );
    const r = await api.call<ErrorJson>("createShareCard", { token: other });
    expect(r.status).toBe(400);
  });

  it("形の違うトークンは断られる", async () => {
    for (const token of ["abc", "a.b.c", "x".repeat(2000)]) {
      const r = await api.call<ErrorJson>("createShareCard", { token });
      expect(r.status).toBe(400);
      expect(r.json.error).toMatch("シェアの情報が正しくありません");
    }
  });

  it("受験ID とトークンを両方渡す・どちらも渡さないときは 400 で断られる", async () => {
    const both = await api.call<ErrorJson>("createShareCard", { attemptId: "x", token: guestToken() }, "user-a");
    expect(both.status).toBe(400);
    expect(both.json.error).toMatch("どちらか1つ");
    const none = await api.call<ErrorJson>("createShareCard", {});
    expect(none.status).toBe(400);
    expect(none.json.error).toMatch("どちらか1つ");
  });
});

describe("3. ログインした人：自分の受験ID でカードを作る", () => {
  const attemptId = "attempt-share-a-1";

  beforeAll(async () => {
    await insertAttempt(attemptId, "user-a", { mode: "practice", correctCount: 4, total: 6, score: null });
    // 今日学習した（連続3日）・受験日は30日後、という記録を入れておく
    const at = new Date().toISOString();
    await api.db.batch([
      api.db
        .prepare(
          `INSERT INTO UserStats (id, userId, currentStreak, longestStreak, lastStudyDate, createdAt, updatedAt)
           VALUES (?1, ?1, 3, 5, ?2, ?3, ?3)`,
        )
        .bind("user-a", jstDate(new Date()), at),
      api.db
        .prepare("INSERT INTO UserSettings (id, userId, examDate, createdAt, updatedAt) VALUES (?1, ?1, ?2, ?3, ?3)")
        .bind("user-a", daysLater(30), at),
    ]);
  });

  it("本人は受験ID でカードを作れ、数値は保存された結果と同じ。連続日数・受験日までの日数も入る", async () => {
    const r = await api.call<Created>("createShareCard", { attemptId }, "user-a");
    expect(r.status).toBe(200);
    expect(r.json.card).toEqual({ mode: "practice", score: null, correctCount: 4, total: 6, streak: 3, daysToExam: 30 });
    // カードの ID は、受験ID と鍵から決まる
    expect(r.json.shareId).toBe(shareIdForAttempt(attemptId, secret()));
  });

  it("同じ受験なら同じカード。上書きのたびに、連続日数などはその時点の値になる", async () => {
    const x = await api.call<Created>("createShareCard", { attemptId }, "user-a");
    const before = await countCards();
    /*
      最初に作った日時を、わざと昔の値にしておく（上書きで createdAt が書き換わらないことを、
      同じミリ秒に2回呼んでも見分けられるように）
    */
    const old = "2000-01-01T00:00:00.000Z";
    await api.db.prepare("UPDATE ShareCard SET createdAt = ?1, updatedAt = ?1 WHERE id = ?2").bind(old, x.json.shareId).run();
    // 連続日数が途切れた（最後に学習したのが10日前）ことにする
    await api.db.prepare("UPDATE UserStats SET lastStudyDate = ? WHERE id = 'user-a'").bind(daysLater(-10)).run();
    const y = await api.call<Created>("createShareCard", { attemptId }, "user-a");
    expect(y.json.shareId).toBe(x.json.shareId);
    expect(await countCards()).toBe(before);
    // 途切れて 0 日になったときは、カードに入れない（null）
    expect(y.json.card.streak).toBeNull();
    const row = await readCardRow(y.json.shareId);
    expect(row?.streak).toBeNull();
    // createdAt は最初に作ったときのまま、updatedAt は新しくなる
    expect(row?.createdAt).toBe(old);
    expect(String(row?.updatedAt) > old).toBe(true);
  });

  it("模擬試験の受験なら、得点も入る", async () => {
    await insertAttempt("attempt-share-a-mock", "user-a", { mode: "mock", correctCount: 18, total: 20, score: 880 });
    const r = await api.call<Created>("createShareCard", { attemptId: "attempt-share-a-mock" }, "user-a");
    expect(r.json.card).toMatchObject({ mode: "mock", score: 880, correctCount: 18, total: 20 });
  });

  it("ほかの人（B）は、A の受験ID でカードを作れない（ない受験ID と同じ 404 の答え）", async () => {
    const before = await countCards();
    const other = await api.call<ErrorJson>("createShareCard", { attemptId }, "user-b");
    const missing = await api.call<ErrorJson>("createShareCard", { attemptId: "no-such-attempt" }, "user-b");
    expect(other).toEqual({ status: 404, json: { error: "受験の記録が見つかりません" } });
    expect(missing).toEqual(other);
    expect(await countCards()).toBe(before);
  });

  it("モードの入っていない受験（mode が NULL。表の CHECK は NULL を通す）は、ない受験と同じ 404 で、カードはできない", async () => {
    await insertAttempt("attempt-share-a-odd", "user-a", { mode: "mock", correctCount: 1, total: 2, score: 0 });
    await api.db.prepare("UPDATE Attempt SET mode = NULL WHERE id = 'attempt-share-a-odd'").run();
    const before = await countCards();
    const r = await api.call<ErrorJson>("createShareCard", { attemptId: "attempt-share-a-odd" }, "user-a");
    expect(r).toEqual({ status: 404, json: { error: "受験の記録が見つかりません" } });
    expect(await countCards()).toBe(before);
  });

  it("本文に userId を入れても無視される（B が userId: A を名乗っても作れない）", async () => {
    const r = await api.call<ErrorJson>("createShareCard", { attemptId, userId: "user-a" }, "user-b");
    expect(r.status).toBe(404);
  });

  it("ゲストは受験ID でカードを作れない（401 ログインが必要）", async () => {
    const r = await api.call<ErrorJson>("createShareCard", { attemptId });
    expect(r).toEqual({ status: 401, json: { error: "ログインが必要です" } });
  });
});

describe("4. カードの中身と、カードを読む操作", () => {
  it("表のカードには userId の列がなく、ttl は約90日後", async () => {
    const { json } = await api.call<Created>("createShareCard", { token: guestToken() });
    const row = await readCardRow(json.shareId);
    expect(row).not.toBeNull();
    expect(row).not.toHaveProperty("userId");
    const days = ((row?.ttl as number) - Date.now() / 1000) / 86400;
    expect(days).toBeGreaterThan(SHARE_CARD_TTL_DAYS - 1);
    expect(days).toBeLessThanOrEqual(SHARE_CARD_TTL_DAYS);
  });

  it("ゲストもカードを ID で読め、返るのは表示の項目だけ（ttl・日時などは返さない）", async () => {
    const created = await api.call<Created>("createShareCard", { token: guestToken({ score: 540, correctCount: 11 }) });
    const r = await api.call("getShareCard", { id: created.json.shareId });
    expect(r.status).toBe(200);
    expect(r.json).toEqual(created.json.card);
    expect(Object.keys(r.json as object).sort()).toEqual(
      ["correctCount", "daysToExam", "mode", "score", "streak", "total"],
    );
  });

  it("ログインした人の受験のカードも、ほかの人・ゲストが ID で読める（公開のカード）。中に userId は入らない", async () => {
    const id = shareIdForAttempt("attempt-share-a-1", secret());
    const r = await api.call<Record<string, unknown>>("getShareCard", { id }, "user-b");
    expect(r.json).toMatchObject({ mode: "practice", correctCount: 4, total: 6 });
    expect(r.json).not.toHaveProperty("userId");
  });

  it("ない ID・形の違う ID・文字列でない ID は、200 で null", async () => {
    for (const id of ["A".repeat(22), "short", "' OR 1=1 --", 12345, null]) {
      const r = await api.call("getShareCard", { id });
      expect(r).toEqual({ status: 200, json: null });
    }
    expect(await api.call("getShareCard", {})).toEqual({ status: 200, json: null });
  });

  it("ttl を過ぎたカードは、表に残っていても null", async () => {
    const { json } = await api.call<Created>("createShareCard", { token: guestToken() });
    await api.db
      .prepare("UPDATE ShareCard SET ttl = ? WHERE id = ?")
      .bind(Math.floor(Date.now() / 1000) - 1, json.shareId)
      .run();
    expect(await api.call("getShareCard", { id: json.shareId })).toEqual({ status: 200, json: null });
  });

  it("中身が壊れたカードは null（画面が落ちないように）", async () => {
    const id = "B".repeat(22);
    const at = new Date().toISOString();
    await api.db
      .prepare(
        "INSERT INTO ShareCard (id, mode, score, correctCount, total, ttl, createdAt, updatedAt) VALUES (?, 'mock', 100, 30, 20, NULL, ?, ?)",
      )
      .bind(id, at, at)
      .run();
    expect(await api.call("getShareCard", { id })).toEqual({ status: 200, json: null });
  });

  it("一覧・直接作る・書き換える・消す操作はない（404）", async () => {
    for (const op of ["listShareCards", "createShareCardItem", "updateShareCard", "deleteShareCard"]) {
      const r = await app404(op);
      expect(r).toBe(404);
    }
  });
});

/** 操作の名前で呼び、状態番号だけを返す（ない操作の 404 は JSON でないこともあるため、本文は読まない） */
async function app404(op: string): Promise<number> {
  const res = await api.app.request(
    `/v1/${op}`,
    { method: "POST", headers: { "content-type": "application/json", "x-test-user": "user-a" }, body: "{}" },
    api.env,
  );
  return res.status;
}
