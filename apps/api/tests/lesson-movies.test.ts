/*
  動画解説（docs/spec/26-lesson-movies.md）の結合テストと、対応表を作るスクリプトの単体テスト。
  確かめること：
    1. 採点の前の応答（問題文を返す操作）に、動画の情報が入らない（動画には正解が出るため。CLAUDE.md のルール1）
    2. 採点したあとの応答（提出・見直し・1問ずつ）には入る。動画のない問題には、項目そのものが付かない
    3. 対応表の名前が、問題 ID から推測できない形になっている
    4. スクリプトが、載せてよい動画だけを載せ、前に載せた名前を変えない
  対応表は、テスト用の架空のものに差しかえます（本物の中身が変わっても、テストの結果が変わらないように）。
*/

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { findLessonMovie, movieMinutes, type LessonMovieTable } from "../../fe/shared/lesson-movie";
import { buildLessonMovies } from "../scripts/build-lesson-movies";
import { setupApi } from "./helpers";

// vi.mock ＝ 読み込むファイルを、テスト用のものに差しかえる Vitest の機能（どの import よりも先に効く）
vi.mock("../src/content/lesson-movies.json", () => ({
  default: {
    clf: { "clf-0010": { file: "clf/test-movie.mp4", seconds: 121 } },
    aif: { "aif-0050": { file: "aif/test-movie.mp4", seconds: 121 } },
    fe: { "alg-0001": { file: "fe/test-movie.mp4", seconds: 121 } },
  },
}));

/** 動画の情報が入っているしるし（採点の前の応答に、1つも出てきてはいけない） */
const MOVIE = /movie|\.mp4/;

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

type Item = { id: string; movie?: { src: string; seconds: number } };

/** 結果の並びの中で、動画が付いているのは決まった1問だけで、ほかの問題には項目もないこと */
function expectOnly(items: Item[], id: string, src: string) {
  expect(items.length).toBeGreaterThan(1);
  for (const item of items) {
    if (item.id === id) expect(item.movie).toEqual({ src, seconds: 121 });
    else expect(item).not.toHaveProperty("movie");
  }
}

describe.each([
  {
    name: "AWS 認定（CLF）",
    exam: { exam: "clf" },
    ops: { start: "startCertSession", resume: "getCertResume", submit: "submitCertAttempt", review: "getCertReview", single: "getCertSingle", grade: "submitCertSingle", stats: "getCertMyStats" },
    setId: "clf-p1-01",
    id: "clf-0010",
    without: "clf-0025",
    src: "https://movie.study-shiken.com/clf/test-movie.mp4",
  },
  {
    name: "AWS AI",
    exam: {},
    ops: { start: "startAifSession", resume: "getAifResume", submit: "submitAifAttempt", review: "getAifReview", single: "getAifSingle", grade: "submitAifSingle", stats: "getAifMyStats" },
    setId: "aif-p1-01",
    id: "aif-0050",
    without: "aif-0026",
    src: "https://movie.study-shiken.com/aif/test-movie.mp4",
  },
])("$name", ({ exam, ops, setId, id, without, src }) => {
  it("回：始める・再開では入らず、提出と見直しでだけ入る", async () => {
    const started = await api.call<{ sessionId: string; questions: { id: string }[] }>(ops.start, { ...exam, setId }, "user-a");
    expect(started.status).toBe(200);
    expect(started.json.questions.some((q) => q.id === id)).toBe(true); // 動画のある問題が、確かに出題されている
    expect(JSON.stringify(started.json)).not.toMatch(MOVIE);
    const resumed = await api.call(ops.resume, { ...exam, setId }, "user-a");
    expect(resumed.json).not.toBeNull();
    expect(JSON.stringify(resumed.json)).not.toMatch(MOVIE);

    const done = await api.call<{ attemptId: string; items: Item[] }>(ops.submit, { ...exam, sessionId: started.json.sessionId, answers: {} }, "user-a");
    expect(done.status).toBe(200);
    expectOnly(done.json.items, id, src);
    const review = await api.call<{ items: Item[]; questions: unknown[] }>(ops.review, { ...exam, attemptId: done.json.attemptId }, "user-a");
    expectOnly(review.json.items, id, src);
    expect(JSON.stringify(review.json.questions)).not.toMatch(MOVIE);
  });

  it("1問ずつ：問題文・マイページには入らず、採点すると入る。動画のない問題には項目もない", async () => {
    expect(JSON.stringify((await api.call(ops.single, exam, "user-b")).json)).not.toMatch(MOVIE);
    const graded = await api.call<Item>(ops.grade, { ...exam, questionId: id, answer: ["A"] }, "user-b");
    expect(graded.status).toBe(200);
    expect(graded.json.movie).toEqual({ src, seconds: 121 });
    const other = await api.call<Item>(ops.grade, { ...exam, questionId: without, answer: ["A", "B"] }, "user-b");
    const one = other.status === 200 ? other : await api.call<Item>(ops.grade, { ...exam, questionId: without, answer: ["A"] }, "user-b");
    expect(one.status).toBe(200);
    expect(one.json).not.toHaveProperty("movie");
    expect(JSON.stringify((await api.call(ops.stats, exam, "user-b")).json)).not.toMatch(MOVIE);
  });

  it("ログインしていない人は、採点の操作を使えない（動画の情報も届かない）", async () => {
    const r = await api.call(ops.grade, { ...exam, questionId: id, answer: ["A"] });
    expect(r.status).toBe(401);
    expect(JSON.stringify(r.json)).not.toMatch(MOVIE);
  });
});

describe("基本情報", () => {
  const src = "https://movie.study-shiken.com/fe/test-movie.mp4";

  it("回：始めるときは入らず、提出・見直し・ゲストの採点では、正解・解説（keys）に入る", async () => {
    const set = await api.call("getSet", { setId: "mock-01" });
    expect(set.status).toBe(200);
    expect(JSON.stringify(set.json)).not.toMatch(MOVIE);
    const started = await api.call<{ sessionId: string }>("startSession", { setId: "mock-01" }, "user-a");
    expect(started.status).toBe(200);
    expect(JSON.stringify(started.json)).not.toMatch(MOVIE);

    const done = await api.call<{ attemptId: string; keys: Item[]; bodies: unknown[] }>("submitAttempt", { sessionId: started.json.sessionId }, "user-a");
    expect(done.status).toBe(200);
    expectOnly(done.json.keys, "alg-0001", src);
    expect(JSON.stringify(done.json.bodies)).not.toMatch(MOVIE);
    const review = await api.call<{ keys: Item[] }>("getReview", { attemptId: done.json.attemptId }, "user-a");
    expectOnly(review.json.keys, "alg-0001", src);
    const guest = await api.call<{ keys: Item[] }>("submitGuestAttempt", { setId: "mock-01", answers: Array(20).fill(null) });
    expectOnly(guest.json.keys, "alg-0001", src);
  });

  it("1問ずつ：採点すると入る", async () => {
    const r = await api.call<{ key: Item }>("submitSingle", { questionId: "alg-0001", chosen: "ア" }, "user-b");
    expect(r.status).toBe(200);
    expect(r.json.key.movie).toEqual({ src, seconds: 121 });
  });
});

describe("対応表の引き方", () => {
  it("ない問題・ない試験・もとから見える名前では undefined", () => {
    const table: LessonMovieTable = { clf: { "clf-0010": { file: "clf/x.mp4", seconds: 60 } } };
    expect(findLessonMovie(table, "https://m.example", "clf", "clf-0010")).toEqual({ src: "https://m.example/clf/x.mp4", seconds: 60 });
    // 青山龍星の動画がある問題にだけ、ryusei が付く
    const two: LessonMovieTable = { clf: { "clf-0010": { file: "clf/x.mp4", seconds: 60, ryusei: { file: "clf/y.mp4", seconds: 62 } } } };
    expect(findLessonMovie(two, "https://m.example", "clf", "clf-0010")).toEqual({
      src: "https://m.example/clf/x.mp4",
      seconds: 60,
      ryusei: { src: "https://m.example/clf/y.mp4", seconds: 62 },
    });
    expect(findLessonMovie(table, "https://m.example", "clf", "clf-0011")).toBeUndefined();
    expect(findLessonMovie(table, "https://m.example", "saa", "clf-0010")).toBeUndefined();
    expect(findLessonMovie(table, "https://m.example", "clf", "__proto__")).toBeUndefined();
  });

  it("見出しの分は四捨五入で、1分より短くても1分", () => {
    expect([20, 89, 90, 121].map(movieMinutes)).toEqual([1, 1, 2, 2]);
  });

  it("本物の対応表の名前は、どれも推測できない形（<試験>/<32けたの16進数>.mp4）で、重なりがない", () => {
    // 上の vi.mock は import にだけ効くので、本物はファイルとして読む
    const real = JSON.parse(readFileSync(join(import.meta.dirname, "../src/content/lesson-movies.json"), "utf8")) as LessonMovieTable;
    const files = Object.entries(real).flatMap(([exam, rows]) =>
      Object.values(rows).flatMap((row) => [row, ...(row.ryusei ? [row.ryusei] : [])]).map(({ file, seconds }) => {
        expect(file).toMatch(new RegExp(`^${exam}/[0-9a-f]{32}\\.mp4$`));
        expect(seconds).toBeGreaterThan(0);
        return file;
      }),
    );
    expect(new Set(files).size).toBe(files.length);
  });
});

describe("対応表を作るスクリプト", () => {
  const dir = mkdtempSync(join(tmpdir(), "lesson-movies-"));
  afterAll(() => rmSync(dir, { recursive: true }));
  /** 動画（中身は空）と記録を置く。log を省くと、記録のない（作っている途中の）動画になる */
  const put = (exam: string, id: string, log?: unknown) => {
    mkdirSync(join(dir, exam), { recursive: true });
    writeFileSync(join(dir, exam, `${id}.mp4`), "");
    if (log) writeFileSync(join(dir, exam, `${id}.log.json`), JSON.stringify(log));
  };

  it("問題点のある動画・記録のない動画は載せず、前に載せた名前は変えない", () => {
    put("clf", "clf-0002", { seconds: 120.88, problems: [] });
    put("clf", "clf-0001", { seconds: 100, problems: [] });
    put("clf", "clf-0003", { seconds: 90, problems: ["読みがおかしい"] });
    put("clf", "clf-0004", { seconds: 90 }); // problems の項目がない ＝ 確かめていない
    put("clf", "clf-0005");
    put("other", "other-0001", { seconds: 90, problems: [] }); // 知らない試験のフォルダは読まない
    const kept = { file: `clf/${"a".repeat(32)}.mp4`, seconds: 80 };
    const gone = { file: `saa/${"b".repeat(32)}.mp4`, seconds: 70 };

    const r = buildLessonMovies(dir, { clf: { "clf-0001": kept }, saa: { "saa-0001": gone } });
    expect(Object.keys(r.table)).toEqual(["clf", "saa"]);
    expect(Object.keys(r.table.clf!)).toEqual(["clf-0001", "clf-0002"]);
    expect(r.table.clf!["clf-0001"]).toEqual({ file: kept.file, seconds: 100 }); // 名前はそのまま、長さだけ新しくなる
    expect(r.table.clf!["clf-0002"].file).toMatch(/^clf\/[0-9a-f]{32}\.mp4$/);
    expect(r.table.clf!["clf-0002"].seconds).toBe(121);
    expect(r.table.saa).toEqual({ "saa-0001": gone }); // フォルダになくても消さない
    expect(r.added).toEqual(["clf/clf-0002"]);
    expect(r.skipped).toHaveLength(3);

    // となりの「-ryusei」のフォルダに、問題点のない動画があるときだけ、青山龍星が付く。名前は四国めたんとちがう
    mkdirSync(join(`${dir}-ryusei`, "clf"), { recursive: true });
    for (const [id, problems] of [["clf-0001", []], ["clf-0002", ["読み"]]] as const) {
      writeFileSync(join(`${dir}-ryusei`, "clf", `${id}.mp4`), "");
      writeFileSync(join(`${dir}-ryusei`, "clf", `${id}.log.json`), JSON.stringify({ seconds: 101.4, problems }));
    }
    const both = buildLessonMovies(dir, r.table).table;
    expect(both.clf!["clf-0001"].ryusei).toEqual({ file: expect.stringMatching(/^clf\/[0-9a-f]{32}\.mp4$/), seconds: 101 });
    expect(both.clf!["clf-0001"].ryusei!.file).not.toBe(kept.file);
    expect(both.clf!["clf-0002"]).not.toHaveProperty("ryusei");
    expect(buildLessonMovies(dir, both).table).toEqual(both);
    rmSync(`${dir}-ryusei`, { recursive: true });

    // もう一度動かしても、何も変わらない
    expect(buildLessonMovies(dir, r.table).table).toEqual(r.table);
  });
});
