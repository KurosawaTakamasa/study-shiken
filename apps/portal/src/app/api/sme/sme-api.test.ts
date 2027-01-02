/*
  診断士の問題（/api/sme/questions）と採点（/api/sme/grade）のテスト。
  正解・解説・動画の場所が採点の前に届かないこと、会員だけの問題はログインした人にだけ返すこと、
  配るデータ（sme-pack.mjs が作るもの）が元のデータと合っていることを確かめます。
*/
import { readdirSync, readFileSync } from "node:fs";

import { beforeEach, expect, it, vi } from "vitest";

const { session, get } = vi.hoisted(() => ({ session: vi.fn(), get: vi.fn() }));
// "server-only" は Next.js のビルドの中だけの印なので、テストでは空のものに置きかえる
vi.mock("server-only", () => ({}));
vi.mock("@study-shiken/ui/api/proxy", () => ({ proxyToApi: session }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: async () => ({ env: { NEXT_INC_CACHE_R2_BUCKET: { get } } }) }));
// 動画の対応表は、テスト用の架空のものに差しかえる（zaimu-001 はだれでも読める問題、zaimu-051 は会員だけの問題）
vi.mock("../../../../../api/src/content/lesson-movies.json", () => ({
  default: { sme: { "zaimu-001": { file: "sme/open.mp4", seconds: 121 }, "zaimu-051": { file: "sme/member.mp4", seconds: 121 } } },
}));

import index from "@/lib/sme-index.json";
import { smeFileOf } from "@/lib/sme-member.server";

import { splitQuestion } from "../../../../sme-split.mjs";
import { POST } from "./grade/route";
import { GET } from "./questions/route";

const member = () => session.mockResolvedValueOnce(Response.json({ user: { id: "member" } }));
const questions = (subject: string, cookie?: string) =>
  GET(new Request("https://study-shiken.com/api/sme/questions?subject=" + subject, { headers: cookie ? { cookie } : {} }));
const grade = (body: unknown, cookie?: string) =>
  POST(new Request("https://study-shiken.com/api/sme/grade", { method: "POST", body: JSON.stringify(body), headers: cookie ? { cookie } : {} }));
const source = (file: string) => JSON.parse(readFileSync("content/sme/" + file, "utf8")) as { id: string; answer: number; choices: string[] }[];
const answerOf = (id: string) => source(smeFileOf(id)!).find((q) => q.id === id)!.answer;

beforeEach(() => {
  session.mockReset();
  get.mockReset();
  get.mockImplementation(async () => ({ text: async () => '{"explanation":"解説"}' }));
});

it("本文は、ログインしていない・期限切れなら返さず、知らない科目は 404", async () => {
  expect((await questions("__proto__", "session=test")).status).toBe(404);
  expect((await questions("zaimu")).status).toBe(401);
  session.mockResolvedValueOnce(Response.json(null)); // 期限切れ
  expect((await questions("zaimu", "session=test")).status).toBe(401);
  expect(get).not.toHaveBeenCalled();
});

it("本文は、ログインした人に1回の読み出しで返し、共有キャッシュに残さない", async () => {
  member();
  const r = await questions("zaimu", "session=test");
  expect(r.status).toBe(200);
  expect(r.headers.get("cache-control")).toContain("no-store");
  const [offset, length] = index.subjects.zaimu;
  expect(get.mock.calls).toEqual([[index.key, { range: { offset, length } }]]);
});

it("1問の採点は、正誤・解説・動画を返す", async () => {
  const answer = answerOf("zaimu-001");
  const r = await grade({ answers: [{ id: "zaimu-001", choice: answer }] });
  expect(r.headers.get("cache-control")).toContain("no-store");
  expect(await r.json()).toEqual({
    results: [{ id: "zaimu-001", answer, correct: true }],
    detail: { explanation: "解説", movie: { src: "https://movie.study-shiken.com/sme/open.mp4", seconds: 121 } },
  });
  expect((await (await grade({ answers: [{ id: "zaimu-001", choice: (answer + 1) % 4 }] })).json()).results[0].correct).toBe(false);
  expect(await (await grade({ answers: [{ id: "zaimu-002", choice: null }] })).json()).toMatchObject({ results: [{ correct: null }], detail: { movie: null } });
});

it("まとめての採点は、正誤だけを返し、解説は読み出さない", async () => {
  const body = await (await grade({ answers: [{ id: "zaimu-001", choice: 0 }, { id: "zaimu-002", choice: 1 }] })).json();
  expect(Object.keys(body)).toEqual(["results"]);
  expect(body.results).toHaveLength(2);
  expect(get).not.toHaveBeenCalled();
});

it("会員だけの問題が1問でも混ざっていれば、ログインしていない人には何も返さない", async () => {
  const answers = [{ id: "zaimu-001", choice: 0 }, { id: "zaimu-051", choice: 0 }];
  const r = await grade({ answers });
  expect(r.status).toBe(401);
  expect(await r.text()).toBe("");
  member();
  expect((await grade({ answers }, "session=test")).status).toBe(200);
});

it("おかしな内容は受け付けない", async () => {
  const one = (a: unknown) => ({ answers: [a] });
  const many = { answers: Array.from({ length: 501 }, () => ({ id: "zaimu-001", choice: 0 })) };
  for (const body of [null, {}, { answers: [] }, many, one(null), one({ id: "__proto__", choice: 0 }), one({ id: "zaimu-000", choice: 0 }), one({ id: "zaimu-001" }), one({ id: "zaimu-001", choice: 9 }), one({ id: "zaimu-001", choice: "1" })]) {
    expect((await grade(body)).status, JSON.stringify(body)?.slice(0, 60)).toBe(400);
  }
  expect(get).not.toHaveBeenCalled();
});

it("解説が読めないときは 503（正解だけを返して、解説のない画面にしない）", async () => {
  get.mockResolvedValueOnce(null);
  expect((await grade({ answers: [{ id: "zaimu-001", choice: 0 }] })).status).toBe(503);
});

it("配るデータが、元のデータ（content/sme）と合っていて、本文に正解・解説が入っていない", () => {
  const entries = index.questions as unknown as Record<string, number[]>;
  let count = 0;
  for (const file of readdirSync("content/sme")) {
    const list = source(file);
    for (const q of list) {
      expect(smeFileOf(q.id)).toBe(file);
      expect(entries[q.id].slice(2)).toEqual([q.answer, q.choices.length]);
      count++;
    }
    if (!file.endsWith("_01.json")) continue;
    const bodies = JSON.parse(readFileSync("public/sme/body/" + file, "utf8"));
    expect(bodies).toEqual(list.map((q) => splitQuestion(q).body));
    for (const q of bodies) expect(Object.keys(q).filter((k) => !["id", "field", "difficulty", "calc", "question", "question_figure", "choices", "new"].includes(k))).toEqual([]);
  }
  expect(count).toBe(3500);
  expect(Object.keys(entries)).toHaveLength(3500);
});
