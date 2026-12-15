/*
  回の一覧（sets.json）と、Lambda に同梱するファイル（<試験>-pool.json）の中身を作る関数（build-files.ts）の単体テスト。
  ファイルに触れずに、テストの問題を渡して確かめます。
*/
import { describe, expect, it } from "vitest";

import { buildSetFiles, checkQuestionPair, type PoolFile, type SetsFile } from "./build-files";
import { CLF, PYJ, SAA, SC } from "./exam-spec";
import type { Label } from "./types";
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

  it("選択肢がコードの印（codeChoices。Python 3 実践試験）は同梱のファイルに入る。印のない問題には付かない（2026-12-15 の PY-4）", () => {
    const withMark = makeQuestion(PYJ, 1, 3, "basic");
    withMark.body.codeChoices = true;
    withMark.body.choices = ["print(1)", "print(2)", "print(3)", "print(4)"];
    const plain = makeQuestion(PYJ, 2, 3, "basic");
    const r = buildSetFiles(PYJ, { bodies: [withMark.body, plain.body], keys: [withMark.key, plain.key], existing: [] });
    expect(r.errors).toEqual([]);
    const pool = JSON.parse(r.poolJson) as PoolFile;
    expect(pool.questions["pyj-0001"].codeChoices).toBe(true);
    expect(pool.questions["pyj-0002"]).not.toHaveProperty("codeChoices");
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

describe("情報処理安全確保支援士（SC。記号 ア〜エ・問題文の表とコード。2026-12-05）", () => {
  /** SC の科目A-2 の問題1問（回を組む形に直したあとのもの） */
  const scQuestion = (n: number, domain: number) => ({
    body: {
      id: `sc-a2-${String(n).padStart(4, "0")}`,
      exam: "sc" as const,
      domain,
      topic: `テーマ${n}`,
      level: "basic" as const,
      status: "reviewed" as const,
      question: "次の表で，適切なものはどれか。",
      blocks: [
        { t: "table" as const, caption: "表1 ルール", head: ["番号", "送信元", "宛先", "動作"], rows: [["1", "any", "10.0.0.1", "許可"]] },
        { t: "code" as const, lang: "java" as const, text: "String s = req.getParameter(\"q\");" },
      ],
      choices: ["ア の文", "イ の文", "ウ の文", "エ の文"],
      answerCount: 1,
    },
    key: {
      id: `sc-a2-${String(n).padStart(4, "0")}`,
      answer: ["ウ" as const],
      explanation: "解説",
      choiceNotes: [["ア", "誤り"], ["イ", "誤り"], ["ウ", "正しい"], ["エ", "誤り"]] as [Label, string][],
    },
  });

  it("ア〜エ の正解・表とコード（Java）のある問題は問題なし。同梱のファイルに blocks が入り、正解は body に入らない", () => {
    const q = scQuestion(1, 4);
    expect(checkQuestionPair(SC, q.body, q.key)).toEqual([]);
    const r = buildSetFiles(SC, { bodies: [q.body], keys: [q.key], existing: [] });
    expect(r.errors).toEqual([]);
    const pooled = (JSON.parse(r.poolJson) as PoolFile).questions["sc-a2-0001"];
    expect(pooled.blocks).toEqual(q.body.blocks);
    expect(pooled.answer).toEqual(["ウ"]);
    // 回の一覧（sets.json。画面が読む）には、正解の記号が入らない
    expect(r.setsJson).not.toContain("ウ");
    expect(r.summary).toBe("科目A-2：模擬試験 0回（上限 4回）、練習 分野1：0回・分野2：0回・分野3：0回・分野4：0回・分野5：0回・分野6：0回・分野7：0回");
  });

  it("AWS の記号の正解・知らない部品・列の数の合わない表・AWS の ID の形を見つける", () => {
    const q = scQuestion(1, 1);
    const errors = checkQuestionPair(
      SC,
      { ...q.body, id: "sc-0001", blocks: [{ t: "img" } as never, { t: "table", head: ["a", "b"], rows: [["1"]] }] },
      { ...q.key, id: "sc-0001", answer: ["C"], choiceNotes: [["A", "誤り"]] },
    );
    for (const part of ["ID の形が違います", "知らない部品", "列の数が見出しと違います", "正解の記号が選択肢の外", "choiceNotes の記号が選択肢の外"]) {
      expect(errors.some((e) => e.includes(part))).toBe(true);
    }
  });

  it("問題が足りれば、模擬試験は25問・35分で4回まで組める（7分野の重みどおり）", () => {
    const perDomain = { 1: 66, 2: 42, 3: 39, 4: 24, 5: 36, 6: 33, 7: 60 };
    const bodies = [];
    const keys = [];
    let n = 0;
    for (const [d, count] of Object.entries(perDomain)) {
      for (let i = 0; i < count; i++) {
        n += 1;
        const q = scQuestion(n, Number(d));
        bodies.push({ ...q.body, level: (i % 5 < 2 ? "basic" : "advanced") as "basic" | "advanced" });
        keys.push(q.key);
      }
    }
    const r = buildSetFiles(SC, { bodies, keys, existing: [] });
    expect(r.errors).toEqual([]);
    const mocks = r.sets.filter((s) => s.mode === "mock");
    expect(mocks).toHaveLength(4);
    expect(mocks.every((s) => s.questionIds.length === 25 && s.minutes === 35)).toBe(true);
    expect(mocks[0].id).toBe("sc-mock-01");
    expect(r.sets.some((s) => s.id === "sc-p7-01")).toBe(true);
  });
});
