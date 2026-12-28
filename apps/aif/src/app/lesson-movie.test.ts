/*
  ゲストの採点に、動画解説の情報が正しく足されるかのテスト（docs/spec/26-lesson-movies.md）。
  動画には正解が出るので、始めたとき（採点の前）の応答には入らず、採点したあとの応答にだけ入ることを確かめます。
*/
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// 対応表は、テスト用の架空の1件に差しかえる
vi.mock("../../../api/src/content/lesson-movies.json", () => ({
  default: { aif: { "aif-0050": { file: "aif/test-movie.mp4", seconds: 121 } } },
}));

const { startGuestExam, submitGuestExam } = await import("./actions");

it("始めたときには入らず、採点したあとに、動画のある問題にだけ入る", async () => {
  const started = await startGuestExam("aif-p1-01");
  if (!started.ok) throw new Error(started.message);
  expect(started.questions.some((q) => q.id === "aif-0050")).toBe(true);
  expect(JSON.stringify(started)).not.toMatch(/movie|\.mp4/);

  const graded = await submitGuestExam("aif-p1-01", {});
  if (!graded.ok) throw new Error(graded.message);
  for (const item of graded.items) {
    if (item.id === "aif-0050") expect(item.movie).toEqual({ src: "https://movie.study-shiken.com/aif/test-movie.mp4", seconds: 121 });
    else expect(item).not.toHaveProperty("movie");
  }
});
