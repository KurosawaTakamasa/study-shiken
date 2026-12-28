/*
  診断士の動画解説の入口（route.ts）のテスト。
  だれでも読める問題の動画はだれにでも、会員だけの問題の動画はログインした人にだけ返すこと、
  問題 ID からファイルの名前を求める決まりが、本物のファイルと合っていることを確かめます。
*/
import { readdirSync, readFileSync } from "node:fs";

import { beforeEach, expect, it, vi } from "vitest";

const { session } = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@study-shiken/ui/api/proxy", () => ({ proxyToApi: session }));
// 対応表は、テスト用の架空のものに差しかえる（zaimu-001 はだれでも読める問題、zaimu-051 は会員だけの問題）
vi.mock("../../../../../../api/src/content/lesson-movies.json", () => ({
  default: { sme: { "zaimu-001": { file: "sme/open.mp4", seconds: 121 }, "zaimu-051": { file: "sme/member.mp4", seconds: 121 } } },
}));

import { smeFileOf } from "@/lib/sme-member.server";

import { GET } from "./route";

const call = (id: string, cookie?: string) =>
  GET(new Request(`https://study-shiken.com/api/sme/movie?id=${encodeURIComponent(id)}`, { headers: cookie ? { cookie } : {} }));

beforeEach(() => session.mockReset());

it("動画のない問題・知らない ID は null（ログインの確かめもしない）", async () => {
  for (const id of ["zaimu-002", "zaimu-000", "__proto__", "../x", ""]) {
    const r = await call(id, "session=test");
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ movie: null });
  }
  expect(session).not.toHaveBeenCalled();
});

it("だれでも読める問題の動画は、ログインしていなくても返す", async () => {
  const r = await call("zaimu-001");
  expect(await r.json()).toEqual({ movie: { src: "https://movie.study-shiken.com/sme/open.mp4", seconds: 121 } });
  expect(r.headers.get("cache-control")).toContain("no-store");
});

it("会員だけの問題の動画は、ログインした人にだけ返す", async () => {
  expect((await call("zaimu-051")).status).toBe(401);
  session.mockResolvedValueOnce(Response.json(null)); // 期限切れ
  const expired = await call("zaimu-051", "session=test");
  expect(expired.status).toBe(401);
  expect(await expired.text()).toBe("");
  session.mockResolvedValueOnce(Response.json({ user: { id: "member" } }));
  expect((await (await call("zaimu-051", "session=test")).json()).movie.src).toContain("sme/member.mp4");
});

it("問題 ID とファイルの名前の決まりが、本物のすべてのファイルと合っている", () => {
  for (const dir of ["public/sme/data", "content/sme"]) {
    const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      for (const q of JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as { id: string }[]) expect(smeFileOf(q.id)).toBe(f);
    }
  }
});
