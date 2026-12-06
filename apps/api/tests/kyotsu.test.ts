/*
  共通テスト（情報Ⅰ・生物）の記録をアカウントに保存する・読み込む操作（getKyotsuRecords・saveKyotsuRecords。G-6）の結合テスト。
  手元の D1（Miniflare。tests/helpers.ts）に対して流し、表の中身まで確かめます。
    - ログインしていなければ 401（記録を確かめる前に断る）
    - 本人の分だけ（ほかの人の記録は読めない・書きかえられない。本文の userId は使わない）
    - site は2つだけ、キーは扱い方（apps/joho1・apps/bio の src/lib/backup-spec.ts）にあるものだけ
    - 大きさの上限（1キー 256KB・本文全体）
    - 壊れた JSON・形の違う中身（形の違う要素は捨てて保存する）
    - 保存は「合わせる」（2台の端末から保存しても、前の記録が消えない）
  退会で消えることは tests/auth.test.ts の「退会」で確かめています。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { MAX_KYOTSU_BODY_LENGTH, MAX_KYOTSU_RECORD_BYTES } from "../src/lib/kyotsu";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 情報Ⅰのキー（apps/joho1/src/lib/backup-spec.ts） */
const J = { records: "joho1.guest-records.v1", words: "joho1.word-progress.v1", single: "joho1.single-record.v1" } as const;
/** 生物のキー（apps/bio/src/lib/backup-spec.ts） */
const B = { history: "study-shiken-bio-history-v1", words: "study-shiken-bio-words-v1", single: "study-shiken-bio-single-v1" } as const;

/** 情報Ⅰの回の記録を1件作る */
const rec = (setId: string, at: string) => ({ setId, title: `回 ${setId}`, earned: 60, points: 100, sections: [], at });

type SaveResult = { site: string; savedAt: string; counts: { key: string; label: string; count: number }[] };
type GetResult = { site: string; savedAt: string | null; records: Record<string, unknown>; counts: { key: string; count: number }[] };

/** counts を「キー → 数」の表にする（比べやすくするため） */
const countsOf = (counts: { key: string; count: number }[]) => Object.fromEntries(counts.map((c) => [c.key, c.count]));

describe("ログインと本人の分", () => {
  it("ログインしていなければ、読むのも保存するのも 401", async () => {
    expect((await api.call("getKyotsuRecords", { site: "joho1" })).status).toBe(401);
    const r = await api.call("saveKyotsuRecords", { site: "joho1", records: { [J.records]: [rec("j1-mock-01", "2026-12-01T00:00:00.000Z")] } });
    expect(r.status).toBe(401);
    // 何も書かれていない
    expect((await api.db.prepare("SELECT count(*) AS n FROM KyotsuRecord").first<{ n: number }>())?.n).toBe(0);
  });

  it("まだ保存していなければ、空と savedAt: null が返る", async () => {
    const r = await api.call<GetResult>("getKyotsuRecords", { site: "joho1" }, "user-a");
    expect(r).toEqual({ status: 200, json: { site: "joho1", savedAt: null, records: {}, counts: [] } });
  });

  it("保存した記録を、本人は読める。ほかの人には見えず、本文の userId を書いても他人の分は読めない", async () => {
    const save = await api.call<SaveResult>(
      "saveKyotsuRecords",
      { site: "joho1", records: { [J.records]: [rec("j1-mock-01", "2026-12-01T00:00:00.000Z")], [J.words]: { bit: { level: 1, due: "2026-12-08", seen: 1, lapses: 0, last: "2026-12-05" } } } },
      "user-a",
    );
    expect(save.status).toBe(200);
    expect(save.json.site).toBe("joho1");
    expect(countsOf(save.json.counts)).toEqual({ [J.records]: 1, [J.words]: 1, [J.single]: 0 });

    const mine = await api.call<GetResult>("getKyotsuRecords", { site: "joho1" }, "user-a");
    expect(mine.json.savedAt).toBe(save.json.savedAt);
    expect(mine.json.records[J.records]).toEqual([rec("j1-mock-01", "2026-12-01T00:00:00.000Z")]);
    expect(Object.keys(mine.json.records).sort()).toEqual([J.records, J.words].sort());

    // ほかの人（user-b）には、user-a の記録は見えない。本文に userId を書いても無視される
    const other = await api.call<GetResult>("getKyotsuRecords", { site: "joho1", userId: "user-a" }, "user-b");
    expect(other.json).toEqual({ site: "joho1", savedAt: null, records: {}, counts: [] });

    // user-b が本文に userId: "user-a" を書いて保存しても、user-b の行になる（user-a の記録は変わらない）
    await api.call("saveKyotsuRecords", { site: "joho1", userId: "user-a", records: { [J.records]: [] } }, "user-b");
    const rows = await api.db.prepare("SELECT userId FROM KyotsuRecord WHERE userId = 'user-b'").all();
    expect(rows.results.length).toBe(1);
    const again = await api.call<GetResult>("getKyotsuRecords", { site: "joho1" }, "user-a");
    expect(again.json.records[J.records]).toEqual([rec("j1-mock-01", "2026-12-01T00:00:00.000Z")]);
  });

  it("サイトが違えば別の記録（情報Ⅰの記録は、生物では読めない）", async () => {
    const bio = await api.call<GetResult>("getKyotsuRecords", { site: "bio" }, "user-a");
    expect(bio.json.records).toEqual({});
  });
});

describe("保存は「合わせる」", () => {
  it("2台めの端末から保存しても、前の記録は消えず、同じ記録は重ならない", async () => {
    const user = "user-merge";
    const a = rec("j1-mock-01", "2026-12-01T00:00:00.000Z");
    const b = rec("j1-mock-02", "2026-12-02T00:00:00.000Z");
    await api.call("saveKyotsuRecords", { site: "joho1", records: { [J.records]: [a], [J.single]: [{ id: "j1-0001", correct: true, at: "2026-12-01T01:00:00.000Z" }] } }, user);
    // 2台め：a と同じ記録と、新しい b
    const r = await api.call<SaveResult>("saveKyotsuRecords", { site: "joho1", records: { [J.records]: [b, a] } }, user);
    expect(countsOf(r.json.counts)).toEqual({ [J.records]: 2, [J.words]: 0, [J.single]: 1 });
    const got = await api.call<GetResult>("getKyotsuRecords", { site: "joho1" }, user);
    // 新しい順
    expect(got.json.records[J.records]).toEqual([b, a]);
    // 送らなかったキー（1問ずつ）は、前のまま
    expect(got.json.records[J.single]).toEqual([{ id: "j1-0001", correct: true, at: "2026-12-01T01:00:00.000Z" }]);
  });

  it("生物も同じ（用語は、新しいほうを残す）", async () => {
    const user = "user-bio";
    const old = { box: 1, due: 1, right: 1, wrong: 0, last: 100 };
    const nw = { box: 2, due: 2, right: 2, wrong: 0, last: 200 };
    await api.call("saveKyotsuRecords", { site: "bio", records: { [B.words]: { dna: nw } } }, user);
    await api.call("saveKyotsuRecords", { site: "bio", records: { [B.words]: { dna: old, atp: old } } }, user);
    const got = await api.call<GetResult>("getKyotsuRecords", { site: "bio" }, user);
    expect(got.json.records[B.words]).toEqual({ dna: nw, atp: old });
  });
});

describe("届いた記録の確かめ", () => {
  it("site は joho1・bio だけ", async () => {
    for (const site of ["fe", "", undefined, 1, "JOHO1"]) {
      const r = await api.call("saveKyotsuRecords", { site, records: { [J.records]: [] } }, "user-c");
      expect(r.status).toBe(400);
      expect((await api.call("getKyotsuRecords", { site }, "user-c")).status).toBe(400);
    }
  });

  it("知らないキー・ほかのサイトのキーが1つでもあれば、何も保存しない", async () => {
    const unknown = await api.call("saveKyotsuRecords", { site: "joho1", records: { [J.records]: [], "ss-display": "dark" } }, "user-c");
    expect(unknown.status).toBe(400);
    const otherSite = await api.call("saveKyotsuRecords", { site: "joho1", records: { [B.history]: [] } }, "user-c");
    expect(otherSite.status).toBe(400);
    // __proto__ という名前のキーも、知らないキーとして断る
    const proto = await api.call("saveKyotsuRecords", '{"site":"joho1","records":{"__proto__":[]}}', "user-c");
    expect(proto.status).toBe(400);
    expect((await api.db.prepare("SELECT count(*) AS n FROM KyotsuRecord WHERE userId = 'user-c'").first<{ n: number }>())?.n).toBe(0);
  });

  it("records が空・まとまりでなければ 400", async () => {
    for (const records of [{}, [], "x", null, undefined]) {
      expect((await api.call("saveKyotsuRecords", { site: "joho1", records }, "user-c")).status).toBe(400);
    }
  });

  it("壊れた JSON の本文は 400", async () => {
    expect((await api.call("saveKyotsuRecords", '{"site":"joho1","records":{', "user-c")).status).toBe(400);
    expect((await api.call("getKyotsuRecords", "{壊れた", "user-c")).status).toBe(400);
  });

  it("形の違う要素は捨てて保存する（画面が localStorage を読むときと同じ parse）", async () => {
    const good = rec("j1-mock-03", "2026-12-03T00:00:00.000Z");
    const r = await api.call<SaveResult>(
      "saveKyotsuRecords",
      { site: "joho1", records: { [J.records]: [good, { setId: 1 }, "x", null], [J.words]: "形の違う中身" } },
      "user-d",
    );
    expect(r.status).toBe(200);
    expect(countsOf(r.json.counts)[J.records]).toBe(1);
    const row = await api.db.prepare(`SELECT payload FROM KyotsuRecord WHERE userId = 'user-d' AND "key" = ?`).bind(J.records).first<{ payload: string }>();
    expect(JSON.parse(row!.payload)).toEqual([good]);
    const words = await api.db.prepare(`SELECT payload FROM KyotsuRecord WHERE userId = 'user-d' AND "key" = ?`).bind(J.words).first<{ payload: string }>();
    expect(JSON.parse(words!.payload)).toEqual({});
  });

  it("1キーが 256KB を超えると 413 で、何も保存しない", async () => {
    // 用語の表を、1キーの上限を超える大きさにする（1語 60バイトほど × 5000語 ≒ 300KB）
    const big: Record<string, unknown> = {};
    for (let i = 0; i < 5000; i++) big[`word-${i}`] = { level: 1, due: "2026-12-08", seen: 1, lapses: 0, last: "2026-12-05" };
    expect(JSON.stringify(big).length).toBeGreaterThan(MAX_KYOTSU_RECORD_BYTES);
    const r = await api.call("saveKyotsuRecords", { site: "joho1", records: { [J.words]: big } }, "user-e");
    expect(r.status).toBe(413);
    expect((await api.db.prepare("SELECT count(*) AS n FROM KyotsuRecord WHERE userId = 'user-e'").first<{ n: number }>())?.n).toBe(0);
  });

  it("本文全体が上限を超えると、中身を読まずに 413", async () => {
    const body = JSON.stringify({ site: "joho1", records: { [J.records]: [] }, pad: "x".repeat(MAX_KYOTSU_BODY_LENGTH) });
    expect((await api.call("saveKyotsuRecords", body, "user-e")).status).toBe(413);
  });

  it("読む操作の本文は、ほかの操作と同じ上限（10万文字）", async () => {
    const body = JSON.stringify({ site: "joho1", pad: "x".repeat(100_001) });
    expect((await api.call("getKyotsuRecords", body, "user-e")).status).toBe(400);
  });
});
