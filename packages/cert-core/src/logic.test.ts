/*
  解答中のセッション（session.ts）・1問ずつ（single.ts）・マイページの集計（my-stats.ts）・次の回（next-set.ts）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import { shuffle } from "./exam-plan";
import { AIB, CLF, SAA } from "./exam-spec";
import { summarizeMyStats, summarizeSingleStats, type AttemptRecord } from "./my-stats";
import { nextSetFor, type SetRef } from "./next-set";
import { canSave, deadlineFor, decideSubmission, durationSec, isPastCutoff } from "./session";
import { canShuffleUnanswered, countByDomain, parseAppliedOnly, parseDomainList, parseOrder, parseShuffle, pickSingle, summarizeSingle } from "./single";

describe("セッションの締め切り", () => {
  const start = new Date("2026-12-01T00:00:00.000Z");

  it("締め切りは試験の時間から（SAA 130分）。練習は時間なし", () => {
    expect(deadlineFor(start, SAA.mock.minutes)).toBe("2026-12-01T02:10:00.000Z");
    expect(deadlineFor(start, null)).toBeNull();
  });

  it("猶予30秒までは過ぎていない", () => {
    const deadline = "2026-12-01T01:30:00.000Z";
    expect(isPastCutoff(deadline, new Date("2026-12-01T01:30:30.000Z"))).toBe(false);
    expect(isPastCutoff(deadline, new Date("2026-12-01T01:30:31.000Z"))).toBe(true);
    expect(isPastCutoff(null, new Date("2099-01-01"))).toBe(false);
    expect(canSave("in_progress", deadline, new Date("2026-12-01T01:00:00Z"))).toBe(true);
    expect(canSave("submitted", deadline, new Date("2026-12-01T01:00:00Z"))).toBe(false);
  });

  it("提出：2回目は断る。締め切り後は途中保存の解答で採点する", () => {
    const session = { status: "in_progress" as const, deadline: "2026-12-01T01:30:00.000Z", answers: { "clf-0001": ["A" as const] } };
    const sent = { "clf-0001": ["B" as const] };
    expect(decideSubmission(session, sent, new Date("2026-12-01T01:00:00Z"))).toEqual({ ok: true, answers: sent, late: false });
    expect(decideSubmission(session, sent, new Date("2026-12-01T02:00:00Z"))).toEqual({ ok: true, answers: session.answers, late: true });
    expect(decideSubmission({ ...session, status: "submitted" }, sent, new Date())).toEqual({ ok: false });
  });

  it("かかった時間は制限時間を超えない", () => {
    expect(durationSec(start.toISOString(), 90, new Date("2026-12-01T03:00:00Z"))).toBe(5400);
    expect(durationSec(start.toISOString(), null, new Date("2026-12-01T00:01:00Z"))).toBe(60);
    expect(durationSec(start.toISOString(), null, new Date("2026-11-30T23:00:00Z"))).toBe(0);
  });
});

describe("1問ずつ", () => {
  const pool = [
    { id: "clf-0001", domain: 1 },
    { id: "clf-0002", domain: 1 },
    { id: "clf-0003", domain: 2 },
    { id: "clf-0004", domain: 4 },
  ];
  const history = [
    { questionId: "clf-0001", correct: true, answeredAt: "2026-12-01T01:00:00Z" },
    { questionId: "clf-0002", correct: true, answeredAt: "2026-12-01T01:00:00Z" },
    { questionId: "clf-0002", correct: false, answeredAt: "2026-12-01T02:00:00Z" },
  ];

  it("おすすめ順：未解答 → 間違えた → 正解した", () => {
    expect(pickSingle(pool, history, null).ids).toEqual(["clf-0003", "clf-0004", "clf-0002", "clf-0001"]);
    expect(pickSingle(pool, history, null).counts).toEqual({ total: 4, unanswered: 2, wrong: 1, correct: 1 });
    expect(pickSingle(pool, history, [1], 10, "wrong").ids).toEqual(["clf-0002"]);
    expect(pickSingle(pool, history, [1, 4], 10, "unanswered").ids).toEqual(["clf-0004"]);
    expect(pickSingle(pool, history, null, 2, "random", false, () => 0).ids).toHaveLength(2);
  });

  it("分野の一覧は、その試験の分野（1〜4）だけ。空・長すぎ・文字は断る", () => {
    expect(parseDomainList(CLF, [3, 1, 3])).toEqual([1, 3]);
    expect(parseDomainList(CLF, [5])).toBeNull();
    expect(parseDomainList(CLF, [])).toBeNull();
    expect(parseDomainList(CLF, [1, 2, 3, 4, 1])).toBeNull();
    expect(parseDomainList(CLF, ["1"])).toBeNull();
    expect(parseOrder(undefined)).toBe("recommended");
    expect(parseOrder("wrong")).toBe("wrong");
    expect(parseOrder("all")).toBeNull();
  });

  it("分野ごとの問題の数（1問もない分野は 0）と、この回のまとめ", () => {
    expect(countByDomain(CLF, pool)).toEqual({ 1: 2, 2: 1, 3: 0, 4: 1 });
    expect(summarizeSingle([{ correct: true }, { correct: false }, { correct: true }])).toEqual({ answered: 3, correct: 2, rate: 67 });
    expect(summarizeSingle([])).toEqual({ answered: 0, correct: 0, rate: null });
  });
});

describe("マイページの集計", () => {
  const attempt = (over: Partial<AttemptRecord>): AttemptRecord => ({
    id: "a1",
    exam: "clf",
    setId: "clf-mock-01",
    mode: "mock",
    correctCount: 46,
    total: 65,
    rate: 71,
    durationSec: 3000,
    byDomain: [
      { domain: 1, correct: 10, total: 16 },
      { domain: 4, correct: 4, total: 8 },
    ],
    submittedAt: "2026-12-01T01:00:00Z",
    ...over,
  });

  it("履歴は新しい順で、合格の目安に届いたかが付く。分野別は合計、苦手はいちばん低い分野", () => {
    const stats = summarizeMyStats(CLF, [
      attempt({}),
      attempt({ id: "a2", rate: 60, submittedAt: "2026-12-02T01:00:00Z", byDomain: [{ domain: 1, correct: 6, total: 16 }] }),
    ]);
    expect(stats.attemptCount).toBe(2);
    expect(stats.history.map((h) => [h.id, h.passed])).toEqual([
      ["a2", false],
      ["a1", true],
    ]);
    expect(stats.byDomain).toEqual([
      { domain: 1, correct: 16, total: 32, rate: 50 },
      { domain: 4, correct: 4, total: 8, rate: 50 },
    ]);
    expect(stats.weakestDomain).toBe(1); // 同じ正答率なら番号の小さいほう
    expect(stats.bestRateBySet).toEqual({ "clf-mock-01": 71 });
  });

  it("全部の分野が全問正解なら、いちばん苦手な分野はない（100% の分野には印を付けない。2026-12-06 の不具合）", () => {
    const stats = summarizeMyStats(CLF, [
      attempt({ byDomain: [{ domain: 1, correct: 25, total: 25 }, { domain: 2, correct: 9, total: 9 }] }),
    ]);
    expect(stats.weakestDomain).toBeNull();
    const mixed = summarizeMyStats(CLF, [
      attempt({ byDomain: [{ domain: 1, correct: 25, total: 25 }, { domain: 2, correct: 199, total: 200 }] }),
    ]);
    // 199/200 は四捨五入で 100% になるが、間違えた問題があるので苦手の候補に残る
    expect(mixed.weakestDomain).toBe(2);
  });

  it("ほかの試験の記録が混ざっても数えない", () => {
    const stats = summarizeMyStats(CLF, [attempt({}), attempt({ id: "s1", exam: "saa", setId: "saa-mock-01", rate: 10 })]);
    expect(stats.attemptCount).toBe(1);
    expect(stats.bestRateBySet).toEqual({ "clf-mock-01": 71 });
    // SAA では目安が 72% なので、同じ 71% でも届かない
    expect(summarizeMyStats(SAA, [attempt({ exam: "saa", setId: "saa-mock-01" })]).history[0].passed).toBe(false);
  });

  it("1問ずつの記録：single の行だけ、出してよい問題だけを数える。あとで正解した問題は間違えた一覧から外す", () => {
    const pool = [
      { id: "saa-0001", domain: 1, topic: "IAM" },
      { id: "saa-0002", domain: 2, topic: "SQS" },
    ];
    const s = summarizeSingleStats(
      SAA,
      [
        { questionId: "saa-0001", correct: false, answeredAt: "2026-12-01T01:00:00Z", mode: "single" },
        { questionId: "saa-0001", correct: true, answeredAt: "2026-12-01T02:00:00Z", mode: "single" },
        { questionId: "saa-0002", correct: false, answeredAt: "2026-12-01T03:00:00Z", mode: "single" },
        { questionId: "saa-0002", correct: true, answeredAt: "2026-12-01T04:00:00Z", mode: "mock" },
        { questionId: "clf-0001", correct: true, answeredAt: "2026-12-01T05:00:00Z", mode: "single" },
      ],
      pool,
    );
    expect(s).toMatchObject({ answered: 3, correct: 1, rate: 33, solvedCount: 2, poolTotal: 2, weakestDomain: 2 });
    expect(s.wrong).toEqual([{ questionId: "saa-0002", domain: 2, topic: "SQS", lastAnsweredAt: "2026-12-01T03:00:00Z" }]);
    expect(summarizeSingleStats(SAA, [], pool).rate).toBeNull();
  });
});

describe("次の回", () => {
  const ref = (id: string, mode: "mock" | "practice", domain: number | null, number: number): SetRef => ({ id, mode, domain, number, title: id });
  const sets = [
    ref("clf-mock-01", "mock", null, 1),
    ref("clf-mock-02", "mock", null, 2),
    ref("clf-mock-03", "mock", null, 3),
    ref("clf-p1-01", "practice", 1, 1),
    ref("clf-p1-02", "practice", 1, 2),
    ref("clf-p2-01", "practice", 2, 1),
  ];

  it("ログイン中は番号の次・分野の次。最後なら null", () => {
    expect(nextSetFor(CLF, "clf-mock-01", sets, false)?.id).toBe("clf-mock-02");
    expect(nextSetFor(CLF, "clf-mock-03", sets, false)).toBeNull();
    expect(nextSetFor(CLF, "clf-p1-01", sets, false)?.id).toBe("clf-p1-02");
    expect(nextSetFor(CLF, "clf-p1-02", sets, false)?.id).toBe("clf-p2-01");
    expect(nextSetFor(CLF, "nothing", sets, false)).toBeNull();
  });

  it("ゲストは解ける回だけ（模擬試験の第2回は勧めない。練習は次の分野の第1回）", () => {
    expect(nextSetFor(CLF, "clf-mock-01", sets, true)).toBeNull();
    expect(nextSetFor(CLF, "clf-p1-01", sets, true)?.id).toBe("clf-p2-01");
  });
});

describe("1問ずつ：未解答の問題の順番（2026-12-06。順番どおり／ランダム）", () => {
  // 分野1：u1〜u4 は未解答、w1 は最後に間違えた、c1・c2 は正解（c2 のほうが古い）
  const pool = ["sc-u1", "sc-u2", "sc-u3", "sc-u4", "sc-w1", "sc-c1", "sc-c2"].map((id) => ({ id, domain: 1 }));
  const history = [
    { questionId: "sc-w1", correct: false, answeredAt: "2026-12-01T00:00:00Z" },
    { questionId: "sc-c1", correct: true, answeredAt: "2026-12-03T00:00:00Z" },
    { questionId: "sc-c2", correct: true, answeredAt: "2026-12-02T00:00:00Z" },
  ];
  const byId = ["sc-u1", "sc-u2", "sc-u3", "sc-u4"];
  const shuffled = shuffle(byId, () => 0);

  it("順番どおり（既定）は ID の順のまま", () => {
    expect(pickSingle(pool, history, null, 10, "unanswered").ids).toEqual(byId);
    expect(pickSingle(pool, history, null, 10, "recommended", false).ids).toEqual([...byId, "sc-w1", "sc-c2", "sc-c1"]);
  });

  it("ランダムは未解答のまとまりの中だけを並べかえ、間違えた → 正解した（古い順）は変わらない", () => {
    expect(shuffled).not.toEqual(byId);
    expect(pickSingle(pool, history, null, 10, "unanswered", true, () => 0).ids).toEqual(shuffled);
    expect(pickSingle(pool, history, null, 10, "recommended", true, () => 0).ids).toEqual([...shuffled, "sc-w1", "sc-c2", "sc-c1"]);
  });

  it("ほかの出し方（ランダム・間違えただけ）では使わない", () => {
    expect(pickSingle(pool, history, null, 10, "wrong", true, () => 0).ids).toEqual(["sc-w1"]);
    expect(pickSingle(pool, history, null, 10, "random", true, () => 0).ids).toEqual(pickSingle(pool, history, null, 10, "random", false, () => 0).ids);
    expect(canShuffleUnanswered("recommended")).toBe(true);
    expect(canShuffleUnanswered("unanswered")).toBe(true);
    expect(canShuffleUnanswered("random")).toBe(false);
    expect(canShuffleUnanswered("wrong")).toBe(false);
  });

  it("API に届く値は true・false・省略だけを受け付ける", () => {
    expect(parseShuffle(undefined)).toBe(false);
    expect(parseShuffle(true)).toBe(true);
    expect(parseShuffle(false)).toBe(false);
    expect(parseShuffle("1")).toBeNull();
    expect(parseShuffle({})).toBeNull();
  });
});

describe("1問ずつのモード：応用問題だけ（2026-12-09）", () => {
  it("API に届く値は true・false・省略だけを受け付ける", () => {
    expect(parseAppliedOnly(AIB, undefined)).toBe(false);
    expect(parseAppliedOnly(AIB, null)).toBe(false);
    expect(parseAppliedOnly(AIB, false)).toBe(false);
    expect(parseAppliedOnly(AIB, true)).toBe(true);
    expect(parseAppliedOnly(AIB, "1")).toBeNull();
    expect(parseAppliedOnly(AIB, 1)).toBeNull();
  });

  it("応用問題のない試験（設定に applied がない）では、true を断る。false・省略は通す", () => {
    expect(parseAppliedOnly(CLF, true)).toBeNull();
    expect(parseAppliedOnly(CLF, false)).toBe(false);
    expect(parseAppliedOnly(CLF, undefined)).toBe(false);
  });
});
