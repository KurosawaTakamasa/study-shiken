/*
  連続学習日数（src/lib/streak.ts）の結合テスト（CF-2）。
  D1 の条件つきの書き込み（読んだときから変わっていなければ書く）が、今の DynamoDB の
  ConditionExpression と同じように働くことを確かめます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { readStreak, recordStudyDay } from "../src/lib/streak";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** 日本時間のその日の正午（日付の境目の取り違えを避けるため、昼の時刻で呼ぶ） */
const noon = (date: string) => new Date(`${date}T12:00:00+09:00`);

describe("連続学習日数", () => {
  it("まだ解いていなければ null", async () => {
    expect(await readStreak(api.db, "u1")).toBeNull();
  });

  it("初めての日は 1、次の日は 2、同じ日に何回解いても増えない", async () => {
    await recordStudyDay(api.db, "u1", noon("2026-12-01"));
    expect(await readStreak(api.db, "u1")).toEqual({ currentStreak: 1, longestStreak: 1, lastStudyDate: "2026-12-01" });
    await recordStudyDay(api.db, "u1", noon("2026-12-02"));
    await recordStudyDay(api.db, "u1", noon("2026-12-02"));
    expect(await readStreak(api.db, "u1")).toEqual({ currentStreak: 2, longestStreak: 2, lastStudyDate: "2026-12-02" });
  });

  it("1日空くと 1 からやり直し、最長の記録は残る", async () => {
    await recordStudyDay(api.db, "u1", noon("2026-12-04"));
    expect(await readStreak(api.db, "u1")).toEqual({ currentStreak: 1, longestStreak: 2, lastStudyDate: "2026-12-04" });
  });

  it("誤り報告だけをした人（UserStats はあるが lastStudyDate がない）でも、初日として記録できる", async () => {
    await api.db
      .prepare("INSERT INTO UserStats (id, userId, reportCount, createdAt, updatedAt) VALUES ('u2', 'u2', 1, 't', 't')")
      .run();
    await recordStudyDay(api.db, "u2", noon("2026-12-02"));
    const row = await api.db.prepare("SELECT currentStreak, reportCount FROM UserStats WHERE id = 'u2'").first();
    // 誤り報告の数は消さずに残る
    expect(row).toEqual({ currentStreak: 1, reportCount: 1 });
  });

  it("2つの提出が同時に来ても、1日分だけ数える", async () => {
    await Promise.all([
      recordStudyDay(api.db, "u3", noon("2026-12-02")),
      recordStudyDay(api.db, "u3", noon("2026-12-02")),
    ]);
    expect(await readStreak(api.db, "u3")).toEqual({ currentStreak: 1, longestStreak: 1, lastStudyDate: "2026-12-02" });
  });

  it("ほかの人の記録には触れない", async () => {
    expect(await readStreak(api.db, "u1")).toEqual({ currentStreak: 1, longestStreak: 2, lastStudyDate: "2026-12-04" });
  });
});
