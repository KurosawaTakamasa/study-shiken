/*
  解答中のセッションの決まり（session.ts）と、1回分の採点（grading.ts の gradeSet）の単体テスト。
*/
import { describe, expect, it } from "vitest";

import { gradeSet } from "./grading";
import { canSave, decideSubmission, durationSec, isPastCutoff } from "./session";

const deadline = "2026-11-29T01:30:00.000Z";
const at = (iso: string) => new Date(iso);

describe("締め切り（isPastCutoff・canSave）", () => {
  it("締め切りから30秒までは過ぎていない、それより後は過ぎている", () => {
    expect(isPastCutoff(deadline, at("2026-11-29T01:30:30.000Z"))).toBe(false);
    expect(isPastCutoff(deadline, at("2026-11-29T01:30:30.001Z"))).toBe(true);
    expect(isPastCutoff(null, at("2099-01-01T00:00:00.000Z"))).toBe(false);
  });

  it("途中保存は、解答中で締め切りの前だけ", () => {
    expect(canSave("in_progress", deadline, at("2026-11-29T01:00:00.000Z"))).toBe(true);
    expect(canSave("submitted", deadline, at("2026-11-29T01:00:00.000Z"))).toBe(false);
    expect(canSave("in_progress", deadline, at("2026-11-29T02:00:00.000Z"))).toBe(false);
  });
});

describe("提出（decideSubmission）", () => {
  const saved = { "aif-0001": ["A" as const] };
  const sent = { "aif-0001": ["B" as const] };

  it("締め切り前は送られた解答で採点する", () => {
    const d = decideSubmission({ status: "in_progress", deadline, answers: saved }, sent, at("2026-11-29T01:00:00.000Z"));
    expect(d).toEqual({ ok: true, answers: sent, late: false });
  });

  it("締め切り後は、送られた解答を使わず、途中保存の解答で採点する", () => {
    const d = decideSubmission({ status: "in_progress", deadline, answers: saved }, sent, at("2026-11-29T02:00:00.000Z"));
    expect(d).toEqual({ ok: true, answers: saved, late: true });
  });

  it("送られていないときは途中保存の解答。提出済みなら断る", () => {
    expect(decideSubmission({ status: "in_progress", deadline: null, answers: saved }, undefined, new Date())).toEqual({
      ok: true,
      answers: saved,
      late: false,
    });
    expect(decideSubmission({ status: "submitted", deadline: null, answers: saved }, sent, new Date())).toEqual({ ok: false });
  });
});

describe("かかった時間（durationSec）", () => {
  it("サーバーの時刻の差。制限時間を超えない・0 より小さくならない", () => {
    expect(durationSec("2026-11-29T00:00:00.000Z", null, at("2026-11-29T00:10:00.400Z"))).toBe(600);
    expect(durationSec("2026-11-29T00:00:00.000Z", 90, at("2026-11-29T03:00:00.000Z"))).toBe(5400);
    expect(durationSec("2026-11-29T00:00:10.000Z", null, at("2026-11-29T00:00:00.000Z"))).toBe(0);
  });
});

describe("1回分の採点（gradeSet）", () => {
  it("問題ごとの正誤・正解・解説と、全体・分野別の正答率", () => {
    const r = gradeSet(
      [
        { id: "q1", domain: 1, answer: ["A"], explanation: "e1" },
        { id: "q2", domain: 2, answer: ["B", "D"], explanation: "e2", choiceNotes: [["A", "n"]] },
      ],
      { q1: ["A"], q2: ["B"] },
    );
    expect(r.correct).toBe(1);
    expect(r.rate).toBe(50);
    expect(r.items[1]).toEqual({
      id: "q2",
      correct: false,
      selected: ["B"],
      answer: ["B", "D"],
      explanation: "e2",
      expl: [{ t: "p", text: "e2" }], // 読みやすい形の解説がない問題は、explanation を段落1つにして返す
      choiceNotes: [["A", "n"]],
    });
    expect(r.items[0].choiceNotes).toEqual([]);
    expect(r.byDomain.map((d) => d.domain)).toEqual([1, 2]);
  });
});
