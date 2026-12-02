/*
  誤り報告・評価・管理画面（createReport・rateQuestion・listMyRatings・listReports・updateReportStatus・listRatings）の
  結合テスト（CF-4）。今の apps/fe/tests/integration/feedback.test.ts（AWS の sandbox に対して流していたもの）の確かめを、
  D1 に対して流します。

    1. ゲストは報告も評価もできない
    2. 報告：種類・文字数・ない問題は断る／正しい報告は保存される／1分・1日10件の制限／同時に2件送っても1件だけ／
       管理者へのメール／本文の userId は使わない／本人もほかの人も状態を変えられない・一覧を読めない
    3. 評価：星1〜5 だけ／2回目は上書き（1人1問1件）／ほかの人の一覧には出ない
    4. 管理者：すべての報告と評価を読め、報告の状態を変えられる（管理者でない人は 403、ゲストは 401）

  ■ 時刻について
    連続投稿の制限は「サーバーの時計」で決まるので、続けて報告するテストでは、UserStats の lastReportAt を
    表に直接書いて「1時間前に報告した」ことにします（今のテストと同じやり方）。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { jstDate } from "../../fe/shared/date";
import { ratingId, REPORT_COMMENT_MAX } from "../../fe/shared/feedback";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

const QUESTION = "alg-0001"; // 報告・評価に使う問題（同梱した本番の問題にある）
const ADMIN = { id: "admin-1", admin: true } as const;

type ErrorJson = { error: string };

/** 報告を送る */
function report(as: string | undefined, body: Record<string, unknown>) {
  return api.call<{ id: string; createdAt: string } & ErrorJson>("createReport", body, as);
}

/**
 * 「1時間前に報告した」ことにする（1分の制限を外して、続けて報告するテストのため）。
 * count を渡すと、今日の件数もその数にする。
 */
async function reportedAnHourAgo(userId: string, count = 1): Promise<void> {
  const now = new Date();
  const at = now.toISOString();
  await api.db
    .prepare(
      `INSERT INTO UserStats (id, userId, lastReportAt, reportDay, reportCount, createdAt, updatedAt)
       VALUES (?1, ?1, ?2, ?3, ?4, ?5, ?5)
       ON CONFLICT (id) DO UPDATE SET lastReportAt = ?2, reportDay = ?3, reportCount = ?4`,
    )
    .bind(userId, new Date(now.getTime() - 3600_000).toISOString(), jstDate(now), count, at)
    .run();
}

/** 表の Report の行を数える */
async function countReports(): Promise<number> {
  const row = await api.db.prepare("SELECT COUNT(*) AS n FROM Report").first<{ n: number }>();
  return row?.n ?? 0;
}

let reportId = ""; // 「正しい報告は保存される」で作った報告の ID

describe("1. ゲストは送れない", () => {
  it("ゲスト（ログインしていない）は、報告も評価も、本人の評価の一覧も 401", async () => {
    expect((await report(undefined, { questionId: QUESTION, category: "typo", comment: "" })).status).toBe(401);
    expect((await api.call("rateQuestion", { questionId: QUESTION, score: 3 })).status).toBe(401);
    expect((await api.call("listMyRatings", {})).status).toBe(401);
    expect(await countReports()).toBe(0);
  });
});

describe("2. 報告（createReport）", () => {
  it("種類・文字数・ない問題は断られ、どれも回数には数えない", async () => {
    const wrong = await report("member", { questionId: QUESTION, category: "wrong-answer" });
    expect(wrong).toEqual({ status: 400, json: { error: "報告の種類を選んでください" } });

    const long = await report("member", { questionId: QUESTION, category: "other", comment: "あ".repeat(REPORT_COMMENT_MAX + 1) });
    expect(long.status).toBe(400);
    expect(long.json.error).toMatch("500文字まで");

    const blank = await report("member", { questionId: QUESTION, category: "other", comment: "  " });
    expect(blank.status).toBe(400);
    expect(blank.json.error).toMatch("コメントを書いてください");

    const notString = await report("member", { questionId: QUESTION, category: "typo", comment: 123 });
    expect(notString.status).toBe(400);

    for (const questionId of ["no-such-question", "__proto__", 42, undefined]) {
      const missing = await report("member", { questionId, category: "typo", comment: "" });
      expect(missing).toEqual({ status: 404, json: { error: "問題が見つかりません" } });
    }

    // 断られた報告は、保存も、回数の記録もされない
    expect(await countReports()).toBe(0);
    const stats = await api.db.prepare("SELECT * FROM UserStats WHERE id = 'member'").first();
    expect(stats).toBeNull();
    expect(api.mails).toHaveLength(0);
  });

  it("正しい報告は保存され（前後の空白は除く・状態は open）、id と createdAt を返す", async () => {
    // 本文に userId を入れても使わない（だれの報告かはログインの印で決まる）
    const res = await report("member", {
      questionId: QUESTION,
      category: "typo",
      comment: "  3行目の「，」が抜けています  ",
      userId: "someone-else",
      status: "done",
    });
    expect(res.status).toBe(200);
    reportId = res.json.id;
    expect(reportId).toMatch(/^[0-9a-f-]{36}$/);
    expect(Number.isNaN(Date.parse(res.json.createdAt))).toBe(false);

    const row = await api.db.prepare("SELECT * FROM Report WHERE id = ?").bind(reportId).first();
    expect(row).toMatchObject({
      userId: "member",
      questionId: QUESTION,
      category: "typo",
      comment: "3行目の「，」が抜けています",
      status: "open",
      createdAt: res.json.createdAt,
    });

    // 制限の値が UserStats に書かれる（今日の1件め）
    const stats = await api.db
      .prepare("SELECT userId, lastReportAt, reportDay, reportCount FROM UserStats WHERE id = 'member'")
      .first();
    expect(stats).toEqual({
      userId: "member",
      lastReportAt: res.json.createdAt,
      reportDay: jstDate(new Date(res.json.createdAt)),
      reportCount: 1,
    });
  });

  it("管理者にお知らせのメールが1通届く（テキスト・管理画面のリンク・報告者の ID は載せない）", async () => {
    expect(api.mails).toHaveLength(1);
    const mail = api.mails[0];
    expect(mail.to).toBe("admin@example.com");
    expect(mail.subject).toBe(`[誤り報告] ${QUESTION}（誤字・脱字）`);
    expect(mail.text).toContain(`報告ID：${reportId}`);
    expect(mail.text).toContain("3行目の「，」が抜けています");
    expect(mail.text).toContain("http://localhost:3000/admin/reports");
    expect(mail.text).not.toContain("member");
  });

  it("続けて送ると「1分」で断られ（429）、保存も件数の更新もされない", async () => {
    const res = await report("member", { questionId: QUESTION, category: "typo", comment: "もう1件" });
    expect(res.status).toBe(429);
    expect(res.json.error).toMatch("1分ほど時間をおいて");
    expect(await countReports()).toBe(1);
    const stats = await api.db.prepare("SELECT reportCount FROM UserStats WHERE id = 'member'").first();
    expect(stats).toEqual({ reportCount: 1 });
  });

  it("その日に10件送っていれば「1日10件まで」で断られ（429）、件数は増えない", async () => {
    await reportedAnHourAgo("member", 10);
    const res = await report("member", { questionId: QUESTION, category: "typo", comment: "11件目" });
    expect(res.status).toBe(429);
    expect(res.json.error).toMatch("1日10件まで");
    const stats = await api.db.prepare("SELECT reportCount FROM UserStats WHERE id = 'member'").first();
    expect(stats).toEqual({ reportCount: 10 });
  });

  it("1時間前に報告していて今日9件なら、10件めは受け付ける", async () => {
    await reportedAnHourAgo("member", 9);
    const res = await report("member", { questionId: QUESTION, category: "unclear" });
    expect(res.status).toBe(200);
    const stats = await api.db.prepare("SELECT reportCount FROM UserStats WHERE id = 'member'").first();
    expect(stats).toEqual({ reportCount: 10 });
  });

  it("連続学習日数の値は、報告しても消えない（UserStats の同じ行を共有している）", async () => {
    await api.db
      .prepare("UPDATE UserStats SET currentStreak = 3, longestStreak = 5, lastStudyDate = '2026-12-01' WHERE id = 'member'")
      .run();
    await reportedAnHourAgo("member", 1);
    expect((await report("member", { questionId: QUESTION, category: "unclear" })).status).toBe(200);
    const stats = await api.db
      .prepare("SELECT currentStreak, longestStreak, lastStudyDate, reportCount FROM UserStats WHERE id = 'member'")
      .first();
    expect(stats).toEqual({ currentStreak: 3, longestStreak: 5, lastStudyDate: "2026-12-01", reportCount: 2 });
  });

  it("同じ人が同時に2件送っても、受け付けるのは1件だけ（もう1件は 429）", async () => {
    const before = await countReports();
    const results = await Promise.all([
      report("racer", { questionId: QUESTION, category: "typo", comment: "タブ1" }),
      report("racer", { questionId: QUESTION, category: "typo", comment: "タブ2" }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 429]);
    expect(await countReports()).toBe(before + 1);
  });

  it("管理者の宛先の設定が空なら、メールは送らない（報告は受け付ける）", async () => {
    const saved = api.env.ADMIN_NOTICE_EMAIL;
    api.env.ADMIN_NOTICE_EMAIL = "";
    try {
      const mailsBefore = api.mails.length;
      const res = await report("no-mail", { questionId: QUESTION, category: "typo" });
      expect(res.status).toBe(200);
      expect(api.mails).toHaveLength(mailsBefore);
    } finally {
      api.env.ADMIN_NOTICE_EMAIL = saved;
    }
  });

  it("本人も、ほかの人も、報告の一覧を読めず、状態を変えられない（403）", async () => {
    for (const user of ["member", "other"]) {
      expect((await api.call("listReports", {}, user)).status).toBe(403);
      expect((await api.call("updateReportStatus", { id: reportId, status: "done" }, user)).status).toBe(403);
    }
    const row = await api.db.prepare("SELECT status FROM Report WHERE id = ?").bind(reportId).first();
    expect(row).toEqual({ status: "open" });
  });

  it("報告を消す・直接作る操作はない（404）", async () => {
    for (const op of ["deleteReport", "createReportRow", "updateReport"]) {
      expect((await api.call(op, { id: reportId }, "member")).status).toBe(404);
    }
  });
});

describe("3. 評価（rateQuestion・listMyRatings）", () => {
  it("星1〜5 の整数だけを受け付ける（400）", async () => {
    for (const bad of [0, 6, 2.5, "3", null]) {
      const res = await api.call<ErrorJson>("rateQuestion", { questionId: QUESTION, score: bad }, "member");
      expect(res.status).toBe(400);
      expect(res.json.error).toMatch("星1〜5");
    }
    const missing = await api.call("rateQuestion", { questionId: "no-such-question", score: 3 }, "member");
    expect(missing).toEqual({ status: 404, json: { error: "問題が見つかりません" } });
    expect(await api.db.prepare("SELECT * FROM Rating").first()).toBeNull();
  });

  it("2回目は上書きになり（1人1問1件）、createdAt は最初のまま", async () => {
    const first = await api.call("rateQuestion", { questionId: QUESTION, score: 3 }, "member");
    expect(first).toEqual({ status: 200, json: { questionId: QUESTION, score: 3 } });
    const created = await api.db.prepare("SELECT createdAt FROM Rating WHERE id = ?").bind(ratingId("member", QUESTION)).first<{ createdAt: string }>();

    const second = await api.call("rateQuestion", { questionId: QUESTION, score: 5, userId: "other" }, "member");
    expect(second).toEqual({ status: 200, json: { questionId: QUESTION, score: 5 } });

    const { results } = await api.db.prepare("SELECT * FROM Rating WHERE userId = 'member'").all();
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      id: ratingId("member", QUESTION),
      userId: "member",
      questionId: QUESTION,
      score: 5,
      createdAt: created?.createdAt,
    });
  });

  it("本人の評価の一覧は { 問題ID: 星 } で返り、ほかの人の一覧には出ない", async () => {
    await api.call("rateQuestion", { questionId: "alg-0002", score: 2 }, "member");
    expect((await api.call("listMyRatings", {}, "member")).json).toEqual({ [QUESTION]: 5, "alg-0002": 2 });

    await api.call("rateQuestion", { questionId: QUESTION, score: 1 }, "other");
    expect((await api.call("listMyRatings", {}, "other")).json).toEqual({ [QUESTION]: 1 });
    // ほかの人が同じ問題を評価しても、本人の評価は変わらない
    expect((await api.call("listMyRatings", {}, "member")).json).toEqual({ [QUESTION]: 5, "alg-0002": 2 });
    // まだ評価していない人は空
    expect((await api.call("listMyRatings", {}, "nobody")).json).toEqual({});
    // 本文に他人の userId を入れても、読めるのは本人の分だけ（だれの分かはログインの印で決まる）
    expect((await api.call("listMyRatings", { userId: "member" }, "nobody")).json).toEqual({});
    expect((await api.call("listMyRatings", { userId: "other" }, "member")).json).toEqual({ [QUESTION]: 5, "alg-0002": 2 });
  });

  it("ほかの人は、評価の一覧（管理者用）を読めない（403）", async () => {
    expect((await api.call("listRatings", {}, "other")).status).toBe(403);
  });
});

describe("4. 管理者", () => {
  it("ゲストが管理者の操作を呼ぶと 401", async () => {
    expect((await api.call("listReports", {})).status).toBe(401);
    expect((await api.call("updateReportStatus", { id: reportId, status: "done" })).status).toBe(401);
    expect((await api.call("listRatings", {})).status).toBe(401);
  });

  it("すべての報告を新しい順に読める（報告した人の ID は返さない）", async () => {
    const res = await api.call<Record<string, unknown>[]>("listReports", {}, ADMIN);
    expect(res.status).toBe(200);
    expect(res.json).toHaveLength(await countReports());
    const created = res.json.map((r) => r.createdAt as string);
    expect(created).toEqual([...created].sort().reverse());
    const mine = res.json.find((r) => r.id === reportId);
    expect(mine).toEqual({
      id: reportId,
      questionId: QUESTION,
      category: "typo",
      comment: "3行目の「，」が抜けています",
      status: "open",
      createdAt: expect.any(String),
    });
    for (const r of res.json) expect(r).not.toHaveProperty("userId");
  });

  it("報告の状態を変えられる。決まった値でなければ 400、ない id は 404", async () => {
    const ok = await api.call("updateReportStatus", { id: reportId, status: "done" }, ADMIN);
    expect(ok).toEqual({ status: 200, json: { id: reportId, status: "done" } });
    const row = await api.db.prepare("SELECT status FROM Report WHERE id = ?").bind(reportId).first();
    expect(row).toEqual({ status: "done" });

    for (const status of ["closed", "", null, undefined]) {
      expect((await api.call("updateReportStatus", { id: reportId, status }, ADMIN)).status).toBe(400);
    }
    for (const id of ["no-such-report", 123, undefined]) {
      expect((await api.call("updateReportStatus", { id, status: "open" }, ADMIN)).status).toBe(404);
    }
    // 断られた操作で、状態は変わっていない
    expect(await api.db.prepare("SELECT status FROM Report WHERE id = ?").bind(reportId).first()).toEqual({ status: "done" });
  });

  it("すべての評価を [{ questionId, score }] で読める（だれが付けたかは返さない）", async () => {
    const res = await api.call<{ questionId: string; score: number }[]>("listRatings", {}, ADMIN);
    expect(res.status).toBe(200);
    const sorted = [...res.json].sort((a, b) => a.questionId.localeCompare(b.questionId) || a.score - b.score);
    expect(sorted).toEqual([
      { questionId: QUESTION, score: 1 },
      { questionId: QUESTION, score: 5 },
      { questionId: "alg-0002", score: 2 },
    ]);
  });
});
