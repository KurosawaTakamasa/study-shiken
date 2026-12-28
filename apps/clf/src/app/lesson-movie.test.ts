/*
  ゲストの採点に、動画解説の情報が正しく足されるかのテスト（docs/spec/26-lesson-movies.md）。
  動画には正解が出るので、始めたとき（採点の前）の応答には入らず、採点したあとの応答にだけ入ることを確かめます。
  中身は CLF・SAA・DVA・AIB・G検定・Python・支援士で共通（packages/cert-ui/src/lib/guest.server.ts）なので、CLF で代表して確かめます。
*/
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// 対応表は、テスト用の架空の1件に差しかえる
vi.mock("../../../api/src/content/lesson-movies.json", () => ({
  default: { clf: { "clf-0010": { file: "clf/test-movie.mp4", seconds: 121 } } },
}));

import { startGuestExam, submitGuestExam } from "./actions";

it("始めたときには入らず、採点したあとに、動画のある問題にだけ入る", async () => {
  const started = await startGuestExam("clf-p1-01");
  if (!started.ok) throw new Error(started.message);
  expect(started.questions.some((q) => q.id === "clf-0010")).toBe(true);
  expect(JSON.stringify(started)).not.toMatch(/movie|\.mp4/);

  const graded = await submitGuestExam("clf-p1-01", {});
  if (!graded.ok) throw new Error(graded.message);
  for (const item of graded.items) {
    if (item.id === "clf-0010") expect(item.movie).toEqual({ src: "https://movie.study-shiken.com/clf/test-movie.mp4", seconds: 121 });
    else expect(item).not.toHaveProperty("movie");
  }
});

it("ゲストが解けない回では、採点の応答そのものを断るので、動画の情報も届かない", async () => {
  expect(JSON.stringify(await submitGuestExam("clf-mock-02", {}))).not.toMatch(/movie|\.mp4/);
});
