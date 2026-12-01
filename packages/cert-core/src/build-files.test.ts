/*
  回の一覧（sets.json）と、Lambda に同梱するファイル（<試験>-pool.json）の中身を作る関数（build-files.ts）の単体テスト。
  ファイルに触れずに、テストの問題を渡して確かめます。
*/
import { describe, expect, it } from "vitest";

import { buildSetFiles, checkQuestionPair, type PoolFile, type SetsFile } from "./build-files";
import { CLF, SAA } from "./exam-spec";
import { makeQuestion, makeQuestions, PLAN_300 } from "./test-fixtures";

describe("出してよい問題だけを使う（CLAUDE.md のルール6）", () => {
  it("draft・外す印・key のないものは、回にも同梱のファイルにも入れない", () => {
    const ok = makeQuestion(CLF, 1, 1, "basic");
    const draft = makeQuestion(CLF, 2, 1, "basic", "draft");
    const excluded = makeQuestion(CLF, 3, 2, "advanced", "published");
    excluded.key.exclude = { reason: "提供終了" };
    const r = buildSetFiles(CLF, { bodies: [ok.body, draft.body, excluded.body], keys: [ok.key, draft.key, excluded.key], existing: [] });
    expect(r.errors).toEqual([]);
    expect(r.usableCount).toBe(1);
    const pool = JSON.parse(r.poolJson) as PoolFile;
    expect(Object.keys(pool.questions)).toEqual(["clf-0001"]);
  });

  it("reviewed なのに key がない問題は、黙って外さずにエラーにする", () => {
    const q = makeQuestion(CLF, 1, 1, "basic");
    const r = buildSetFiles(CLF, { bodies: [q.body], keys: [], existing: [] });
    expect(r.errors).toEqual(["clf-0001：key のファイルがありません"]);
    expect(r.setsJson).toBe("");
  });
});

describe("見本しかない（問題が少ない）とき", () => {
  it("回は0でも、エラーにならず、同梱のファイルには問題が入る（1問ずつで出せる）", () => {
    const qs = [1, 2, 3, 4, 5].map((n) => makeQuestion(SAA, n, ((n - 1) % 4) + 1, "advanced"));
    const r = buildSetFiles(SAA, { bodies: qs.map((q) => q.body), keys: qs.map((q) => q.key), existing: [] });
    expect(r.errors).toEqual([]);
    expect(r.sets).toEqual([]);
    expect((JSON.parse(r.setsJson) as SetsFile).sets).toEqual([]);
    expect(Object.keys((JSON.parse(r.poolJson) as PoolFile).questions)).toHaveLength(5);
    expect(r.summary).toBe("SAA-C03：模擬試験 0回（上限 3回）、練習 分野1：0回・分野2：0回・分野3：0回・分野4：0回");
  });
});

describe("300問のとき", () => {
  const { bodies, keys } = makeQuestions(CLF, PLAN_300.clf);
  const r = buildSetFiles(CLF, { bodies, keys, existing: [] });

  it("模擬試験3回・練習29回", () => {
    expect(r.errors).toEqual([]);
    expect(r.summary).toBe("CLF-C02：模擬試験 3回（上限 3回）、練習 分野1：7回・分野2：9回・分野3：10回・分野4：3回");
  });

  it("sets.json には正解・解説が入らない。同梱のファイルには入る", () => {
    expect(r.setsJson).not.toContain('"answer"');
    expect(r.setsJson).not.toContain("explanation");
    const pool = JSON.parse(r.poolJson) as PoolFile;
    expect(pool.exam).toBe("clf");
    expect(pool.questions["clf-0001"]).toMatchObject({ answer: ["A"], explanation: "解説 1", choiceNotes: [] });
    // 作業の記録（状態・難易度）は同梱しない
    expect(pool.questions["clf-0001"]).not.toHaveProperty("status");
    expect(pool.questions["clf-0001"]).not.toHaveProperty("level");
  });

  it("並び順が変わっても、同じファイルができる（ID の順に並べ直すため）", () => {
    const again = buildSetFiles(CLF, { bodies: [...bodies].reverse(), keys, existing: [] });
    expect(again.setsJson).toBe(r.setsJson);
    expect(again.poolJson).toBe(r.poolJson);
  });

  it("すでにある回に、出してはいけなくなった問題があれば、組み直さずに止める", () => {
    const first = r.sets[0].questionIds[0];
    const changed = bodies.map((b) => (b.id === first ? { ...b, status: "draft" as const } : b));
    const stop = buildSetFiles(CLF, { bodies: changed, keys, existing: r.sets });
    expect(stop.errors.some((e) => e.startsWith("すでにある回：") && e.includes(first))).toBe(true);
    expect(stop.poolJson).toBe("");
  });
});

describe("コードのかたまりを持つ問題", () => {
  it("code は同梱のファイルにそのまま入る。読めない JSON は止める", () => {
    const q = makeQuestion(SAA, 1, 1, "advanced");
    q.body.code = { lang: "json", text: '{\n  "Effect": "Deny"\n}', caption: "SCP" };
    const ok = buildSetFiles(SAA, { bodies: [q.body], keys: [q.key], existing: [] });
    expect(ok.errors).toEqual([]);
    expect((JSON.parse(ok.poolJson) as PoolFile).questions["saa-0001"].code).toEqual(q.body.code);

    q.body.code = { lang: "json", text: "{ Effect: Deny }" };
    expect(buildSetFiles(SAA, { bodies: [q.body], keys: [q.key], existing: [] }).errors).toEqual(["saa-0001：code：JSON として読めません"]);
  });
});

describe("1問の形の確かめ（checkQuestionPair）", () => {
  it("正しい問題（択一・複数選択）は問題なし", () => {
    const one = makeQuestion(CLF, 1, 1, "basic");
    expect(checkQuestionPair(CLF, one.body, one.key)).toEqual([]);
    const two = makeQuestion(CLF, 2, 3, "advanced");
    two.body.choices = ["a", "b", "c", "d", "e"];
    two.body.answerCount = 2;
    two.key.answer = ["B", "E"];
    expect(checkQuestionPair(CLF, two.body, two.key)).toEqual([]);
  });

  it("採点が壊れる形を見つける", () => {
    const q = makeQuestion(CLF, 1, 1, "basic");
    const errors = checkQuestionPair(
      CLF,
      { ...q.body, id: "aif-0001", exam: "saa", domain: 5, answerCount: 3 },
      { ...q.key, id: "clf-0009", answer: ["A", "E"] },
    );
    for (const part of ["ID は clf-0001 の形", "exam が saa", "key の ID が clf-0009", "分野 5 はありません", "answerCount は 1〜2", "正解の数（2）", "選択肢の外"]) {
      expect(errors.some((e) => e.includes(part))).toBe(true);
    }
  });
});
