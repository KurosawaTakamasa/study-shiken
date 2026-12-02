/*
  問題の分類の一覧（content/sets/question-summaries.generated.json）の単体テスト。
  画面はこのファイルを import で取り込みます（Cloudflare Workers にはディスクがなく、問題本文のファイルを読めないため）。
  問題を足したり、分野・難易度を直したりしたのに作り直し忘れると、セットの「分野と難易度」の表がずれるので、
  問題本文のフォルダの中身と比べて、ずれていないことを確かめます。
*/

import path from "node:path";

import { describe, expect, it } from "vitest";

import { questionBodySchema } from "../../shared/types/question-schema";
import { questionSummariesFileSchema, setsFileSchema } from "../../shared/types/set-schema";

import { BODY_DIR, QUESTION_SUMMARIES_FILE, SETS_FILE, listJsonNames, readJson } from "./content-files";
import { toQuestionSummaries } from "./question-summaries";

describe("toQuestionSummaries（問題本文から分類の一覧を作る）", () => {
  it("問題ID の順に、分野・細かい分野・難易度だけを取り出す（本文・状態などは入れない）", () => {
    const base = {
      source: "original" as const,
      theme: "テーマ",
      blocks: [{ t: "p" as const, text: "本文" }],
      optionCount: 4,
      status: "reviewed" as const,
    };
    const result = toQuestionSummaries([
      { ...base, id: "sec-0001", category: "security", subCategory: "attack", difficulty: 2 },
      { ...base, id: "alg-0002", category: "algorithm", subCategory: "array", difficulty: 1 },
    ] as Parameters<typeof toQuestionSummaries>[0]);
    expect(Object.keys(result)).toEqual(["alg-0002", "sec-0001"]);
    expect(result["alg-0002"]).toEqual({ category: "algorithm", subCategory: "array", difficulty: 1 });
  });
});

describe("question-summaries.generated.json（作ったファイル）", () => {
  const file = questionSummariesFileSchema.parse(readJson(QUESTION_SUMMARIES_FILE));

  it("問題本文のフォルダの中身と同じ（npm run content:build-summaries の実行し忘れがない）", () => {
    const bodies = listJsonNames(BODY_DIR).map((n) => questionBodySchema.parse(readJson(path.join(BODY_DIR, `${n}.json`))));
    expect(file).toEqual(toQuestionSummaries(bodies));
  });

  it("すべてのセットの問題が、一覧に入っている（入っていないと、表の数が足りなくなる）", () => {
    const { sets } = setsFileSchema.parse(readJson(SETS_FILE));
    const missing = sets.flatMap((s) => s.questionIds).filter((id) => !Object.hasOwn(file, id));
    expect(missing).toEqual([]);
  });
});
