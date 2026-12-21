/*
  shared/portal-overview-logic.ts（入口のマイページの集計。2026-11-29。docs/spec/10-multi-exam.md 9-11）の単体テスト。

  DB に触れない「まとめ方」だけを、場合分けで確かめます。
    - 勉強していない試験は null（入口のマイページにカードを出さない）
    - 受験の数・解いた数・最後に解いた日時・最近（新しい50問の答え。2026-12-14 から）の正答率
    - 合格の目安：基本情報は最近の模擬試験（最大3回）の得点の平均と 600、AWS AI は正答率の平均と 70。模擬試験がなければ null
      （2026-12-06 H-4 で「いちばん新しい1回」から「最近3回の平均と幅」に変えた。mockGauge のテスト：0・1・3・4回以上・練習だけ）
    - 苦手な分野：基本情報は5問以上解いた細かい分野のうち最も低いもの、AWS AI は5つの分野のうち最も低いもの
    - 次にやること：各試験のマイページと同じ考え方で、試験のサイトの絶対 URL を最大3つ
    - まとめ：連続学習日数（試験をまたいで1つ）と、勉強している試験だけの並び
*/
import type { AttemptRecord } from "@study-shiken/aif-core/my-stats";
import { CLF, SAA } from "@study-shiken/cert-core/exam-spec";
import type { AttemptRecord as CertAttemptRecord } from "@study-shiken/cert-core/my-stats";
import { describe, expect, it } from "vitest";

import {
  AIF_PASS_RATE,
  AIF_SCALED_PASS_SCORE,
  aifOverview,
  certOverview,
  DEFAULT_ORIGINS,
  feOverview,
  mockGauge,
  portalOverview,
  type AifInput,
  type CertInput,
  type FeAttempt,
  type FeInput,
} from "./portal-overview-logic";
import type { HistoryRow, QuestionMeta } from "./single-mode";

const FE = "https://fe.example.test";
const AIF = "https://aif.example.test";

// ---------------------------------------------------------------
// 基本情報のテスト用のデータ
// ---------------------------------------------------------------

/** 問題の分類。array が4問、sort が1問、crypto が1問 */
const metas: QuestionMeta[] = [
  { id: "alg-0001", category: "algorithm", subCategory: "array", difficulty: 1 },
  { id: "alg-0002", category: "algorithm", subCategory: "array", difficulty: 2 },
  { id: "alg-0003", category: "algorithm", subCategory: "array", difficulty: 3 },
  { id: "alg-0004", category: "algorithm", subCategory: "sort", difficulty: 2 },
  { id: "sec-0001", category: "security", subCategory: "crypto", difficulty: 2 },
];

const mockSets = [
  { id: "mock-01", title: "模擬試験 第1回" },
  { id: "mock-02", title: "模擬試験 第2回" },
  { id: "mock-03", title: "模擬試験 第3回" },
];

let rowNo = 0;
/** 解答の記録を1行作る。日時は「2026年11月 day 日」 */
function row(questionId: string, correct: boolean, day: number, overcome = false): HistoryRow {
  rowNo += 1;
  return { id: `h${rowNo}`, questionId, correct, answeredAt: `2026-11-${String(day).padStart(2, "0")}T01:00:00.000Z`, overcome };
}

/** 受験を1回分作る */
function feAttempt(setId: string, day: number, correctCount: number, total: number, score: number | null): FeAttempt {
  return {
    setId,
    mode: score === null ? "practice" : "mock",
    correctCount,
    total,
    score,
    submittedAt: `2026-11-${String(day).padStart(2, "0")}T02:00:00.000Z`,
  };
}

/** 基本情報の入力の、何もない形（ここに必要なものだけ足す） */
const feBase: FeInput = { attempts: [], history: [], metas, mockSets, origin: FE };

describe("feOverview（基本情報）", () => {
  it("受験も解答の記録もなければ null（勉強していない試験は出さない）", () => {
    expect(feOverview(feBase)).toBeNull();
  });

  it("1問ずつだけ解いた人：受験は0回・合格の目安は null・模擬試験の第1回を勧める。正答率は1問ずつの答えから出る", () => {
    const o = feOverview({ ...feBase, history: [row("alg-0001", true, 3)] });
    expect(o).not.toBeNull();
    expect(o?.exam).toBe("fe");
    expect(o?.answeredCount).toBe(1);
    expect(o?.attemptCount).toBe(0);
    // 2026-12-14 から：受験がなくても、1問ずつの答えで正答率を出す（前は null で「まだ」と出ていた）
    expect(o?.recentRate).toBe(100);
    expect(o?.pass).toBeNull();
    expect(o?.lastStudiedAt).toBe("2026-11-03T01:00:00.000Z");
    // 1問だけでは苦手を決められない（5問以上の分野がない）
    expect(o?.weak).toBeNull();
    expect(o?.next).toEqual([{ label: "模擬試験 第1回を解く", href: `${FE}/sets/mock-01` }]);
  });

  it("最近の正答率は、新しいほうから50問の答えの正答率（古い答えは数えない）", () => {
    // いちばん古い10問は全部不正解、そのあとの50問は40問正解 → 新しい50問だけを数えて 80%
    const history = [
      ...Array.from({ length: 10 }, (_, i) => ({ ...row("alg-0001", false, 1), answeredAt: `2026-11-01T00:${String(i).padStart(2, "0")}:00.000Z` })),
      ...Array.from({ length: 50 }, (_, i) => ({ ...row("alg-0002", i < 40, 2), answeredAt: `2026-11-02T00:${String(i).padStart(2, "0")}:00.000Z` })),
    ];
    expect(feOverview({ ...feBase, history })?.recentRate).toBe(80);
  });

  it("合格の目安は最近の模擬試験3回の得点の平均と幅、目安は 600", () => {
    const attempts = [
      feAttempt("mock-01", 1, 0, 20, 0), //     6回目（古いので数えない）
      feAttempt("practice-01", 2, 5, 5, null), // 100%
      feAttempt("mock-01", 3, 10, 20, 500), //   50%
      feAttempt("mock-02", 6, 15, 20, 750), //   75%（最も新しい模擬試験）
      feAttempt("practice-02", 4, 4, 5, null), // 80%
      feAttempt("practice-03", 5, 3, 5, null), // 60%
    ];
    const o = feOverview({ ...feBase, attempts });
    expect(o?.attemptCount).toBe(6);
    // 解答の記録（history）がないので、正答率は null（受験の数からは出さない。2026-12-14 から）
    expect(o?.recentRate).toBeNull();
    // 模擬試験は新しい順に 750・500・0 の3回（練習は入れない）。平均 417、幅 0〜750。換算スコアの項目は付けない
    expect(o?.pass).toEqual({ unit: "点", value: 417, target: 600, basis: "recent-mocks", mockCount: 3, min: 0, max: 750 });
    expect(o?.lastStudiedAt).toBe("2026-11-06T02:00:00.000Z");
    // 第1回・第2回は受けたので、第3回を勧める
    expect(o?.next).toContainEqual({ label: "模擬試験 第3回を解く", href: `${FE}/sets/mock-03` });
  });

  it("苦手な分野：5問以上解いた分野のうち最も低いもの（60%以上でも出す）。次にやることには60%未満のときだけ出す", () => {
    // array を6回（4問正解＝67%）、sort は2回（0%。5問未満なので苦手の判断に使わない）
    const history = [
      ...["alg-0001", "alg-0002", "alg-0003", "alg-0001"].map((id, i) => row(id, true, 1 + i)),
      row("alg-0002", false, 5, true),
      row("alg-0003", false, 6, true),
      row("alg-0004", false, 7, true),
      row("alg-0004", false, 8, true),
    ];
    const o = feOverview({ ...feBase, history, attempts: [feAttempt("mock-01", 9, 10, 20, 500)] });
    expect(o?.weak).toEqual({ label: "配列", rate: 67 });
    // 間違えた記録はすべて克服済みなので解き直しはなく、array は60%以上なので苦手の1問ずつもない
    expect(o?.next).toEqual([{ label: "模擬試験 第2回を解く", href: `${FE}/sets/mock-02` }]);
  });

  it("次にやること：解き直し → 苦手な分野の1問ずつ → まだ受けていない模擬試験（URL の決まりは基本情報のマイページと同じ）", () => {
    // array を5回解いて2問正解（40%。苦手）。克服していない間違いは alg-0002・alg-0003 の2問。
    // gone-0001 はプールにない問題なので数えない
    const history = [
      row("alg-0001", true, 1),
      row("alg-0001", true, 2),
      row("alg-0002", false, 3),
      row("alg-0003", false, 4),
      row("alg-0002", false, 5),
      row("gone-0001", false, 6),
    ];
    const o = feOverview({ ...feBase, history, attempts: [feAttempt("mock-01", 7, 5, 20, 250)] });
    expect(o?.weak).toEqual({ label: "配列", rate: 40 });
    expect(o?.next).toEqual([
      { label: "間違えた2問を解き直す", href: `${FE}/single?tab=retry` },
      { label: "苦手な「配列」を1問ずつ解く", href: `${FE}/single?sub=array` },
      { label: "模擬試験 第2回を解く", href: `${FE}/sets/mock-02` },
    ]);
  });

  it("模擬試験をすべて受けていれば、模擬試験は勧めない", () => {
    const attempts = mockSets.map((s, i) => feAttempt(s.id, i + 1, 20, 20, 1000));
    const o = feOverview({ ...feBase, attempts });
    expect(o?.next).toEqual([]);
  });
});

// ---------------------------------------------------------------
// AWS AI のテスト用のデータ
// ---------------------------------------------------------------

const aifSets: AifInput["sets"] = [
  { id: "aif-mock-01", mode: "mock", domain: null, number: 1, title: "模擬試験 第1回" },
  { id: "aif-mock-02", mode: "mock", domain: null, number: 2, title: "模擬試験 第2回" },
  { id: "aif-p2-01", mode: "practice", domain: 2, number: 1, title: "分野2 第1回" },
  { id: "aif-p2-02", mode: "practice", domain: 2, number: 2, title: "分野2 第2回" },
  { id: "aif-p1-01", mode: "practice", domain: 1, number: 1, title: "分野1 第1回" },
];

/** AWS AI の受験を1回分作る（分野1と分野2の成績つき） */
function aifAttempt(setId: string, day: number, rate: number, d1: [number, number], d2: [number, number]): AttemptRecord {
  return {
    id: `a-${setId}-${day}`,
    setId,
    mode: setId.startsWith("aif-mock") ? "mock" : "practice",
    correctCount: d1[0] + d2[0],
    total: d1[1] + d2[1],
    rate,
    durationSec: 60,
    byDomain: [
      { domain: 1, correct: d1[0], total: d1[1] },
      { domain: 2, correct: d2[0], total: d2[1] },
    ],
    submittedAt: `2026-11-${String(day).padStart(2, "0")}T03:00:00.000Z`,
  };
}

/** AWS AI の解答の記録を1行作る */
const aifRow = (questionId: string, correct: boolean, day: number) => ({
  questionId,
  correct,
  answeredAt: `2026-11-${String(day).padStart(2, "0")}T04:00:00.000Z`,
});

const aifBase: AifInput = { attempts: [], history: [], sets: aifSets, origin: AIF };

describe("aifOverview（AWS AI）", () => {
  it("受験も解答の記録もなければ null", () => {
    expect(aifOverview(aifBase)).toBeNull();
  });

  it("1問ずつだけ解いた人：合格の目安・苦手は null。間違えた問題の解き直しと、模擬試験の第1回を勧める", () => {
    const o = aifOverview({ ...aifBase, history: [aifRow("aif-0001", false, 2), aifRow("aif-0002", true, 3)] });
    expect(o?.exam).toBe("aif");
    expect(o?.answeredCount).toBe(2);
    expect(o?.attemptCount).toBe(0);
    expect(o?.pass).toBeNull();
    expect(o?.weak).toBeNull();
    expect(o?.lastStudiedAt).toBe("2026-11-03T04:00:00.000Z");
    expect(o?.next).toEqual([
      { label: "間違えた1問を1問ずつ解き直す", href: `${AIF}/single` },
      { label: "模擬試験 第1回を解く", href: `${AIF}/sets/aif-mock-01` },
    ]);
  });

  it("合格の目安は模擬試験の正答率の平均（ここでは2回）と 70・本番の合格スコア 700。苦手は5つの分野で最も低いもの。間違いをあとで正解した問題は数えない", () => {
    const attempts = [
      aifAttempt("aif-mock-01", 1, 60, [8, 10], [4, 10]), // 分野2 が苦手
      aifAttempt("aif-p2-01", 2, 50, [0, 0], [5, 10]),
      aifAttempt("aif-mock-01", 3, 72, [9, 10], [6, 10]), // 最も新しい模擬試験
    ];
    const history = [aifRow("aif-0001", false, 1), aifRow("aif-0001", true, 3)];
    const o = aifOverview({ ...aifBase, attempts, history });
    expect(o?.attemptCount).toBe(3);
    // 正答率は解答の記録（2問のうち1問正解）から出す（2026-12-14 から）
    expect(o?.recentRate).toBe(50);
    // 模擬試験は 72%（新しい）と 60% の2回。練習（50%）は入れない
    expect(o?.pass).toEqual({
      unit: "%",
      value: 66,
      target: AIF_PASS_RATE,
      basis: "recent-mocks",
      mockCount: 2,
      min: 60,
      max: 72,
      scaledPassScore: AIF_SCALED_PASS_SCORE,
    });
    expect(o?.weak).toEqual({ label: "GenAI の基礎", rate: 50 }); // 分野2：15/30
    // 解き直しはない（aif-0001 は最後に正解）。苦手な分野2はまだ受けていない第2回、模擬試験は第2回
    expect(o?.next).toEqual([
      { label: "苦手な「GenAI の基礎」を練習する", href: `${AIF}/sets/aif-p2-02` },
      { label: "模擬試験 第2回を解く", href: `${AIF}/sets/aif-mock-02` },
    ]);
  });

  it("苦手な分野の練習をすべて受けていれば第1回を勧める。次にやることは最大3つ", () => {
    const attempts = [
      aifAttempt("aif-p2-01", 1, 30, [0, 0], [3, 10]),
      aifAttempt("aif-p2-02", 2, 40, [0, 0], [4, 10]),
    ];
    const o = aifOverview({ ...aifBase, attempts, history: [aifRow("q1", false, 1), aifRow("q2", false, 2)] });
    expect(o?.pass).toBeNull(); // 模擬試験は受けていない
    expect(o?.next).toEqual([
      { label: "間違えた2問を1問ずつ解き直す", href: `${AIF}/single` },
      { label: "苦手な「GenAI の基礎」を練習する", href: `${AIF}/sets/aif-p2-01` },
      { label: "模擬試験 第1回を解く", href: `${AIF}/sets/aif-mock-01` },
    ]);
  });
});

describe("portalOverview（まとめ）", () => {
  const fe = feOverview({ ...feBase, history: [row("alg-0001", true, 1)] });
  const aif = aifOverview({ ...aifBase, history: [aifRow("aif-0001", true, 1)] });

  it("勉強していない試験は入れない（何も解いていなければ exams は空、連続学習日数は null）", () => {
    expect(portalOverview(null, [null, null])).toEqual({ streak: null, exams: [] });
    expect(portalOverview(null, [fe, null]).exams.map((e) => e.exam)).toEqual(["fe"]);
    expect(portalOverview(null, [null, aif]).exams.map((e) => e.exam)).toEqual(["aif"]);
    expect(portalOverview(null, [fe, aif]).exams.map((e) => e.exam)).toEqual(["fe", "aif"]);
  });

  it("連続学習日数は、画面に要る3つの項目だけを返す", () => {
    const o = portalOverview({ current: 3, longest: 5, studiedToday: true, ifStudyToday: 3 }, [fe, aif]);
    expect(o.streak).toEqual({ current: 3, longest: 5, studiedToday: true });
  });

  it("既定のリンクの先は本番のサイト", () => {
    expect(DEFAULT_ORIGINS).toEqual({
      fe: "https://study-shiken.com/fe",
      aif: "https://study-shiken.com/aif",
      clf: "https://study-shiken.com/clf",
      saa: "https://study-shiken.com/saa",
      aib: "https://study-shiken.com/aib",
      sc: "https://study-shiken.com/sc",
      // G検定（2026-12-13 の GK-4）。住所は試験の ID の gk ではなく gkentei
      gk: "https://study-shiken.com/gkentei",
      // Python 3 実践試験（2026-12-15 の PY-4）。住所は試験の ID の pyj ではなく python-jissen
      pyj: "https://study-shiken.com/python-jissen",
      // AWS デベロッパー アソシエイト（2026-12-21）。住所は試験の ID と同じ dva
      dva: "https://study-shiken.com/dva",
    });
  });
});

// ---------------------------------------------------------------
// AWS 認定 CLF・SAA（AWS-7。2026-12-02）
// ---------------------------------------------------------------

const CLF_ORIGIN = "https://clf.example.test";
const clfSets: CertInput["sets"] = [
  { id: "clf-mock-01", mode: "mock", domain: null, number: 1, title: "模擬試験 第1回" },
  { id: "clf-mock-02", mode: "mock", domain: null, number: 2, title: "模擬試験 第2回" },
  { id: "clf-p3-01", mode: "practice", domain: 3, number: 1, title: "分野3 第1回" },
  { id: "clf-p3-02", mode: "practice", domain: 3, number: 2, title: "分野3 第2回" },
];
/** CLF の受験1回分（分野1 と 分野3 の成績） */
function clfAttempt(setId: string, day: number, rate: number, d1: [number, number], d3: [number, number]): CertAttemptRecord {
  return {
    id: `${setId}-${day}`,
    exam: "clf",
    setId,
    mode: setId.includes("-mock-") ? "mock" : "practice",
    correctCount: d1[0] + d3[0],
    total: d1[1] + d3[1],
    rate,
    durationSec: 600,
    byDomain: [
      { domain: 1, correct: d1[0], total: d1[1] },
      { domain: 3, correct: d3[0], total: d3[1] },
    ].filter((d) => d.total > 0),
    submittedAt: `2026-12-0${day}T00:00:00.000Z`,
  };
}
const clfBase: CertInput = { spec: CLF, attempts: [], history: [], sets: clfSets, origin: CLF_ORIGIN };

describe("certOverview（AWS 認定 CLF・SAA）", () => {
  it("何も解いていなければ null", () => {
    expect(certOverview(clfBase)).toBeNull();
  });

  it("試験の ID・合格の目安・苦手な分野の名前を、試験の設定から取る", () => {
    const attempts = [clfAttempt("clf-mock-01", 1, 60, [8, 10], [3, 10])]; // 分野3 が苦手
    const o = certOverview({ ...clfBase, attempts, history: [{ questionId: "clf-0001", correct: true, answeredAt: "2026-12-02T00:00:00.000Z" }] });
    expect(o?.exam).toBe("clf");
    expect(o?.pass).toEqual({ unit: "%", value: 60, target: CLF.passRate, basis: "recent-mocks", mockCount: 1, min: 60, max: 60, scaledPassScore: 700 });
    expect(o?.weak).toEqual({ label: CLF.domains[2].name, rate: 30 });
    expect(o?.next).toEqual([
      { label: `苦手な「${CLF.domains[2].name}」を練習する`, href: `${CLF_ORIGIN}/sets/clf-p3-01` },
      { label: "模擬試験 第2回を解く", href: `${CLF_ORIGIN}/sets/clf-mock-02` },
    ]);
    expect(o?.lastStudiedAt).toBe("2026-12-02T00:00:00.000Z");
  });

  it("間違えたままの問題があれば、解き直しを先頭に勧める", () => {
    const history = [
      { questionId: "clf-0001", correct: false, answeredAt: "2026-12-01T00:00:00.000Z" },
      { questionId: "clf-0002", correct: false, answeredAt: "2026-12-01T00:00:00.000Z" },
      { questionId: "clf-0002", correct: true, answeredAt: "2026-12-02T00:00:00.000Z" }, // あとで正解したので数えない
    ];
    const o = certOverview({ ...clfBase, history });
    expect(o?.next[0]).toEqual({ label: "間違えた1問を1問ずつ解き直す", href: `${CLF_ORIGIN}/single` });
    expect(o?.answeredCount).toBe(3);
    expect(o?.pass).toBeNull(); // 模擬試験をまだ受けていない
  });

  it("SAA は合格の目安が 72%、本番の合格スコアは 720（CLF の 700 と違う）", () => {
    const attempt = { ...clfAttempt("saa-mock-01", 1, 75, [9, 10], [6, 10]), exam: "saa" as const };
    const o = certOverview({ spec: SAA, attempts: [attempt], history: [], sets: [], origin: "https://saa.example.test" });
    expect(o?.exam).toBe("saa");
    expect(o?.pass).toMatchObject({ unit: "%", value: 75, target: 72, scaledPassScore: SAA.scaledPassScore });
    expect(SAA.scaledPassScore).toBe(720);
  });
});

describe("mockGauge（合格の目安のゲージ。2026-12-06 H-4）", () => {
  it("模擬試験が0回（練習だけ・1問ずつだけ）なら null", () => {
    expect(mockGauge([], "%", 70)).toBeNull();
    expect(mockGauge([], "点", 600)).toBeNull();
  });

  it("1回だけなら、その回の値。幅は同じ値どうし、回数は 1", () => {
    expect(mockGauge([64], "%", 70, 700)).toEqual({
      unit: "%",
      value: 64,
      target: 70,
      basis: "recent-mocks",
      mockCount: 1,
      min: 64,
      max: 64,
      scaledPassScore: 700,
    });
  });

  it("3回なら3回の平均（整数に丸める）と幅", () => {
    // (58 + 70 + 65) / 3 = 64.33… → 64
    expect(mockGauge([58, 70, 65], "%", 70)).toEqual({ unit: "%", value: 64, target: 70, basis: "recent-mocks", mockCount: 3, min: 58, max: 70 });
  });

  it("4回以上なら新しいほうから3回だけ（古い回は入れない）", () => {
    const g = mockGauge([800, 650, 700, 100, 0], "点", 600);
    expect(g).toMatchObject({ value: 717, mockCount: 3, min: 650, max: 800 });
  });

  it("練習だけ解いた人は、どの試験でも合格の目安が出ない（練習は平均に入れない）", () => {
    const o = aifOverview({
      ...aifBase,
      attempts: [aifAttempt("aif-p2-01", 1, 90, [0, 0], [9, 10])],
    });
    expect(o?.pass).toBeNull();
    const fe = feOverview({ ...feBase, attempts: [feAttempt("practice-01", 1, 5, 5, null)] });
    expect(fe?.pass).toBeNull();
  });
});
