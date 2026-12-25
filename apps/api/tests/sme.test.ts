import { afterAll, beforeAll, expect, it } from "vitest";
import { setupApi } from "./helpers";
let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});
const a = {
  id: crypto.randomUUID(),
  q: "zaimu-001",
  ok: false,
  at: Date.now() - 1000,
};
const body = {
  account: "A",
  events: [a, { ...a, id: crypto.randomUUID(), ok: true, at: a.at + 100 }],
};
it("本人以外の保存とゲストの読み書きを拒否", async () => {
  expect((await api.call("getSmeHistory", {})).status).toBe(401);
  expect((await api.call("saveSmeHistory", body)).status).toBe(401);
  expect((await api.call("saveSmeHistory", body, "B")).status).toBe(403);
});
it("再送と別端末からの遅延を扱い、他人の記録を返さない", async () => {
  expect((await api.call("saveSmeHistory", body, "A")).status).toBe(200);
  expect((await api.call("saveSmeHistory", body, "A")).json).toEqual({
    saved: 0,
  });
  await api.call(
    "saveSmeHistory",
    {
      account: "A",
      events: [{ ...a, id: crypto.randomUUID(), at: a.at - 500 }],
    },
    "A",
  );
  expect((await api.call("getSmeHistory", {}, "A")).json).toEqual({
    account: "A",
    results: [{ questionId: a.q, answeredAt: new Date(a.at + 100).toISOString(), c: 1, w: 2, last: 1 }],
  });
  expect((await api.call("getSmeHistory", { userId: "A" }, "B")).json).toEqual({
    account: "B",
    results: [],
  });
  expect((await api.call("getPortalOverview", {}, "A")).json).toMatchObject({
    sme: { tried: 1, correct: 1, total: 3 },
  });
});
