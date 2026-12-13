/*
  試験ごとの受験日（updateExamDate と、getPortalOverview の examDates）の結合テスト（2026-12-14）。
  本人の分だけを読み書きすること・形の違う値を断ること・基本情報のサイトの受験日と食い違わないことを確かめます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { addDays, jstDate } from "../../fe/shared/date";
import type { PortalOverview } from "../../fe/shared/portal-overview";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

const today = jstDate(new Date());
const d = (days: number) => addDays(today, days);

/** 本人の受験日（getPortalOverview の examDates） */
async function datesOf(user: string) {
  return (await api.call<PortalOverview>("getPortalOverview", {}, user)).json.examDates;
}

describe("試験ごとの受験日", () => {
  it("ゲストは保存できない（401）", async () => {
    expect((await api.call("updateExamDate", { exam: "gk", date: d(30) })).status).toBe(401);
  });

  it("まだ入れていなければ空", async () => {
    expect(await datesOf("ed-user")).toEqual([]);
  });

  it("試験ごとに保存でき、近い順に返る", async () => {
    await api.call("updateExamDate", { exam: "gk", date: d(60) }, "ed-user");
    const r = await api.call("updateExamDate", { exam: "sc", date: d(20) }, "ed-user");
    expect(r).toEqual({
      status: 200,
      json: {
        examDates: [
          { exam: "sc", date: d(20) },
          { exam: "gk", date: d(60) },
        ],
      },
    });
    expect(await datesOf("ed-user")).toEqual([
      { exam: "sc", date: d(20) },
      { exam: "gk", date: d(60) },
    ]);
  });

  it("同じ試験は上書き、null で消える", async () => {
    await api.call("updateExamDate", { exam: "gk", date: d(10) }, "ed-user");
    const r = await api.call<{ examDates: unknown }>("updateExamDate", { exam: "sc", date: null }, "ed-user");
    expect(r.json.examDates).toEqual([{ exam: "gk", date: d(10) }]);
  });

  it.each([
    ["知らない試験", { exam: "xx", date: d(10) }],
    ["過去の日", { exam: "gk", date: d(-1) }],
    ["存在しない日", { exam: "gk", date: "2027-02-30" }],
    ["2年より先", { exam: "gk", date: d(800) }],
  ])("形の違う値（%s）は 400 で断り、何も変えない", async (_name, body) => {
    expect((await api.call("updateExamDate", body, "ed-user")).status).toBe(400);
    expect(await datesOf("ed-user")).toEqual([{ exam: "gk", date: d(10) }]);
  });

  it("基本情報の受験日は、基本情報のサイトの受験日（getMySettings）と同じになる", async () => {
    await api.call("updateExamDate", { exam: "fe", date: d(40) }, "ed-fe");
    expect((await api.call<{ examDate: string }>("getMySettings", {}, "ed-fe")).json.examDate).toBe(d(40));
    // 基本情報のサイトで変えると、入口でもその日が見える
    await api.call("updateMySettings", { examDate: d(50) }, "ed-fe");
    expect(await datesOf("ed-fe")).toEqual([{ exam: "fe", date: d(50) }]);
    // 入口で消すと、基本情報のサイトでも消える
    await api.call("updateExamDate", { exam: "fe", date: null }, "ed-fe");
    expect((await api.call<{ examDate: string | null }>("getMySettings", {}, "ed-fe")).json.examDate).toBeNull();
    expect(await datesOf("ed-fe")).toEqual([]);
  });

  it("本文に userId を入れても無視され、他人の受験日は書き換わらない", async () => {
    await api.call("updateExamDate", { exam: "aib", date: d(5), userId: "ed-other" }, "ed-user");
    expect(await datesOf("ed-other")).toEqual([]);
  });
});
