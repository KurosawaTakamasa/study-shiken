/*
  記録の移し替え（scripts/migrate/lib/transform.ts。CF-9）のテスト。
  確かめること：
    - 真偽値は 0・1、JSON は文字列に（配列のままでも、文字列でも受け付ける）。D1 にない項目は捨てて数える
    - 日時がない項目は、ほかの日時で埋める。学習日記の id は "<userId>#<日付>" にそろえる
    - 型の違う値は、黙って入れずにエラーにする
    - 利用者：UNCONFIRMED・重なるメールアドレスは移さない。admin は role に
    - 作った SQL が、本物と同じ D1 の表（CHECK・UNIQUE）にそのまま入る。2回流しても重ならない。
      利用者を流し直しても、もう移った人のパスワードの記録（account）が消えない
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  chunkStatements,
  insertSql,
  sqlLiteral,
  transformTable,
  transformUsers,
  upsertUserSql,
  type CognitoUser,
} from "../scripts/migrate/lib/transform";
import { setupApi } from "./helpers";

const AT = "2026-11-20T10:00:00.000Z";

const cognitoUser = (over: Partial<CognitoUser> = {}): CognitoUser => ({
  sub: "sub-1",
  email: "User1@Example.com",
  emailVerified: true,
  status: "CONFIRMED",
  enabled: true,
  isAdmin: false,
  createdAt: AT,
  updatedAt: AT,
  ...over,
});

describe("記録の表を直す", () => {
  it("真偽値は 0・1、JSON は文字列に。Amplify の項目は捨て、知らない項目は数える", () => {
    const { rows, unknownFields } = transformTable("Attempt", [
      {
        id: "a1", userId: "u1", setId: "set-01", mode: "mock", correctCount: 3, total: 6, score: 500, durationSec: 100,
        byCategory: { alg: { correct: 1, total: 2 } }, late: true, submittedAt: AT, createdAt: AT, updatedAt: AT,
        __typename: "Attempt", owner: "u1", extra: "x",
      },
      {
        id: "a2", userId: "u1", setId: "set-01", mode: "practice", correctCount: 1, total: 6, durationSec: 50,
        byCategory: "{\"alg\":{\"correct\":1,\"total\":6}}", submittedAt: AT, createdAt: AT, updatedAt: AT,
      },
    ]);
    expect(rows[0]).toMatchObject({ late: 1, byCategory: "{\"alg\":{\"correct\":1,\"total\":2}}", score: 500 });
    expect(rows[1]).toMatchObject({ late: null, score: null, byCategory: "{\"alg\":{\"correct\":1,\"total\":6}}" });
    expect(rows[0]).not.toHaveProperty("owner");
    expect(unknownFields).toEqual({ extra: 1 });
  });

  it("解答の配列の null はそのまま JSON に残る", () => {
    const { rows } = transformTable("ExamSession", [
      { id: "s1", userId: "u1", setId: "set-01", mode: "mock", startedAt: AT, answers: ["ア", null], flags: [false, true], status: "in_progress", createdAt: AT, updatedAt: AT },
    ]);
    expect(rows[0].answers).toBe("[\"ア\",null]");
    expect(rows[0].flags).toBe("[false,true]");
  });

  it("日時がなければほかの日時で埋め、学習日記の id をそろえる", () => {
    const h = transformTable("AnswerHistory", [{ id: "h1", userId: "u1", questionId: "alg-0001", mode: "single", correct: false, answeredAt: AT }]);
    expect(h.rows[0]).toMatchObject({ createdAt: AT, updatedAt: AT, correct: 0 });
    const d = transformTable("StudyDiary", [{ id: "random-uuid", userId: "u1", date: "2026-11-20", minutes: 30 }]);
    expect(d.rows[0]).toMatchObject({ id: "u1#2026-11-20", createdAt: "2026-11-20T00:00:00.000Z" });
  });

  it("型の違う値はエラーにする", () => {
    expect(() => transformTable("Rating", [{ id: "r1", userId: "u1", questionId: "q", score: "高い", createdAt: AT, updatedAt: AT }])).toThrow(
      /Rating.score/,
    );
    expect(() => transformTable("Attempt", [{ id: "a", byCategory: "{壊れた", createdAt: AT }])).toThrow();
  });
});

describe("利用者を直す", () => {
  it("UNCONFIRMED と、重なるメールアドレスは移さない。メールアドレスは小文字、admin は role に", () => {
    const r = transformUsers([
      cognitoUser({ isAdmin: true }),
      cognitoUser({ sub: "sub-2", status: "UNCONFIRMED", email: "b@example.com" }),
      cognitoUser({ sub: "sub-3", email: "user1@example.com" }),
      cognitoUser({ sub: "sub-4", email: "c@example.com", emailVerified: false }),
    ]);
    expect(r.rows.map((u) => u.id)).toEqual(["sub-1", "sub-4"]);
    expect(r.rows[0]).toMatchObject({ email: "user1@example.com", role: "admin", emailVerified: 1, name: "" });
    expect(r.rows[1]).toMatchObject({ role: "user", emailVerified: 1 }); // CONFIRMED なら確認済み
    expect(r.skipped.map((s) => s.count)).toEqual([1, 1]);
  });
});

describe("SQL の組み立て", () => {
  it("文字列の ' を重ね、null は NULL", () => {
    expect(sqlLiteral("it's")).toBe("'it''s'");
    expect(sqlLiteral(null)).toBe("NULL");
    expect(sqlLiteral(3)).toBe("3");
  });

  it("大きさの上限ごとにまとめる", () => {
    const chunks = chunkStatements(["a".repeat(60), "b".repeat(60), "c"], 100);
    expect(chunks).toHaveLength(2);
  });
});

describe("本物と同じ D1 に入れる", () => {
  let api: Awaited<ReturnType<typeof setupApi>>;
  beforeAll(async () => {
    api = await setupApi();
  });
  afterAll(async () => {
    await api.dispose();
  });

  const run = async (statements: string[]) => {
    for (const s of statements) await api.db.prepare(s).run();
  };

  it("表の決まり（CHECK・UNIQUE）に合い、2回流しても重ならない", async () => {
    const tables = {
      ExamSession: transformTable("ExamSession", [
        { id: "s1", userId: "sub-1", setId: "set-01", mode: "mock", startedAt: AT, minutes: 100, deadline: AT, answers: ["ア", null], flags: [false, false], current: 0, status: "submitted", createdAt: AT, updatedAt: AT },
      ]),
      StudyDiary: transformTable("StudyDiary", [{ id: "x", userId: "sub-1", date: "2026-11-20", mood: "good", memo: "復習 'した'\n2行め", createdAt: AT, updatedAt: AT }]),
      AifAttempt: transformTable("AifAttempt", [
        { id: "aa1", userId: "sub-1", setId: "aif-01", mode: "mock", correctCount: 10, total: 20, rate: 50, durationSec: 600, byDomain: { d1: 1 }, late: false, submittedAt: AT, createdAt: AT, updatedAt: AT },
      ]),
    };
    const statements = Object.entries(tables).flatMap(([t, r]) => r.rows.map((row) => insertSql(t, row)));
    await run(statements);
    await run(statements);
    const diary = await api.db.prepare("SELECT id, memo FROM StudyDiary").all();
    expect(diary.results).toEqual([{ id: "sub-1#2026-11-20", memo: "復習 'した'\n2行め" }]);
    expect((await api.db.prepare("SELECT COUNT(*) AS n FROM ExamSession").first())?.n).toBe(1);
    expect((await api.db.prepare("SELECT late FROM AifAttempt").first())?.late).toBe(0);
  });

  it("利用者を流し直しても、もう移った人のパスワードの記録は消えない", async () => {
    const [row] = transformUsers([cognitoUser()]).rows;
    await run([upsertUserSql(row)]);
    await api.db
      .prepare(`INSERT INTO "account" (id, accountId, providerId, userId, password, createdAt, updatedAt) VALUES ('acc-1', 'sub-1', 'credential', 'sub-1', 'hash', ?, ?)`)
      .bind(AT, AT)
      .run();
    await run([upsertUserSql({ ...row, role: "admin" })]);
    expect((await api.db.prepare(`SELECT role FROM "user" WHERE id = 'sub-1'`).first())?.role).toBe("admin");
    expect((await api.db.prepare(`SELECT COUNT(*) AS n FROM "account" WHERE userId = 'sub-1'`).first())?.n).toBe(1);
  });
});
