/*
  定期実行（src/scheduled）の結合テスト（CF-7）。手元の D1 に対して流します。X とメールは偽物を渡すので、本当には投稿・送信しません。
  確かめること：
    - SNS_POST_ENABLED が "true" でなければ、force なしでは投稿しない（切り替えまで、今の AWS と二重に投稿しないため）
    - 予定の日に投稿し、SnsPostLog に投稿の ID が残る。同じ日に2回動かしても、2回めは投稿しない（already）
    - 同時に2つ動いても、投稿は1回だけ
    - 画像を取れずに失敗したら、記録を消し（次の朝にやり直せる）、開発者にメールで知らせる
    - 予定のない日は投稿せず、開発者に知らせる
    - 期限を過ぎたシェアのカードだけを消す。知らない時刻の定期実行はエラー
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { cleanupShareCards, CRON_SHARE_CARD_CLEANUP, runScheduled } from "../src/scheduled";
import { snsDailyPost, type SnsPostDeps } from "../src/scheduled/sns-daily-post";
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
