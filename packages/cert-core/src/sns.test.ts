/*
  X の「今日の1問」をほかの試験に広げる決まり（sns.ts）の単体テスト（S-2。docs/spec/18-sns-multi-exam.md）。
  確かめること：
    - 曜日の割りふり（夜：月 sc・火 clf・水 aif・木 saa・金 aib・土 gk・日 pyj。昼：水 dva だけ）
    - 配信の問題の ID だけを受け付ける（練習・模擬試験の問題の ID は false）
    - 問題のファイルを本文・正解に分けるとき、知らない項目（正解のメモなど）を本文に写さない
    - 予定の形と中身の確かめ（ハッシュタグ・曜日・承認と状態）
    - 採点で、届いた値を信じない
*/
import { describe, expect, it } from "vitest";

import {
  buildSnsFiles,
  checkSnsQueue,
  gradeSnsChoice,
  isSnsExplanationPublic,
  isSnsQuestionId,
  parseSnsQueue,
  SNS_HASHTAGS,
  snsDomainName,
  snsExamOn,
  snsLabels,
  type SnsQueueItem,
} from "./sns";

describe("曜日の割りふり", () => {
  it("2026-12-07（月）から1週間", () => {
    // 2026-12-07 は月曜日
    const week = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"];
    expect(week.map((day) => snsExamOn("evening", day))).toEqual(["sc", "clf", "aif", "saa", "aib", "gk", "pyj"]);
    expect(week.map((day) => snsExamOn("noon", day))).toEqual([null, null, "dva", null, null, null, null]);
  });
});

describe("配信の問題の ID", () => {
  it("<試験>-sns-<4桁> だけを受け付ける", () => {
    expect(isSnsQuestionId("sc", "sc-sns-0001")).toBe(true);
    expect(isSnsQuestionId("sc", "sc-a2-0001")).toBe(false); // 練習・模擬試験の問題
    expect(isSnsQuestionId("clf", "clf-0001")).toBe(false);
    expect(isSnsQuestionId("clf", "sc-sns-0001")).toBe(false); // ほかの試験の配信の問題
    expect(isSnsQuestionId("aif", "aif-sns-0001x")).toBe(false);
    expect(isSnsQuestionId("aif", 1)).toBe(false);
  });

  it("記号と分野の名前は試験ごと", () => {
    expect(snsLabels("sc")[0]).toBe("ア");
    expect(snsLabels("saa")[0]).toBe("A");
    expect(snsDomainName("aif", 1)).toBe("AI と ML の基礎");
    expect(snsDomainName("clf", 1)).toBe("クラウドのコンセプト");
  });
});

/** テスト用の AWS 認定の形の問題 */
const clfBody = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  exam: "clf",
  domain: 1,
  topic: "テーマ",
  level: "basic",
  status: "reviewed",
  question: "問題文",
  choices: ["一", "二", "三", "四"],
  answerCount: 1,
  ...extra,
});
const clfKey = (id: string) => ({ id, answer: ["B"], explanation: "解説", factCheck: { checkedOn: "2026-12-06", sources: [] } });

describe("生成ファイルの中身", () => {
  it("知らない項目は本文に写さず、作業の記録は正解に写さない", () => {
    const r = buildSnsFiles("clf", [clfBody("clf-sns-0001", { secretMemo: "正解は B" })], [clfKey("clf-sns-0001")]);
    expect(r.errors).toEqual([]);
    expect(r.bodies[0]).not.toHaveProperty("secretMemo");
    expect(r.keys[0]).not.toHaveProperty("factCheck");
    expect(r.keys[0].answer).toEqual(["B"]);
  });

  it("支援士の形（記号 ア〜エ・answerCount なし）を直して読む", () => {
    const body = { id: "sc-sns-0001", exam: "sc", subject: "a2", domain: 1, topic: "t", level: "basic", status: "draft", question: "q", choices: ["1", "2", "3", "4"] };
    const r = buildSnsFiles("sc", [body], [{ id: "sc-sns-0001", answer: ["イ"], explanation: "e" }]);
    expect(r.errors).toEqual([]);
    expect(r.bodies[0]).toMatchObject({ exam: "sc", answerCount: 1 });
  });

  it("形の違う ID・正解のない問題・記号の違う正解は誤り", () => {
    const r = buildSnsFiles(
      "clf",
      [clfBody("clf-0001"), clfBody("clf-sns-0002"), clfBody("clf-sns-0003")],
      [clfKey("clf-0001"), { id: "clf-sns-0003", answer: ["ア"], explanation: "e" }],
    );
    expect(r.errors.join("\n")).toMatch(/clf-0001：ID は/);
    expect(r.errors.join("\n")).toMatch(/clf-sns-0002：正解・解説のファイル/);
    expect(r.errors.join("\n")).toMatch(/clf-sns-0003：正解の記号/);
  });
});

/** テスト用の予定1件（2026-12-08 は火曜日 ＝ CLF の日） */
const item = (extra: Partial<SnsQueueItem> = {}): SnsQueueItem => ({
  date: "2026-12-08",
  questionId: "clf-sns-0001",
  xText: `【今日の1問】問題\n${SNS_HASHTAGS.clf.join(" ")}`,
  altText: "画像の説明",
  approved: true,
  ...extra,
});

describe("配信の予定", () => {
  it("形の違う予定は読まない（ほかの試験の ID・項目の過不足）", () => {
    expect(parseSnsQueue([item()], "clf")).toHaveLength(1);
    expect(() => parseSnsQueue([item({ questionId: "clf-0001" })], "clf")).toThrow();
    expect(() => parseSnsQueue([{ ...item(), extra: 1 }], "clf")).toThrow();
    expect(() => parseSnsQueue({}, "clf")).toThrow();
  });

  it("曜日・ハッシュタグ・承認と状態を確かめる", () => {
    const statusOf = (id: string) => (id === "clf-sns-0001" ? "draft" : id === "clf-sns-0002" ? "reviewed" : undefined);
    expect(checkSnsQueue([item({ questionId: "clf-sns-0002" })], "clf", statusOf)).toEqual([]);
    const errors = checkSnsQueue(
      [item(), item({ date: "2026-12-07", questionId: "clf-sns-0002", xText: "タグなし" }), item({ date: "2026-12-15", questionId: "clf-sns-0009" })],
      "clf",
      statusOf,
    ).join("\n");
    expect(errors).toMatch(/status が draft/);
    expect(errors).toMatch(/clf を配信する曜日ではありません/);
    expect(errors).toMatch(/ハッシュタグ #AWS認定/);
    expect(errors).toMatch(/clf-sns-0009\.json）がありません/);
  });

  it("解説を最初から載せるのは、承認済みの予定の配信の翌日から", () => {
    const queue = [item(), item({ date: "2026-12-15", questionId: "clf-sns-0002", approved: false })];
    expect(isSnsExplanationPublic(queue, "clf-sns-0001", "2026-12-08")).toBe(false); // 当日
    expect(isSnsExplanationPublic(queue, "clf-sns-0001", "2026-12-09")).toBe(true); // 翌日
    expect(isSnsExplanationPublic(queue, "clf-sns-0002", "2026-12-20")).toBe(false); // 承認していない
    expect(isSnsExplanationPublic(queue, "clf-sns-0003", "2026-12-20")).toBe(false); // 予定にない
  });
});

describe("採点", () => {
  const built = buildSnsFiles("clf", [clfBody("clf-sns-0001"), clfBody("clf-sns-0002", { choices: ["1", "2", "3", "4", "5"], answerCount: 2 })], [
    clfKey("clf-sns-0001"),
    { id: "clf-sns-0002", answer: ["A", "C"], explanation: "e" },
  ]);
  const [single, multi] = built.bodies;
  const [singleKey, multiKey] = built.keys;

  it("正しい形の答えを採点する（複数選択は順番に関係なく）", () => {
    expect(gradeSnsChoice(single, singleKey, ["B"])).toMatchObject({ ok: true, correct: true });
    expect(gradeSnsChoice(single, singleKey, ["A"])).toMatchObject({ ok: true, correct: false });
    expect(gradeSnsChoice(multi, multiKey, ["C", "A"])).toMatchObject({ ok: true, correct: true });
  });

  it("届いた値が形どおりでなければ採点しない", () => {
    expect(gradeSnsChoice(single, singleKey, "B")).toEqual({ ok: false });
    expect(gradeSnsChoice(single, singleKey, ["E"])).toEqual({ ok: false }); // 選択肢にない記号
    expect(gradeSnsChoice(single, singleKey, ["ア"])).toEqual({ ok: false }); // ほかの試験の記号
    expect(gradeSnsChoice(single, singleKey, ["A", "B"])).toEqual({ ok: false }); // 数が違う
    expect(gradeSnsChoice(multi, multiKey, ["A", "A"])).toEqual({ ok: false }); // 同じ記号を2回
  });
});
