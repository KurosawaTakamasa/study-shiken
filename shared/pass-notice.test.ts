/*
  shared/date.ts と shared/pass-notice.ts（3か月パックの期限のお知らせ）の単体テスト。
  日本の日付の境目（UTC では前の日）と、月額プランが有効な人には送らないこと、を中心に確かめます。
*/
import { describe, expect, it } from "vitest";

import { CONTACT_EMAIL, SITE_NAME } from "./brand";
import { addDays, jstDate } from "./date";
import { noticeMail, pickNoticeTargets } from "./pass-notice";

describe("jstDate・addDays（日本の日付）", () => {
  it("UTC ではまだ前の日でも、日本の日付で数える", () => {
    // UTC 2026-11-08 23:30 ＝ 日本 2026-11-09 8:30
    expect(jstDate(new Date("2026-11-08T23:30:00Z"))).toBe("2026-11-09");
    // UTC 2026-11-09 14:59 ＝ 日本 2026-11-09 23:59
    expect(jstDate(new Date("2026-11-09T14:59:00Z"))).toBe("2026-11-09");
    // UTC 2026-11-09 15:00 ＝ 日本 2026-11-10 0:00
    expect(jstDate(new Date("2026-11-09T15:00:00Z"))).toBe("2026-11-10");
  });

  it("月・年をまたいで日数を足せる", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
});

describe("pickNoticeTargets（だれに送るか）", () => {
  // Lambda が動くのは、日本の 2026-11-09 9:00（UTC 0:00）
  const now = new Date("2026-11-09T00:00:00Z");

  it("期限が7日後の人には soon、昨日だった人には expired", () => {
    const targets = pickNoticeTargets(
      [
        { id: "u-soon", passExpiresAt: "2026-11-16T05:00:00.000Z" }, //    日本 11/16 14:00 → 7日後
        { id: "u-expired", passExpiresAt: "2026-11-08T10:00:00.000Z" }, // 日本 11/8 19:00 → 昨日
        { id: "u-later", passExpiresAt: "2026-11-20T00:00:00.000Z" }, //   まだ先 → 送らない
        { id: "u-none" }, //                                                パックなし → 送らない
      ],
      now,
    );
    expect(targets.map((t) => [t.sub, t.kind])).toEqual([
      ["u-soon", "soon"],
      ["u-expired", "expired"],
    ]);
  });

  it("日本の日付で数える（UTC では15日でも、日本では16日なら7日後）", () => {
    // UTC 11/15 15:30 ＝ 日本 11/16 0:30
    const targets = pickNoticeTargets([{ id: "u", passExpiresAt: "2026-11-15T15:30:00.000Z" }], now);
    expect(targets).toHaveLength(1);
  });

  it("月額プランが有効な人には送らない", () => {
    const targets = pickNoticeTargets(
      [
        {
          id: "u-both",
          passExpiresAt: "2026-11-16T05:00:00.000Z",
          subscriptionStatus: "active",
          currentPeriodEnd: "2026-12-01T00:00:00.000Z",
        },
      ],
      now,
    );
    expect(targets).toEqual([]);
  });
});

describe("noticeMail（メールの文面）", () => {
  it("期限を日本の日付で書き、料金ページの URL を入れる", () => {
    const m = noticeMail("soon", "2026-11-15T15:30:00.000Z", "https://example.com/pricing");
    expect(m.subject).toContain("あと7日");
    expect(m.body).toContain("2026年11月16日");
    expect(m.body).toContain("https://example.com/pricing");
  });

  it("期限切れのお知らせ", () => {
    expect(noticeMail("expired", "2026-11-08T10:00:00.000Z", "https://example.com/pricing").subject).toContain("終わりました");
  });
});

describe("noticeMail（送信元が noreply のための書き添え。M7）", () => {
  it("件名にサイト名、本文に「返信できない」ことと問い合わせ先が入る", () => {
    for (const kind of ["soon", "expired"] as const) {
      const m = noticeMail(kind, "2026-11-15T15:30:00.000Z", "https://example.com/pricing");
      expect(m.subject).toContain(`【${SITE_NAME}】`);
      expect(m.body).toContain("このメールには返信できません");
      expect(m.body).toContain(CONTACT_EMAIL);
    }
  });
});
