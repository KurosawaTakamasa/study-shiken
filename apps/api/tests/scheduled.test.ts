/*
  定期実行（src/scheduled）の結合テスト（CF-7）。手元の D1 に対して流します。X とメールは偽物を渡すので、本当には投稿・送信しません。
  確かめること：
    - SNS_POST_ENABLED が "true" でなければ、force なしでは投稿しない（切り替えまで、今の AWS と二重に投稿しないため）
    - 予定の日に投稿し、SnsPostLog に投稿の ID が残る。同じ日に2回動かしても、2回めは投稿しない（already）
    - 同時に2つ動いても、投稿は1回だけ
    - 画像を取れずに失敗したら、記録を消し（次の朝にやり直せる）、開発者にメールで知らせる
    - 予定のない日は投稿せず、開発者に知らせる
    - 夜 21:00 の枠（S-2）：曜日の割りふり・承認していない／確認済みでない問題は投稿しない・2回投稿しない・
      予定がない日はメールを送らない・朝の枠の記録とぶつからない
    - 期限を過ぎたシェアのカードだけを消す。知らない時刻の定期実行はエラー
*/

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { cleanupShareCards, CRON_SHARE_CARD_CLEANUP, CRON_SNS_EVENING_POST, CRON_SNS_NOON_POST, runScheduled } from "../src/scheduled";
import { snsDailyPost, snsEveningPost, type SnsPostDeps } from "../src/scheduled/sns-daily-post";
import type { SnsQueueItem } from "@study-shiken/cert-core/sns";
import type { Mail } from "../src/lib/mail";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 予定（queue.json）にある日の、日本の朝 7:30（UTC の前日 22:30） */
const POST_DAY = new Date("2026-11-15T22:30:00Z"); // 日本の 2026-11-16 7:30
/** 予定のない日 */
const NO_ITEM_DAY = new Date("2020-01-01T22:30:00Z");

/** 偽物の部品をそろえる（X に送った回数と、送ったメールを数えられる） */
function fakeDeps(options: { failImage?: boolean } = {}) {
  const mails: Mail[] = [];
  const posts: string[] = [];
  const deps: SnsPostDeps = {
    mailer: async (m) => {
      mails.push(m);
    },
    fetchImage: async () => {
      if (options.failImage) throw new Error("問題の画像を取れませんでした：500");
      return new Uint8Array([137, 80, 78, 71]);
    },
    x: {
      uploadImage: async () => "media-1",
      setAltText: async () => {},
      createPost: async (text) => {
        posts.push(text);
        return `post-${posts.length}`;
      },
    },
  };
  return { deps, mails, posts };
}

/** SNS_POST_ENABLED を変えた env（ほかは helpers と同じ） */
function envWith(enabled: string) {
  return { ...api.env, SNS_POST_ENABLED: enabled };
}

describe("X への今日の1問の投稿", () => {
  it("SNS_POST_ENABLED が true でなければ、force なしでは投稿しない", async () => {
    const f = fakeDeps();
    const r = await snsDailyPost(envWith("false"), f.deps, { now: POST_DAY });
    expect(r).toEqual({ outcome: "disabled" });
    expect(f.posts).toHaveLength(0);
  });

  it("予定の日に投稿し、記録に投稿の ID が残る。2回めは投稿しない", async () => {
    const f = fakeDeps();
    const r = await snsDailyPost(envWith("true"), f.deps, { now: POST_DAY });
    expect(r).toMatchObject({ outcome: "posted", questionId: "sns-0002", postId: "post-1" });
    const row = await api.db.prepare("SELECT platform, questionId, postId FROM SnsPostLog WHERE id = ?").bind("x#sns-0002").first();
    expect(row).toEqual({ platform: "x", questionId: "sns-0002", postId: "post-1" });
    // 投稿の文に、基本情報のサイトのリンクが入る
    expect(f.posts[0]).toContain(api.env.FE_ORIGIN);

    const again = await snsDailyPost(envWith("true"), f.deps, { now: POST_DAY });
    expect(again).toEqual({ outcome: "already", questionId: "sns-0002" });
    expect(f.posts).toHaveLength(1);
    expect(f.mails).toHaveLength(0); // 投稿できたとき・投稿済みのときは知らせない
  });

  it("同時に2つ動いても、投稿は1回だけ", async () => {
    const f = fakeDeps();
    const day = new Date("2026-11-16T22:30:00Z");
    const results = await Promise.all([
      snsDailyPost(envWith("true"), f.deps, { now: day }),
      snsDailyPost(envWith("true"), f.deps, { now: day }),
    ]);
    expect(results.map((r) => r.outcome).sort()).toEqual(["already", "posted"]);
    expect(f.posts).toHaveLength(1);
  });

  it("画像を取れずに失敗したら、記録を消して開発者に知らせ、エラーのまま終わる", async () => {
    const f = fakeDeps({ failImage: true });
    const day = new Date("2026-11-17T22:30:00Z");
    await expect(snsDailyPost(envWith("true"), f.deps, { now: day })).rejects.toThrow(/画像を取れません/);
    const { results } = await api.db.prepare("SELECT id FROM SnsPostLog WHERE postId IS NULL").all();
    expect(results).toEqual([]);
    expect(f.mails).toHaveLength(1);
    expect(f.mails[0].to).toBe(api.env.ADMIN_NOTICE_EMAIL);
    expect(f.mails[0].subject).toMatch(/投稿に失敗しました/);

    // 次に動かしたときは、やり直して投稿できる
    const ok = fakeDeps();
    expect((await snsDailyPost(envWith("true"), ok.deps, { now: day })).outcome).toBe("posted");
  });

  it("予定のない日は投稿せず、開発者に知らせる", async () => {
    const f = fakeDeps();
    const r = await snsDailyPost(envWith("true"), f.deps, { now: NO_ITEM_DAY });
    expect(r).toEqual({ outcome: "no-item" });
    expect(f.posts).toHaveLength(0);
    expect(f.mails[0].subject).toMatch(/予定がありません/);
  });
});

/** 夜の枠の時刻（UTC 12:00 ＝ 日本の 21:00）。2026-12-07 は月曜日（支援士の日） */
const MONDAY_EVENING = new Date("2026-12-07T12:00:00Z");

/** 夜の枠のテスト用の予定1件（月曜の支援士） */
const scItem = (extra: Partial<SnsQueueItem> = {}): SnsQueueItem => ({
  date: "2026-12-07",
  questionId: "sc-sns-0001",
  xText: "【今日の1問】テスト #情報処理安全確保支援士 #情報セキュリティ",
  altText: "テストの画像の説明",
  approved: true,
  ...extra,
});

/** テスト用の問題の状態（sc-sns-0001 は確認済み、sc-sns-0002 は下書き） */
const scStatus = (id: string) => ({ "sc-sns-0001": "reviewed", "sc-sns-0002": "draft" })[id];

describe("X の夜 21:00 の枠（ほかの試験）", () => {
  it("昼の枠は、水曜（DVA）でない日は投稿しない", async () => {
    const f = fakeDeps();
    const saturdayNoon = new Date("2026-12-12T03:00:00Z");
    const r = await snsEveningPost(envWith("true"), f.deps, { now: saturdayNoon, slot: "noon", queue: [scItem({ date: "2026-12-12" })], statusOf: scStatus });
    expect(r).toEqual({ outcome: "no-slot" });
    expect(f.posts).toHaveLength(0);
  });

  it.each([
    { name: "土曜の夜は G検定", now: "2026-12-12T12:00:00Z", slot: "evening" as const, exam: "gk" as const },
    { name: "日曜の夜は Python 実践試験", now: "2026-12-13T12:00:00Z", slot: "evening" as const, exam: "pyj" as const },
    { name: "水曜の昼は DVA", now: "2026-12-09T03:00:00Z", slot: "noon" as const, exam: "dva" as const },
  ])("$name の予定を、そのサイトの画像とリンクで投稿する", async ({ now, slot, exam }) => {
    const f = fakeDeps();
    const origins: string[] = [];
    f.deps.fetchImage = async (origin) => {
      origins.push(origin);
      return new Uint8Array([137, 80, 78, 71]);
    };
    const questionId = `${exam}-sns-0001`;
    const queue = [scItem({ date: now.slice(0, 10), questionId })];
    const r = await snsEveningPost(envWith("true"), f.deps, { now: new Date(now), slot, queue, statusOf: () => "reviewed" });
    expect(r).toEqual({ outcome: "posted", exam, questionId, postId: "post-1" });
    const origin = { gk: api.env.GK_ORIGIN, pyj: api.env.PYJ_ORIGIN, dva: api.env.DVA_ORIGIN }[exam];
    expect(origins).toEqual([origin]);
    expect(f.posts[0]).toContain(`${origin}/q/${questionId}`);
  });

  it("SNS_POST_ENABLED が true でなければ、force なしでは投稿しない", async () => {
    const f = fakeDeps();
    const r = await snsEveningPost(envWith("false"), f.deps, { now: MONDAY_EVENING, queue: [scItem()], statusOf: scStatus });
    expect(r).toEqual({ outcome: "disabled" });
    expect(f.posts).toHaveLength(0);
  });

  it("月曜は支援士の予定を、支援士のサイトの画像とリンクで投稿する。2回めは投稿しない", async () => {
    const f = fakeDeps();
    const origins: string[] = [];
    f.deps.fetchImage = async (origin) => {
      origins.push(origin);
      return new Uint8Array([137, 80, 78, 71]);
    };
    const options = { now: MONDAY_EVENING, queue: [scItem(), scItem({ date: "2026-12-14", questionId: "sc-sns-0003" })], statusOf: scStatus };
    const r = await snsEveningPost(envWith("true"), f.deps, options);
    expect(r).toEqual({ outcome: "posted", exam: "sc", questionId: "sc-sns-0001", postId: "post-1" });
    expect(origins).toEqual([api.env.SC_ORIGIN]);
    expect(f.posts[0]).toContain(`${api.env.SC_ORIGIN}/q/sc-sns-0001`);
    // 記録の ID は試験の名前から始まる問題の ID なので、朝の基本情報（x#sns-0001 など）とぶつからない
    const row = await api.db.prepare("SELECT questionId, postId FROM SnsPostLog WHERE id = ?").bind("x#sc-sns-0001").first();
    expect(row).toEqual({ questionId: "sc-sns-0001", postId: "post-1" });

    const again = await snsEveningPost(envWith("true"), f.deps, options);
    expect(again).toEqual({ outcome: "already", exam: "sc", questionId: "sc-sns-0001" });
    expect(f.posts).toHaveLength(1);
    expect(f.mails).toHaveLength(0);
  });

  it("火曜は CLF の予定を見る（本物の CLF の予定は 2027-01-05 からなので、その前の日付では投稿しない）", async () => {
    const f = fakeDeps();
    const r = await snsEveningPost(envWith("true"), f.deps, { now: new Date("2026-12-08T12:00:00Z") });
    expect(r).toEqual({ outcome: "no-item", exam: "clf" });
    expect(f.posts).toHaveLength(0);
  });

  it("承認していない予定は投稿せず、開発者に知らせる", async () => {
    const f = fakeDeps();
    const day = new Date("2026-12-14T12:00:00Z");
    const r = await snsEveningPost(envWith("true"), f.deps, { now: day, queue: [scItem({ date: "2026-12-14", questionId: "sc-sns-0004", approved: false })], statusOf: scStatus });
    expect(r).toEqual({ outcome: "not-approved", exam: "sc", questionId: "sc-sns-0004" });
    expect(f.posts).toHaveLength(0);
    expect(f.mails[0].subject).toMatch(/承認されていません/);
  });

  it("問題が確認済みでなければ投稿せず、開発者に知らせる", async () => {
    const f = fakeDeps();
    const day = new Date("2026-12-21T12:00:00Z");
    const r = await snsEveningPost(envWith("true"), f.deps, { now: day, queue: [scItem({ date: "2026-12-21", questionId: "sc-sns-0002" })], statusOf: scStatus });
    expect(r).toEqual({ outcome: "not-reviewed", exam: "sc", questionId: "sc-sns-0002" });
    expect(f.posts).toHaveLength(0);
    expect(f.mails[0].subject).toMatch(/確認済みではありません/);
  });

  it("予定がない日は投稿せず、メールも送らない（予定がまだ空のうちに、毎晩メールが届かないように）", async () => {
    const f = fakeDeps();
    const r = await snsEveningPost(envWith("true"), f.deps, { now: new Date("2026-12-28T12:00:00Z"), queue: [scItem()], statusOf: scStatus });
    expect(r).toEqual({ outcome: "no-item", exam: "sc" });
    expect(f.posts).toHaveLength(0);
    expect(f.mails).toHaveLength(0);
  });

  it.each([CRON_SNS_EVENING_POST, CRON_SNS_NOON_POST])("定期実行の時刻（%s）から動かしても、本物の予定が始まる前の日なら、投稿もメールもしない", async (cron) => {
    /*
      本物の予定は 2027-01-04 から。今の時刻のまま動かすと、その日を過ぎてからテストの結果が変わってしまうので、
      時計（Date）だけを 2026-12-30（水曜。夜 AIF・昼 DVA）に止めて確かめる
    */
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-30T03:00:00Z") });
    try {
      const f = fakeDeps();
      await expect(runScheduled(cron, envWith("true"), f.deps)).resolves.toBeUndefined();
      expect(f.posts).toHaveLength(0);
      expect(f.mails).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("シェアのカードの片付け", () => {
  it("期限を過ぎたカードだけを消す", async () => {
    const now = new Date("2026-12-02T00:00:00Z");
    const sec = Math.floor(now.getTime() / 1000);
    const at = now.toISOString();
    for (const [id, ttl] of [
      ["old-card", sec - 10],
      ["new-card", sec + 3600],
    ] as const) {
      await api.db
        .prepare("INSERT INTO ShareCard (id, mode, correctCount, total, ttl, createdAt, updatedAt) VALUES (?, 'mock', 1, 2, ?, ?, ?)")
        .bind(id, ttl, at, at)
        .run();
    }
    expect(await cleanupShareCards(api.db, now)).toBe(1);
    const { results } = await api.db.prepare("SELECT id FROM ShareCard").all();
    expect(results).toEqual([{ id: "new-card" }]);
  });

  it("定期実行の時刻で振り分ける。知らない時刻はエラー", async () => {
    const f = fakeDeps();
    await expect(runScheduled(CRON_SHARE_CARD_CLEANUP, api.env, f.deps)).resolves.toBeUndefined();
    await expect(runScheduled("1 2 3 4 5", api.env, f.deps)).rejects.toThrow(/知らない定期実行/);
  });
});
