/*
  shared/feedback.ts（誤り報告と評価）の単体テスト。
  入力の確認・連続投稿の制限・絞り込み・平均の計算・通知メールの中身を確かめます。
*/

import { describe, expect, it } from "vitest";

import {
  countChars,
  decideReportLimit,
  filterReports,
  MAIL_COMMENT_HEAD,
  ratingId,
  REPORT_COMMENT_MAX,
  REPORT_DAILY_LIMIT,
  reportMail,
  summarizeRatings,
  validateReport,
  validateScore,
  type ReportRow,
} from "./feedback";

describe("validateReport（報告の中身の確認）", () => {
  it("正しい種類とコメントは、前後の空白を除いて受け付ける", () => {
    expect(validateReport("typo", "  3行目の「，」が抜けています  ")).toEqual({
      category: "typo",
      comment: "3行目の「，」が抜けています",
    });
  });

  it("コメントは省略できる（「その他」以外）", () => {
    expect(validateReport("wrong_answer", undefined)).toEqual({ category: "wrong_answer", comment: "" });
    expect(validateReport("unclear", null)).toEqual({ category: "unclear", comment: "" });
  });

  it("知らない種類・文字でない種類は断る", () => {
    expect(() => validateReport("wrong-answer", "")).toThrow("報告の種類を選んでください");
    expect(() => validateReport(1, "")).toThrow("報告の種類を選んでください");
  });

  it("コメントは500文字までで、501文字は断る", () => {
    expect(validateReport("other", "あ".repeat(REPORT_COMMENT_MAX)).comment).toHaveLength(REPORT_COMMENT_MAX);
    expect(() => validateReport("other", "あ".repeat(REPORT_COMMENT_MAX + 1))).toThrow("500文字まで");
  });

  it("絵文字も1文字と数える（画面の「あと何文字」と同じ数え方）", () => {
    expect(countChars("😀😀")).toBe(2);
    expect(validateReport("other", "😀".repeat(REPORT_COMMENT_MAX)).comment).toBeTruthy();
  });

  it("「その他」は、コメントが空なら断る（空白だけも空とみなす）", () => {
    expect(() => validateReport("other", "   ")).toThrow("コメントを書いてください");
  });

  it("コメントが文字でなければ断る", () => {
    expect(() => validateReport("typo", 123)).toThrow("コメントの形");
  });
});

describe("validateScore（星の数の確認）", () => {
  it("1〜5 の整数だけを受け付ける", () => {
    expect(validateScore(1)).toBe(1);
    expect(validateScore(5)).toBe(5);
    for (const bad of [0, 6, 2.5, "3", null, undefined]) {
      expect(() => validateScore(bad)).toThrow("星1〜5");
    }
  });
});

describe("ratingId", () => {
  it("だれの・どの問題かで id が決まる（1人1問1件）", () => {
    expect(ratingId("sub-1", "alg-0001")).toBe("sub-1#alg-0001");
  });
});

describe("decideReportLimit（1分に1件、1日10件まで）", () => {
  // 日本時間 2026-11-14 12:00（UTC 03:00）
  const now = new Date("2026-11-14T03:00:00Z");

  it("初めての報告は受け付け、その日の1件目として覚える", () => {
    expect(decideReportLimit(null, now)).toEqual({
      ok: true,
      next: { lastReportAt: now.toISOString(), reportDay: "2026-11-14", reportCount: 1 },
    });
  });

  it("前の報告から59秒なら断り、60秒ちょうどなら受け付ける", () => {
    const at = (sec: number) => new Date(now.getTime() - sec * 1000).toISOString();
    expect(decideReportLimit({ lastReportAt: at(59), reportDay: "2026-11-14", reportCount: 1 }, now).ok).toBe(false);
    const ok = decideReportLimit({ lastReportAt: at(60), reportDay: "2026-11-14", reportCount: 1 }, now);
    expect(ok).toMatchObject({ ok: true, next: { reportCount: 2 } });
  });

  it("前の報告の時刻が未来（時計のずれ）でも断る", () => {
    const future = new Date(now.getTime() + 5000).toISOString();
    expect(decideReportLimit({ lastReportAt: future, reportDay: "2026-11-14", reportCount: 1 }, now).ok).toBe(false);
  });

  it("その日に10件送っていれば断る", () => {
    const old = new Date(now.getTime() - 3600_000).toISOString();
    const res = decideReportLimit({ lastReportAt: old, reportDay: "2026-11-14", reportCount: REPORT_DAILY_LIMIT }, now);
    expect(res).toEqual({ ok: false, message: "報告は1日10件までです。明日またお願いします" });
  });

  it("日本の日付が変われば数え直す（UTC ではまだ前の日でも）", () => {
    // 日本時間 2026-11-15 00:30 ＝ UTC 2026-11-14 15:30
    const after = new Date("2026-11-14T15:30:00Z");
    const res = decideReportLimit(
      { lastReportAt: "2026-11-14T14:00:00Z", reportDay: "2026-11-14", reportCount: REPORT_DAILY_LIMIT },
      after,
    );
    expect(res).toMatchObject({ ok: true, next: { reportDay: "2026-11-15", reportCount: 1 } });
  });
});

describe("filterReports（管理画面の絞り込み）", () => {
  const rows: ReportRow[] = [
    { id: "1", questionId: "alg-0001", category: "typo", comment: "", status: "open", createdAt: "2026-11-01T00:00:00Z" },
    { id: "2", questionId: "sec-0002", category: "wrong_answer", comment: "", status: "done", createdAt: "2026-11-03T00:00:00Z" },
    { id: "3", questionId: "alg-0010", category: "typo", comment: "", status: "open", createdAt: "2026-11-02T00:00:00Z" },
  ];

  it("条件なしなら、すべてを新しい順に並べる", () => {
    expect(filterReports(rows, { status: "all", category: "all", questionId: "" }).map((r) => r.id)).toEqual(["2", "3", "1"]);
  });

  it("状態・種類・問題ID（途中まで）で絞れる", () => {
    expect(filterReports(rows, { status: "open", category: "all", questionId: "" }).map((r) => r.id)).toEqual(["3", "1"]);
    expect(filterReports(rows, { status: "all", category: "wrong_answer", questionId: "" }).map((r) => r.id)).toEqual(["2"]);
    expect(filterReports(rows, { status: "all", category: "all", questionId: " alg- " }).map((r) => r.id)).toEqual(["3", "1"]);
  });
});

describe("summarizeRatings（問題ごとの平均評価と件数）", () => {
  it("問題ごとに件数と平均（小数第1位）を出し、平均の低い順に並べる", () => {
    const res = summarizeRatings([
      { questionId: "alg-0001", score: 5 },
      { questionId: "alg-0001", score: 4 },
      { questionId: "sec-0001", score: 2 },
      { questionId: "alg-0002", score: 1 },
      { questionId: "alg-0002", score: 2 },
      { questionId: "alg-0002", score: 4 },
    ]);
    expect(res).toEqual([
      { questionId: "sec-0001", count: 1, average: 2 },
      { questionId: "alg-0002", count: 3, average: 2.3 },
      { questionId: "alg-0001", count: 2, average: 4.5 },
    ]);
  });

  it("評価がなければ空", () => {
    expect(summarizeRatings([])).toEqual([]);
  });
});

describe("reportMail（管理者への通知メール）", () => {
  const url = "https://fe.study-shiken.com/admin/reports";

  it("件名に問題IDと種類、本文に報告の中身と管理画面の URL を入れる", () => {
    const mail = reportMail({ id: "r-1", questionId: "alg-0001", category: "wrong_answer", comment: "正解はイでは？" }, url);
    expect(mail.subject).toBe("[誤り報告] alg-0001（正解が違う）");
    expect(mail.body).toContain("問題ID：alg-0001");
    expect(mail.body).toContain("コメント（冒頭）：正解はイでは？");
    expect(mail.body).toContain("報告ID：r-1");
    expect(mail.body).toContain(url);
  });

  it("コメントは冒頭100文字までにして、続きがあれば「…」を付ける", () => {
    const long = "あ".repeat(MAIL_COMMENT_HEAD + 20);
    const mail = reportMail({ id: "r-2", questionId: "alg-0001", category: "other", comment: long }, url);
    expect(mail.body).toContain(`コメント（冒頭）：${"あ".repeat(MAIL_COMMENT_HEAD)}…`);
  });

  it("コメントがなければ「（なし）」", () => {
    const mail = reportMail({ id: "r-3", questionId: "alg-0001", category: "typo", comment: "" }, url);
    expect(mail.body).toContain("コメント（冒頭）：（なし）");
  });
});
