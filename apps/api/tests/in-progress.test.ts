/*
  「解いている途中の回」の一覧（2026-12-06）の結合テスト。
    listInProgressSessions（基本情報）・listAifInProgress（AWS AI）・listCertInProgress（CLF・SAA・AIB・SC）・
    getPortalOverview の inProgress（入口のまとめ）
  セッションは、本物の操作（startSession・saveSession など）で作ります。締め切りと「最後に触った日時」だけは、
  時間を待たずに確かめるため、表の行を api.db で直接書き換えます。

  確かめること：
    1. ゲストは使えない（401）
    2. 本人の分だけが返る（他人のセッションは、他人が同じ回を解いていても混ざらない）
    3. 返すのは数だけ（答えた数・全部の数）。選んだ答えの中身・正解・解説は入らない
    4. 提出したもの・締め切りを過ぎたものは出ない。同じ回は、いちばん新しく始めた1つだけ
    5. 最後に触った日時の新しい順
    6. CLF の一覧に SAA の回は出ない（同じ表でも試験で分ける）
    7. 入口は全部の試験をまとめ、リンクは各試験のサイトの絶対 URL
    8. 本文に userId や sessionId を書いても、他人の分は読めない（本文は使わない）
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { InProgressItem } from "../../fe/shared/in-progress";
import type { PortalOverview } from "../../fe/shared/portal-overview";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 正解・解説にだけある項目の名前。これが JSON に含まれていたら、正解・解説が漏れている */
const KEY_FIELDS = /"answer"|"explanation"|"expl"|"choiceNotes"|"keys"|"correct"/;
/** 選んだ答えの中身の項目（一覧には数だけを返すので、入っていてはいけない） */
const ANSWER_FIELDS = /"answers"|"chosen"|"questions"/;

type Started = { sessionId: string; questions: { id: string }[] };

/** 基本情報のセッションを始めて、先頭から n 問に「ア」と答えて保存する */
async function feStart(user: string, setId: string, answered: number): Promise<string> {
  const r = await api.call<Started & { questionIds?: string[] }>("startSession", { setId, minutes: setId.startsWith("mock") ? 100 : null }, user);
  expect(r.status).toBe(200);
  const total = setId.startsWith("mock") ? 20 : 5;
  const answers = Array.from({ length: total }, (_, i) => (i < answered ? "ア" : null));
  const saved = await api.call("saveSession", { sessionId: r.json.sessionId, answers, flags: Array(total).fill(false), current: 0 }, user);
  expect(saved.status).toBe(200);
  return r.json.sessionId;
}

/** AWS AI のセッションを始めて、先頭から n 問に「A」と答えて保存する */
async function aifStart(user: string, setId: string, answered: number): Promise<string> {
  const r = await api.call<Started>("startAifSession", { setId }, user);
  expect(r.status).toBe(200);
  const answers = Object.fromEntries(r.json.questions.slice(0, answered).map((q) => [q.id, ["A"]]));
  expect((await api.call("saveAifSession", { sessionId: r.json.sessionId, answers }, user)).status).toBe(200);
  return r.json.sessionId;
}

/** AWS 認定・支援士のセッションを始めて、先頭から n 問に「A」と答えて保存する */
async function certStart(user: string, exam: string, setId: string, answered: number): Promise<string> {
  const r = await api.call<Started>("startCertSession", { exam, setId }, user);
  expect(r.status).toBe(200);
  const answers = Object.fromEntries(r.json.questions.slice(0, answered).map((q) => [q.id, ["A"]]));
  expect((await api.call("saveCertSession", { exam, sessionId: r.json.sessionId, answers }, user)).status).toBe(200);
  return r.json.sessionId;
}

/** 表の行の「最後に触った日時」を書き換える（並び順を確かめるため） */
async function touch(table: string, sessionId: string, updatedAt: string): Promise<void> {
  await api.db.prepare(`UPDATE ${table} SET updatedAt = ? WHERE id = ?`).bind(updatedAt, sessionId).run();
}

/** 一覧を読む（成功を確かめて、結果を返す） */
async function list(op: string, user: string, body: Record<string, unknown> = {}): Promise<InProgressItem[]> {
  const r = await api.call<InProgressItem[]>(op, body, user);
  expect(r.status, op).toBe(200);
  // 数だけ。答えの中身・正解・解説は入らない
  expect(JSON.stringify(r.json)).not.toMatch(KEY_FIELDS);
  expect(JSON.stringify(r.json)).not.toMatch(ANSWER_FIELDS);
  return r.json;
}

describe("ゲスト", () => {
  it("どの一覧も使えない（401）", async () => {
    for (const [op, body] of [
      ["listInProgressSessions", {}],
      ["listAifInProgress", {}],
      ["listCertInProgress", { exam: "clf" }],
      ["getPortalOverview", {}],
    ] as const) {
      expect((await api.call(op, body)).status, op).toBe(401);
    }
  });

  it("試験の指定がおかしくても、ログインしていなければ先に 401（試験の有無を教えない）", async () => {
    expect((await api.call("listCertInProgress", { exam: "nope" })).status).toBe(401);
  });
});

describe("基本情報（listInProgressSessions）", () => {
  it("本人の途中の回だけを、数だけで、最後に触った順に返す", async () => {
    const me = "ip-fe-me";
    const other = "ip-fe-other";
    const a = await feStart(me, "mock-01", 3);
    const b = await feStart(me, "practice-01", 2);
    // 他人も同じ回を途中まで解いている（混ざってはいけない）
    await feStart(other, "mock-01", 7);
    await touch("ExamSession", a, "2026-12-01T00:00:00.000Z");
    await touch("ExamSession", b, "2026-12-02T00:00:00.000Z");

    const items = await list("listInProgressSessions", me);
    expect(items.map((i) => [i.setId, i.answered, i.total, i.sessionId])).toEqual([
      ["practice-01", 2, 5, b],
      ["mock-01", 3, 20, a],
    ]);
    expect(items[0]).toMatchObject({ exam: "fe", mode: "practice", href: "/sets/practice-01", deadline: null });
    expect(items[1].title).toMatch(/模擬試験/);
    expect(typeof items[1].deadline).toBe("string");

    // 他人の一覧には、他人の分だけ
    const others = await list("listInProgressSessions", other);
    expect(others.map((i) => [i.setId, i.answered])).toEqual([["mock-01", 7]]);
  });

  it("本文に他人の userId・sessionId を書いても、他人の分は返らない", async () => {
    const victim = "ip-fe-victim";
    const sid = await feStart(victim, "mock-03", 4);
    const items = await list("listInProgressSessions", "ip-fe-attacker", { userId: victim, sessionId: sid, setId: "mock-03" });
    expect(items).toEqual([]);
  });

  it("提出したもの・締め切りを過ぎたものは出ない。同じ回は、いちばん新しく始めた1つだけ", async () => {
    const me = "ip-fe-filter";
    const submitted = await feStart(me, "mock-01", 1);
    expect((await api.call("submitAttempt", { sessionId: submitted }, me)).status).toBe(200);
    const expired = await feStart(me, "mock-02", 1);
    await api.db.prepare("UPDATE ExamSession SET deadline = ? WHERE id = ?").bind("2000-01-01T00:00:00.000Z", expired).run();
    const old = await feStart(me, "practice-02", 1);
    await api.db.prepare("UPDATE ExamSession SET startedAt = ? WHERE id = ?").bind("2026-01-01T00:00:00.000Z", old).run();
    const latest = await feStart(me, "practice-02", 4);

    const items = await list("listInProgressSessions", me);
    expect(items.map((i) => [i.setId, i.sessionId, i.answered])).toEqual([["practice-02", latest, 4]]);
  });
});

describe("AWS AI（listAifInProgress）", () => {
  it("本人の途中の回だけを、数だけで返す", async () => {
    const me = "ip-aif-me";
    const s = await aifStart(me, "aif-p1-01", 3);
    await aifStart("ip-aif-other", "aif-p1-01", 5);
    const items = await list("listAifInProgress", me);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ exam: "aif", sessionId: s, setId: "aif-p1-01", answered: 3, total: 10, href: "/sets/aif-p1-01" });
  });
});

describe("AWS 認定・支援士（listCertInProgress）", () => {
  it("試験ごとに分けて、本人の分だけを返す（CLF の一覧に SAA は出ない）", async () => {
    const me = "ip-cert-me";
    const clf = await certStart(me, "clf", "clf-p1-01", 2);
    const saa = await certStart(me, "saa", "saa-p1-01", 6);
    await certStart("ip-cert-other", "clf", "clf-p1-01", 9);

    const clfItems = await list("listCertInProgress", me, { exam: "clf" });
    expect(clfItems.map((i) => [i.exam, i.sessionId, i.answered, i.total])).toEqual([["clf", clf, 2, 10]]);
    const saaItems = await list("listCertInProgress", me, { exam: "saa" });
    expect(saaItems.map((i) => [i.exam, i.sessionId, i.answered])).toEqual([["saa", saa, 6]]);
    // まだ回のない試験・何も解いていない試験は空
    expect(await list("listCertInProgress", me, { exam: "aib" })).toEqual([]);
  });

  it("G検定・Python 3 実践試験の途中の回も返す（2026-12-15 の PY-4 で、空で返していた行を消した）", async () => {
    const me = "ip-cert-gk-pyj";
    const gk = await certStart(me, "gk", "gk-p1-01", 3);
    const pyj = await certStart(me, "pyj", "pyj-p1-01", 4);
    const gkItems = await list("listCertInProgress", me, { exam: "gk" });
    expect(gkItems.map((i) => [i.exam, i.sessionId, i.answered, i.total])).toEqual([["gk", gk, 3, 10]]);
    const pyjItems = await list("listCertInProgress", me, { exam: "pyj" });
    expect(pyjItems.map((i) => [i.exam, i.sessionId, i.answered, i.total])).toEqual([["pyj", pyj, 4, 10]]);
  });

  it("知らない試験は 400", async () => {
    expect((await api.call("listCertInProgress", { exam: "aif" }, "ip-cert-me")).status).toBe(400);
  });
});

describe("入口（getPortalOverview の inProgress）", () => {
  it("全部の試験をまとめて新しい順に返し、リンクは各試験のサイトの絶対 URL。他人の分は入らない", async () => {
    const me = "ip-portal-me";
    const fe = await feStart(me, "mock-05", 5);
    const aif = await aifStart(me, "aif-p2-01", 1);
    const clf = await certStart(me, "clf", "clf-p2-01", 4);
    await feStart("ip-portal-other", "mock-05", 9);
    await touch("ExamSession", fe, "2026-12-03T00:00:00.000Z");
    await touch("AifSession", aif, "2026-12-01T00:00:00.000Z");
    await touch("CertSession", clf, "2026-12-02T00:00:00.000Z");

    const r = await api.call<PortalOverview>("getPortalOverview", {}, me);
    expect(r.status).toBe(200);
    const items = r.json.inProgress ?? [];
    expect(items.map((i) => [i.exam, i.sessionId, i.answered])).toEqual([
      ["fe", fe, 5],
      ["clf", clf, 4],
      ["aif", aif, 1],
    ]);
    for (const item of items) expect(item.href).toMatch(/^https?:\/\/[^/]+\/sets\//);
    expect(JSON.stringify(items)).not.toMatch(KEY_FIELDS);
    expect(JSON.stringify(items)).not.toMatch(ANSWER_FIELDS);
  });
});
