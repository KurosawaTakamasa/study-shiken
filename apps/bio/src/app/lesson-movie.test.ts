/*
  採点の結果に、動画解説の情報が正しく足されるかのテスト（docs/spec/26-lesson-movies.md）。
  動画には正解が出るので、問題文を返す操作の応答には入らず、採点したあとの応答にだけ入ることを確かめます。
*/
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
/*
  対応表は、テスト用の架空のものに差しかえる。
  どの問題を引いても同じ動画が見つかるようにはせず、決まった1問（bio-0001）にだけ動画があることにする
*/
vi.mock("../../../api/src/content/lesson-movies.json", () => ({
  default: { bio: { "bio-0001": { file: "bio/test-movie.mp4", seconds: 121 } } },
}));

const { getSingleQuestions, gradeSingle, startExam, submitExam } = await import("./actions");

const MOVIE = { src: "https://movie.study-shiken.com/bio/test-movie.mp4", seconds: 121 };

it("1問ずつ：問題文には入らず、採点すると入る。動画のない問題には項目もない", async () => {
  expect(JSON.stringify(await getSingleQuestions(["bio-0001"]))).not.toMatch(/movie|\.mp4/);
  const withMovie = await gradeSingle("bio-0001", {});
  expect(withMovie.ok && withMovie.graded.movie).toEqual(MOVIE);
  const without = await gradeSingle("bio-0002", {});
  if (!without.ok) throw new Error(without.message);
  expect(without.graded).not.toHaveProperty("movie");
});

it("回：始めたときには入らず、採点の結果では、動画のある問題にだけ入る", async () => {
  expect(JSON.stringify(await startExam("bio-kiso-mock-01"))).not.toMatch(/movie|\.mp4/);
  const graded = await submitExam("bio-kiso-mock-01", {});
  if (!graded.ok) throw new Error(graded.message);
  // 動画のある問題が、確かにこの回に入っていること（入っていないと、下の確かめが空回りするため）
  expect(graded.items.some((q) => q.id === "bio-0001")).toBe(true);
  for (const q of graded.items) expect(q.movie).toEqual(q.id === "bio-0001" ? MOVIE : undefined);
});
