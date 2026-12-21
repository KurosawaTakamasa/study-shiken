/*
  入口のマイページ（getPortalOverview）の結合テスト（CF-5）。
  今の apps/fe/tests/integration/portal-overview.test.ts（AWS の sandbox に対して流していたもの）の確かめを、
  D1 に対して流します。あわせて、CLF・SAA・AIB（AWS 認定）の1枚と、試験の取り違えがないことも確かめます。

  記録は、ほかの組の操作（提出・1問ずつ）に頼らず、表 Attempt・AnswerHistory・AifAttempt・AifAnswerHistory・
  CertAttempt・CertAnswerHistory・UserStats に api.db で直接行を入れて作ります
  （提出の操作そのものは、その操作のテストで確かめる。ここで確かめたいのは「読んでまとめる」ことだけのため）。

  確かめること：
    1. ゲストは使えない（401）
    2. 何も解いていない人は { streak: null, exams: [] }（ほかの人の記録は混ざらない。本文の userId も使わない）
    3. 基本情報だけ・AWS AI だけ・CLF だけ・SAA だけ解いた人は、その1枚だけ。リンクはその試験のサイトの絶対 URL
    4. 全部解いた人は、基本情報 → AWS AI → CLF → SAA の4枚。連続学習日数は試験をまたいで1つ
    5. CLF と SAA は同じ表に入っているが、数は試験ごとに分かれる（取り違えない）
    6. 合格の目安（基本情報は 600点、AWS AI・CLF は 70%、SAA は 72%）と、苦手な分野の名前
    7. 連続学習日数は、今日から見た値（昨日より前で途切れていれば 0 日。解いたことがなければ null）
    8. 正解・解説（answer・explanation・expl・choiceNotes）は返さない
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { addDays, jstDate } from "../../fe/shared/date";
import type { PortalExamOverview, PortalOverview } from "../../fe/shared/portal-overview";
import { listQuestionMetas } from "../src/lib/fe-content";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 正解・解説にだけある項目の名前。これが JSON に含まれていたら、正解・解説が漏れている */
const KEY_FIELDS = /"answer"|"explanation"|"expl"|"choiceNotes"/;

/** 今日（日本の日付）。連続学習日数の「今日解いたか」を作るため */
const TODAY = jstDate(new Date());
/** 記録の時刻（どれも同じでよい。並び順を確かめるテストだけ、別の時刻を使う） */
const AT = "2026-11-20T00:00:00.000Z";

let seq = 0;
/** 行の ID を、テストの中で重ならないように作る */
const nextId = (prefix: string) => `${prefix}-${++seq}`;

// ---------------------------------------------------------------
// 表に行を入れる道具
// ---------------------------------------------------------------

/** 基本情報の1問ずつの記録を1行入れる（正解かどうかは集計の数にしか使わないので、引数で決める） */
async function insertFeSingle(userId: string, questionId: string, correct: boolean, answeredAt = AT): Promise<void> {
  await api.db
    .prepare(
      `INSERT INTO AnswerHistory (id, userId, questionId, attemptId, mode, chosen, correct, answeredAt, createdAt, updatedAt)
       VALUES (?, ?, ?, NULL, 'single', 'ア', ?, ?, ?, ?)`,
    )
    .bind(nextId("fe-h"), userId, questionId, correct ? 1 : 0, answeredAt, answeredAt, answeredAt)
    .run();
}

/** 基本情報の受験を1行入れる（模擬試験なら score を付ける） */
async function insertFeAttempt(userId: string, setId: string, mode: "mock" | "practice", correctCount: number, total: number, score: number | null): Promise<void> {
  await api.db
    .prepare(
      `INSERT INTO Attempt (id, userId, setId, mode, correctCount, total, score, durationSec, byCategory, late, submittedAt, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 600, '[]', NULL, ?, ?, ?)`,
    )
    .bind(nextId("fe-a"), userId, setId, mode, correctCount, total, score, AT, AT, AT)
    .run();
}

/**
 * AWS AI の受験を1回分入れる（受験の行と、問題ごとの記録 total 行）。
 * 正解は先頭から correctCount 問。分野別の内訳は、すべて domain の問題として入れる。
 */
async function insertAifAttempt(
  userId: string,
  setId: string,
  mode: "mock" | "practice",
  domain: number,
  correctCount: number,
  total: number,
): Promise<void> {
  const attemptId = nextId("aif-a");
  const rate = Math.round((correctCount / total) * 100);
  await api.db
    .prepare(
      `INSERT INTO AifAttempt (id, userId, setId, mode, correctCount, total, rate, durationSec, byDomain, late, submittedAt, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 600, ?, NULL, ?, ?, ?)`,
    )
    .bind(attemptId, userId, setId, mode, correctCount, total, rate, JSON.stringify([{ domain, correct: correctCount, total }]), AT, AT, AT)
    .run();
  await api.db.batch(
    Array.from({ length: total }, (_, i) =>
      api.db
        .prepare(
          `INSERT INTO AifAnswerHistory (id, userId, questionId, attemptId, mode, chosen, correct, answeredAt, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, 'A', ?, ?, ?, ?)`,
        )
        .bind(nextId("aif-h"), userId, `${setId}-q${i + 1}`, attemptId, mode, i < correctCount ? 1 : 0, AT, AT, AT),
    ),
  );
}

/** AWS 認定（CLF・SAA・AIB）と情報処理安全確保支援士（SC）・G検定（GK）・Python 3 実践試験（PYJ）の受験を1回分入れる。どの行にも試験の ID（exam）を入れる */
async function insertCertAttempt(
  userId: string,
  exam: "clf" | "saa" | "aib" | "sc" | "gk" | "pyj",
  setId: string,
  mode: "mock" | "practice",
  domain: number,
  correctCount: number,
  total: number,
): Promise<void> {
  const attemptId = nextId("cert-a");
  const rate = Math.round((correctCount / total) * 100);
  await api.db
    .prepare(
      `INSERT INTO CertAttempt (id, exam, userId, setId, mode, correctCount, total, rate, durationSec, byDomain, late, submittedAt, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 600, ?, NULL, ?, ?, ?)`,
    )
    .bind(attemptId, exam, userId, setId, mode, correctCount, total, rate, JSON.stringify([{ domain, correct: correctCount, total }]), AT, AT, AT)
    .run();
  await api.db.batch(
    Array.from({ length: total }, (_, i) =>
      api.db
        .prepare(
          `INSERT INTO CertAnswerHistory (id, exam, userId, questionId, attemptId, mode, chosen, correct, answeredAt, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, 'A', ?, ?, ?, ?)`,
        )
        .bind(nextId("cert-h"), exam, userId, `${setId}-q${i + 1}`, attemptId, mode, i < correctCount ? 1 : 0, AT, AT, AT),
    ),
  );
}

/** 連続学習日数（UserStats）を入れる。lastStudyDate が null なら、まだ解いたことがない人（誤り報告だけした人など） */
async function insertStreak(userId: string, current: number, longest: number, lastStudyDate: string | null): Promise<void> {
  await api.db
    .prepare(
      `INSERT INTO UserStats (id, userId, currentStreak, longestStreak, lastStudyDate, reportCount, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, 3, ?, ?)`,
    )
    .bind(userId, userId, current, longest, lastStudyDate, AT, AT)
    .run();
}

/** 入口のマイページを読む（成功することも確かめる） */
async function overviewOf(userId: string, body: unknown = {}): Promise<PortalOverview> {
  const r = await api.call<PortalOverview>("getPortalOverview", body, userId);
  expect(r.status).toBe(200);
  return r.json;
}

/** 試験の1枚分を探す */
const card = (o: PortalOverview, exam: PortalExamOverview["exam"]) => o.exams.find((e) => e.exam === exam) as PortalExamOverview;

const FE_QUESTION = listQuestionMetas()[0].id; // 基本情報の1問ずつで解いたことにする問題（どれでもよい）

// ---------------------------------------------------------------
// 記録を用意する（利用者ごとに別の ID。ほかの人の記録が混ざらないことも、これで確かめる）
// ---------------------------------------------------------------

beforeAll(async () => {
  // 基本情報だけ（1問ずつを1問。正解）
  await insertFeSingle("p-fe", FE_QUESTION, true);
  await insertStreak("p-fe", 1, 1, TODAY);

  // AWS AI だけ（分野1の練習 第1回を10問・5問正解）
  await insertAifAttempt("p-aif", "aif-p1-01", "practice", 1, 5, 10);
  await insertStreak("p-aif", 1, 1, TODAY);

  // CLF だけ（分野2の練習 第1回を10問・6問正解）
  await insertCertAttempt("p-clf", "clf", "clf-p2-01", "practice", 2, 6, 10);

  // SAA だけ（模擬試験 第1回を20問・15問正解 → 75%）
  await insertCertAttempt("p-saa", "saa", "saa-mock-01", "mock", 3, 15, 20);

  /*
    AIB だけ（分野2の練習 第1回を10問・7問正解）。
    2026-12-03 の時点で AIB の回のファイルは空（問題が reviewed になる前）なので、記録はあっても「次の練習・模擬試験」の回は勧めない。
  */
  await insertCertAttempt("p-aib", "aib", "aib-p2-01", "practice", 2, 7, 10);

  /*
    情報処理安全確保支援士 科目A-2 だけ（分野3の練習 第1回を10問・6問正解。2026-12-05）。
    回のファイルは問題がそろうまで空なので、「次にやること」は勧めない（回がない）。
  */
  await insertCertAttempt("p-sc", "sc", "sc-p3-01", "practice", 3, 6, 10);

  /*
    G検定だけ（分野3の練習 第1回を10問・6問正解。2026-12-13 の GK-4）。
    G検定は回のファイルがある（模擬試験1回・練習14回）ので、「次にやること」に G検定の回が出る。
  */
  await insertCertAttempt("p-gk", "gk", "gk-p3-01", "practice", 3, 6, 10);

  /*
    Python 3 実践試験だけ（分野3の練習 第1回を10問・6問正解。2026-12-15 の PY-4）。
    回のファイルがある（模擬試験2回・練習16回）ので、「次にやること」に Python の回が出る。
  */
  await insertCertAttempt("p-pyj", "pyj", "pyj-p3-01", "practice", 3, 6, 10);

  // 全部（4つの試験を少しずつ。連続学習日数は1つ）
  await insertFeSingle("p-all", FE_QUESTION, false);
  await insertFeAttempt("p-all", "mock-01", "mock", 14, 20, 700);
  await insertAifAttempt("p-all", "aif-mock-01", "mock", 2, 13, 20);
  await insertCertAttempt("p-all", "clf", "clf-mock-01", "mock", 1, 13, 20);
  await insertCertAttempt("p-all", "saa", "saa-p1-01", "practice", 1, 3, 5);
  await insertStreak("p-all", 4, 9, TODAY);

  // CLF と SAA の両方（数が試験ごとに分かれることを確かめる）
  await insertCertAttempt("p-cert2", "clf", "clf-p1-01", "practice", 1, 2, 4);
  await insertCertAttempt("p-cert2", "saa", "saa-p4-01", "practice", 4, 7, 7);
  await insertCertAttempt("p-cert2", "saa", "saa-p4-02", "practice", 4, 1, 3);

  // 連続学習日数だけのいろいろな人
  await insertStreak("p-broken", 5, 8, addDays(TODAY, -3)); // 3日前が最後 → 途切れている
  await insertStreak("p-yesterday", 2, 6, addDays(TODAY, -1)); // 昨日が最後 → まだ続いている（今日はまだ）
  await insertStreak("p-reporter", 0, 0, null); // 誤り報告だけした人（解いたことはない）
});

// ---------------------------------------------------------------
// だれが呼べるか・だれの記録か
// ---------------------------------------------------------------

describe("ゲスト", () => {
  it("getPortalOverview は使えない（401）", async () => {
    const r = await api.call("getPortalOverview", {});
    expect(r.status).toBe(401);
  });
});

describe("だれの記録か（ログインの印からだけ決める）", () => {
  it("何も解いていなければ、exams は空で、連続学習日数は null（ほかの人の記録は混ざらない）", async () => {
    expect(await overviewOf("p-none")).toEqual({ streak: null, exams: [], inProgress: [], homeLayout: null, examDates: [] });
  });

  it("本文に他人の userId を書いても、その人の記録は読めない（本文は使わない）", async () => {
    expect(await overviewOf("p-none", { userId: "p-all", sub: "p-all", owner: "p-all" })).toEqual({ streak: null, exams: [], inProgress: [], homeLayout: null, examDates: [] });
  });

  it("他人の記録が混ざらない（基本情報だけの人に、全部解いた人の数が足されていない）", async () => {
    const o = await overviewOf("p-fe");
    expect(card(o, "fe").answeredCount).toBe(1);
    expect(card(o, "fe").attemptCount).toBe(0);
  });

  it("UserStats があっても、解いたことがなければ連続学習日数は null", async () => {
    expect(await overviewOf("p-reporter")).toEqual({ streak: null, exams: [], inProgress: [], homeLayout: null, examDates: [] });
  });
});

// ---------------------------------------------------------------
// 試験ごとの1枚
// ---------------------------------------------------------------

describe("基本情報だけ解いた人", () => {
  it("基本情報の1枚だけ。リンクは基本情報のサイト（FE_ORIGIN）の絶対 URL", async () => {
    const o = await overviewOf("p-fe");
    expect(o.exams.map((e) => e.exam)).toEqual(["fe"]);
    const fe = card(o, "fe");
    expect(fe).toMatchObject({ answeredCount: 1, attemptCount: 0, recentRate: 100, pass: null, lastStudiedAt: AT });
    expect(fe.next.length).toBeGreaterThan(0);
    expect(fe.next.length).toBeLessThanOrEqual(3);
    expect(fe.next.every((n) => n.href.startsWith("http://localhost:3000/"))).toBe(true);
    // 模擬試験をまだ受けていないので、第1回を勧める
    expect(fe.next.map((n) => n.href)).toContain("http://localhost:3000/sets/mock-01");
    expect(o.streak).toEqual({ current: 1, longest: 1, studiedToday: true });
  });
});

describe("AWS AI だけ解いた人", () => {
  it("AWS AI の1枚だけ。練習なので合格の目安はなく、苦手は解いた分野1", async () => {
    const o = await overviewOf("p-aif");
    expect(o.exams.map((e) => e.exam)).toEqual(["aif"]);
    const aif = card(o, "aif");
    expect(aif).toMatchObject({ answeredCount: 10, attemptCount: 1, recentRate: 50, pass: null });
    expect(aif.weak).toEqual({ label: "AI と ML の基礎", rate: 50 });
    expect(aif.next.every((n) => n.href.startsWith("http://localhost:3001/"))).toBe(true);
    // 間違えた5問の解き直し → 苦手な分野1のまだ受けていない練習（第2回） → まだ受けていない模擬試験の第1回
    expect(aif.next.map((n) => n.href)).toEqual([
      "http://localhost:3001/single",
      "http://localhost:3001/sets/aif-p1-02",
      "http://localhost:3001/sets/aif-mock-01",
    ]);
    expect(aif.next[0].label).toBe("間違えた5問を1問ずつ解き直す");
    expect(o.streak).toEqual({ current: 1, longest: 1, studiedToday: true });
  });
});

describe("AWS 認定（CLF・SAA）", () => {
  it("CLF だけ解いた人は、CLF の1枚だけ（SAA の1枚は出ない）。リンクは CLF のサイト", async () => {
    const o = await overviewOf("p-clf");
    expect(o.exams.map((e) => e.exam)).toEqual(["clf"]);
    const clf = card(o, "clf");
    expect(clf).toMatchObject({ answeredCount: 10, attemptCount: 1, recentRate: 60, pass: null });
    expect(clf.weak).toEqual({ label: "セキュリティとコンプライアンス", rate: 60 });
    expect(clf.next.every((n) => n.href.startsWith("http://localhost:3005/"))).toBe(true);
    expect(clf.next.map((n) => n.href)).toContain("http://localhost:3005/sets/clf-p2-02");
    expect(clf.next.map((n) => n.href)).toContain("http://localhost:3005/sets/clf-mock-01");
    // 連続学習日数を入れていない人は null
    expect(o.streak).toBeNull();
  });

  it("SAA だけ解いた人は、SAA の1枚だけ。模擬試験の正答率と、SAA の合格の目安（72%）", async () => {
    const o = await overviewOf("p-saa");
    expect(o.exams.map((e) => e.exam)).toEqual(["saa"]);
    const saa = card(o, "saa");
    expect(saa).toMatchObject({ answeredCount: 20, attemptCount: 1, recentRate: 75 });
    // 2026-12-06 H-1・H-4：最近の模擬試験の平均（ここは1回）と幅・回数、SAA の本番の合格スコア 720 も返す
    expect(saa.pass).toEqual({ unit: "%", value: 75, target: 72, basis: "recent-mocks", mockCount: 1, min: 75, max: 75, scaledPassScore: 720 });
    expect(saa.weak).toEqual({ label: "高パフォーマンスなアーキテクチャの設計", rate: 75 });
    expect(saa.next.every((n) => n.href.startsWith("http://localhost:3006/"))).toBe(true);
    // 第1回は受けたので、次の模擬試験は第2回
    expect(saa.next.map((n) => n.href)).toContain("http://localhost:3006/sets/saa-mock-02");
    expect(saa.next.map((n) => n.href)).not.toContain("http://localhost:3006/sets/saa-mock-01");
  });

  it("CLF と SAA の記録は同じ表にあるが、数は試験ごとに分かれる（取り違えない）", async () => {
    const o = await overviewOf("p-cert2");
    expect(o.exams.map((e) => e.exam)).toEqual(["clf", "saa"]);
    expect(card(o, "clf")).toMatchObject({ answeredCount: 4, attemptCount: 1, recentRate: 50 });
    expect(card(o, "clf").weak?.label).toBe("クラウドのコンセプト");
    expect(card(o, "saa")).toMatchObject({ answeredCount: 10, attemptCount: 2 });
    expect(card(o, "saa").weak).toEqual({ label: "コストを最適化したアーキテクチャの設計", rate: 80 }); // 8/10
    // それぞれのリンクは、それぞれの試験のサイトと回だけ
    expect(card(o, "clf").next.every((n) => n.href.startsWith("http://localhost:3005/") && !n.href.includes("saa-"))).toBe(true);
    expect(card(o, "saa").next.every((n) => n.href.startsWith("http://localhost:3006/") && !n.href.includes("clf-"))).toBe(true);
    // 受けた SAA の練習（分野4の第1回・第2回）は、次の練習として勧めない
    expect(card(o, "saa").next.map((n) => n.href)).toContain("http://localhost:3006/sets/saa-p4-03");
  });
});

describe("AWS 認定 AI Business Strategist（AIB）", () => {
  it("AIB だけ解いた人は、AIB の1枚だけ。分野の名前は AIB のもの、リンクは AIB のサイト", async () => {
    const o = await overviewOf("p-aib");
    expect(o.exams.map((e) => e.exam)).toEqual(["aib"]);
    const aib = card(o, "aib");
    expect(aib).toMatchObject({ answeredCount: 10, attemptCount: 1, recentRate: 70, pass: null });
    expect(aib.weak).toEqual({ label: "AI 戦略とビジネス価値の創造", rate: 70 });
    expect(aib.next.length).toBeGreaterThan(0);
    expect(aib.next.every((n) => n.href.startsWith("http://localhost:3007/") && !n.href.includes("clf-") && !n.href.includes("saa-"))).toBe(true);
  });
});

describe("情報処理安全確保支援士（SC。2026-12-05）", () => {
  it("SC だけ解いた人は、SC の1枚だけ。分野の名前は SC の7分野のもの", async () => {
    const o = await overviewOf("p-sc");
    expect(o.exams.map((e) => e.exam)).toEqual(["sc"]);
    const sc = card(o, "sc");
    expect(sc).toMatchObject({ answeredCount: 10, attemptCount: 1, recentRate: 60, pass: null });
    expect(sc.weak).toEqual({ label: "ネットワークセキュリティ", rate: 60 });
    // リンクがあるなら SC のサイトだけ（回のファイルが空の間は、勧める回がない）
    expect(sc.next.every((n) => n.href.startsWith("http://localhost:3008/"))).toBe(true);
  });
});

describe("G検定（GK。2026-12-13 の GK-4）", () => {
  it("G検定だけ解いた人は、G検定の1枚だけ。分野の名前は G検定の10分野のもの。リンクは G検定のサイト（GK_ORIGIN）だけ", async () => {
    const o = await overviewOf("p-gk");
    expect(o.exams.map((e) => e.exam)).toEqual(["gk"]);
    const gk = card(o, "gk");
    expect(gk).toMatchObject({ answeredCount: 10, attemptCount: 1, recentRate: 60, pass: null });
    expect(gk.weak).toEqual({ label: "機械学習の概要", rate: 60 });
    // 次にやることは G検定の回だけ（ほかの試験の回が混ざらない。手元の G検定のサイトは 3009 番）
    // （間違えた問題の解き直し → 苦手な分野3の練習の、まだ受けていない第2回 → 模擬試験の第1回）
    expect(gk.next.map((n) => n.href)).toEqual([
      "http://localhost:3009/single",
      "http://localhost:3009/sets/gk-p3-02",
      "http://localhost:3009/sets/gk-mock-01",
    ]);
    expect(JSON.stringify(o)).not.toMatch(KEY_FIELDS);
  });
});

describe("Python 3 実践試験（PYJ。2026-12-15 の PY-4）", () => {
  it("Python だけ解いた人は、Python の1枚だけ。分野の名前は15分野のもの。リンクは Python のサイト（PYJ_ORIGIN）だけ", async () => {
    const o = await overviewOf("p-pyj");
    expect(o.exams.map((e) => e.exam)).toEqual(["pyj"]);
    const pyj = card(o, "pyj");
    expect(pyj).toMatchObject({ answeredCount: 10, attemptCount: 1, recentRate: 60, pass: null });
    expect(pyj.weak).toEqual({ label: "Pythonの言語仕様", rate: 60 });
    // 次にやることは Python の回だけ（手元の Python のサイトは 3010 番）
    // （間違えた問題の解き直し → 苦手な分野3の練習の、まだ受けていない第2回 → 模擬試験の第1回）
    expect(pyj.next.map((n) => n.href)).toEqual([
      "http://localhost:3010/single",
      "http://localhost:3010/sets/pyj-p3-02",
      "http://localhost:3010/sets/pyj-mock-01",
    ]);
    expect(JSON.stringify(o)).not.toMatch(KEY_FIELDS);
  });
});

describe("全部解いた人", () => {
  it("基本情報 → AWS AI → CLF → SAA の4枚。連続学習日数は試験をまたいで1つ", async () => {
    const o = await overviewOf("p-all");
    expect(o.exams.map((e) => e.exam)).toEqual(["fe", "aif", "clf", "saa"]);
    expect(o.streak).toEqual({ current: 4, longest: 9, studiedToday: true });

    // 基本情報：1問ずつ1問 ＋ 模擬試験1回（解答の記録は1問ずつの1行だけ入れたので、answeredCount は 1）
    expect(card(o, "fe")).toMatchObject({ answeredCount: 1, attemptCount: 1, recentRate: 0 }); // 正答率は解答の記録（1問・不正解）から出す（2026-12-14 から。受験の 70% は使わない）
    // 基本情報は換算スコアの試験ではないので、scaledPassScore は付かない
    expect(card(o, "fe").pass).toEqual({ unit: "点", value: 700, target: 600, basis: "recent-mocks", mockCount: 1, min: 700, max: 700 });
    expect(card(o, "fe").next.map((n) => n.href)).toContain("http://localhost:3000/sets/mock-02");

    // AWS AI：模擬試験 13/20 = 65%、目安 70%
    expect(card(o, "aif")).toMatchObject({ answeredCount: 20, attemptCount: 1, recentRate: 65 });
    expect(card(o, "aif").pass).toEqual({ unit: "%", value: 65, target: 70, basis: "recent-mocks", mockCount: 1, min: 65, max: 65, scaledPassScore: 700 });

    // CLF：模擬試験 13/20 = 65%、目安 70%
    expect(card(o, "clf")).toMatchObject({ answeredCount: 20, attemptCount: 1, recentRate: 65 });
    expect(card(o, "clf").pass).toEqual({ unit: "%", value: 65, target: 70, basis: "recent-mocks", mockCount: 1, min: 65, max: 65, scaledPassScore: 700 });

    // SAA：練習だけなので合格の目安はない
    expect(card(o, "saa")).toMatchObject({ answeredCount: 5, attemptCount: 1, recentRate: 60, pass: null });
  });

  it("正解・解説の中身は返さない", async () => {
    const o = await overviewOf("p-all");
    expect(JSON.stringify(o)).not.toMatch(KEY_FIELDS);
  });
});

// ---------------------------------------------------------------
// リンクの先の URL（env の FE_ORIGIN など）
// ---------------------------------------------------------------

describe("リンクの先の URL", () => {
  /*
    api.env は API に渡している設定そのものなので、書き換えると次の呼び出しから効きます。
    ほかのテストに響かないように、finally で必ず元に戻します。
  */
  it("設定が空なら本番の URL、終わりに「/」が付いていても「//」にならない", async () => {
    const saved = { fe: api.env.FE_ORIGIN, aif: api.env.AIF_ORIGIN, clf: api.env.CLF_ORIGIN, saa: api.env.SAA_ORIGIN };
    try {
      api.env.FE_ORIGIN = ""; // 設定し忘れ
      api.env.AIF_ORIGIN = "http://localhost:3001/"; // 「/」付き
      api.env.CLF_ORIGIN = "";
      api.env.SAA_ORIGIN = "http://localhost:3006//";
      const o = await overviewOf("p-all");
      const hrefs = (exam: PortalExamOverview["exam"]) => card(o, exam).next.map((n) => n.href);
      expect(hrefs("fe").every((h) => h.startsWith("https://study-shiken.com/fe/"))).toBe(true);
      expect(hrefs("aif").every((h) => h.startsWith("http://localhost:3001/"))).toBe(true);
      expect(hrefs("clf").every((h) => h.startsWith("https://study-shiken.com/clf/"))).toBe(true);
      expect(hrefs("saa").every((h) => h.startsWith("http://localhost:3006/"))).toBe(true);
      // 「https://」の「//」のほかに「//」がない
      for (const exam of ["fe", "aif", "clf", "saa"] as const) {
        expect(hrefs(exam).every((h) => !h.replace(/^https?:\/\//, "").includes("//"))).toBe(true);
      }
    } finally {
      api.env.FE_ORIGIN = saved.fe;
      api.env.AIF_ORIGIN = saved.aif;
      api.env.CLF_ORIGIN = saved.clf;
      api.env.SAA_ORIGIN = saved.saa;
    }
  });
});

// ---------------------------------------------------------------
// 連続学習日数の表示
// ---------------------------------------------------------------

describe("連続学習日数（今日から見た値）", () => {
  it("最後に学習したのが3日前なら途切れていて 0 日（いちばん長い記録は残る）", async () => {
    const o = await overviewOf("p-broken");
    expect(o).toEqual({ streak: { current: 0, longest: 8, studiedToday: false }, exams: [], inProgress: [], homeLayout: null, examDates: [] });
  });

  it("最後に学習したのが昨日なら、まだ続いている（今日はまだ解いていない）", async () => {
    const o = await overviewOf("p-yesterday");
    expect(o.streak).toEqual({ current: 2, longest: 6, studiedToday: false });
  });

  it("誤り報告の制限の値など、UserStats のほかの項目は返さない", async () => {
    const o = await overviewOf("p-all");
    expect(Object.keys(o).sort()).toEqual(["examDates", "exams", "homeLayout", "inProgress", "streak"]); // inProgress は 2026-12-06（tests/in-progress.test.ts）、homeLayout は 2026-12-14（ホームの並べ方）に足した
    expect(Object.keys(o.streak ?? {}).sort()).toEqual(["current", "longest", "studiedToday"]);
  });
});
