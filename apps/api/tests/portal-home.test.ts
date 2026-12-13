/*
  入口のホームの並べ方（updatePortalHome と、getPortalOverview の homeLayout）の結合テスト（2026-12-14）。
  本人の分だけを読み書きすること、形の違う値を断ること、ほかの設定（受験日など）を変えないことを確かめます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { PortalOverview } from "../../fe/shared/portal-overview";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

const LAYOUT = { order: ["gk", "fe", "sc"], hidden: ["aib"] };

describe("ホームの並べ方", () => {
  it("ゲストは保存できない（401）", async () => {
    const r = await api.call("updatePortalHome", { layout: LAYOUT });
    expect(r.status).toBe(401);
  });

  it("まだ選んでいなければ、getPortalOverview の homeLayout は null", async () => {
    const r = await api.call<PortalOverview>("getPortalOverview", {}, "h-user");
    expect(r.json.homeLayout).toBeNull();
  });

  it("保存すると、保存した並べ方が返り、getPortalOverview でも読める", async () => {
    const r = await api.call("updatePortalHome", { layout: LAYOUT }, "h-user");
    expect(r).toEqual({ status: 200, json: { homeLayout: LAYOUT } });
    const o = await api.call<PortalOverview>("getPortalOverview", {}, "h-user");
    expect(o.json.homeLayout).toEqual(LAYOUT);
  });

  it("受験日・文字の大きさは変わらない（同じ表の別の列）", async () => {
    await api.call("updateFontScale", { fontScale: 110 }, "h-user");
    await api.call("updatePortalHome", { layout: { order: ["fe"], hidden: [] } }, "h-user");
    const s = await api.call("getMySettings", {}, "h-user");
    expect(s.json).toEqual({ examDate: null, fontScale: 110 });
  });

  it.each([
    ["知らない試験", { order: ["xx"], hidden: [] }],
    ["同じ試験が2回", { order: ["fe", "fe"], hidden: [] }],
    ["配列でない", { order: "fe", hidden: [] }],
    ["layout がない", undefined],
  ])("形の違う値（%s）は 400 で断り、何も変えない", async (_name, layout) => {
    const r = await api.call("updatePortalHome", layout === undefined ? {} : { layout }, "h-user");
    expect(r.status).toBe(400);
    const o = await api.call<PortalOverview>("getPortalOverview", {}, "h-user");
    expect(o.json.homeLayout).toEqual({ order: ["fe"], hidden: [] });
  });

  it("null を送ると消える（最近解いた順に戻る）", async () => {
    const r = await api.call("updatePortalHome", { layout: null }, "h-user");
    expect(r.json).toEqual({ homeLayout: null });
  });

  it("本文に userId を入れても無視され、他人の並べ方は書き換わらない", async () => {
    await api.call("updatePortalHome", { layout: LAYOUT }, "h-other");
    await api.call("updatePortalHome", { layout: { order: ["sc"], hidden: [] }, userId: "h-other", id: "h-other" }, "h-user");
    const other = await api.call<PortalOverview>("getPortalOverview", {}, "h-other");
    expect(other.json.homeLayout).toEqual(LAYOUT);
  });
});
