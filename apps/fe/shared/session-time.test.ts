/*
  shared/session-time.ts（締め切りの判定）の単体テストです。
  docs/spec/02-data-model.md 2-7 にある場合分け（deadline ちょうど、猶予ちょうど、猶予を過ぎたあと、
  deadline が null）と、2回目の提出の拒否を確かめます。
*/
import { describe, expect, it } from "vitest";

import { canSave, decideSubmission, isPastCutoff, serverDurationSec, SUBMIT_GRACE_SEC } from "./session-time";
import type { Choice } from "./types/question";

const DEADLINE = "2026-11-08T12:00:00.000Z";
const at = (offsetSec: number) => new Date(Date.parse(DEADLINE) + offsetSec * 1000);

const SAVED: (Choice | null)[] = ["ア", null]; // サーバーに保存済みの解答
const SENT: (Choice | null)[] = ["イ", "ウ"]; //  提出と一緒に送られてきた解答

describe("isPastCutoff（締め切りを過ぎたか）", () => {
  it("deadline ちょうど・猶予ちょうどは、まだ過ぎていない", () => {
    expect(isPastCutoff(DEADLINE, at(0))).toBe(false);
    expect(isPastCutoff(DEADLINE, at(SUBMIT_GRACE_SEC))).toBe(false);
  });

  it("猶予を1秒でも過ぎたら、過ぎている", () => {
    expect(isPastCutoff(DEADLINE, at(SUBMIT_GRACE_SEC + 1))).toBe(true);
  });

  it("制限なし（deadline が null）は、いつまでも過ぎない", () => {
    expect(isPastCutoff(null, at(999999))).toBe(false);
  });
});

describe("canSave（途中保存を受け付けるか）", () => {
  it("解答中で締め切り前なら受け付ける", () => {
    expect(canSave("in_progress", DEADLINE, at(SUBMIT_GRACE_SEC))).toBe(true);
  });

  it("締め切りを過ぎたら拒否する", () => {
    expect(canSave("in_progress", DEADLINE, at(SUBMIT_GRACE_SEC + 1))).toBe(false);
  });

  it("提出済みなら拒否する", () => {
    expect(canSave("submitted", null, at(0))).toBe(false);
  });
});

describe("decideSubmission（どの解答で採点するか）", () => {
  const session = { status: "in_progress" as const, deadline: DEADLINE, answers: SAVED };

  it("締め切りまでに届いたら、送られた解答で採点する", () => {
    expect(decideSubmission(session, SENT, at(SUBMIT_GRACE_SEC))).toEqual({ ok: true, answers: SENT, late: false });
  });

  it("締め切りを過ぎて届いたら、拒否せず、保存済みの解答で採点する", () => {
    expect(decideSubmission(session, SENT, at(SUBMIT_GRACE_SEC + 1))).toEqual({
      ok: true,
      answers: SAVED,
      late: true,
    });
  });

  it("解答が送られてこなかったら（再開時の自動提出）、保存済みの解答で採点する", () => {
    expect(decideSubmission(session, undefined, at(0))).toEqual({ ok: true, answers: SAVED, late: false });
  });

  it("制限なしなら、いつ届いても送られた解答で採点する", () => {
    expect(decideSubmission({ ...session, deadline: null }, SENT, at(999999))).toEqual({
      ok: true,
      answers: SENT,
      late: false,
    });
  });

  it("2回目の提出は拒否する", () => {
    expect(decideSubmission({ ...session, status: "submitted" }, SENT, at(0))).toEqual({
      ok: false,
      reason: "already-submitted",
    });
  });
});

describe("serverDurationSec（かかった時間）", () => {
  const started = "2026-11-08T10:20:00.000Z"; // deadline の100分前

  it("提出の時刻 − 開始の時刻", () => {
    expect(serverDurationSec(started, 100, new Date("2026-11-08T11:00:00.000Z"))).toBe(40 * 60);
  });

  it("猶予の間に届いても、制限時間より長くしない", () => {
    expect(serverDurationSec(started, 100, at(20))).toBe(100 * 60);
  });

  it("制限なしなら、上限をかけない", () => {
    expect(serverDurationSec(started, null, at(600))).toBe(110 * 60);
  });
});
