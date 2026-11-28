/*
  入口のサイトのデータ（試験の一覧・お知らせ）の単体テスト。
  カードのリンク先の決まり（公開中だけリンクする）と、データの形が崩れていないことを確かめます。
*/
import { describe, expect, it } from "vitest";

import { EXAMS, examHref, statusLabel } from "./exams";
import { formatNewsDate, NEWS } from "./news";

describe("試験の一覧（EXAMS）", () => {
  it("基本情報は公開中で、リンク先は fe.study-shiken.com", () => {
    const fe = EXAMS.find((e) => e.id === "fe")!;
    expect(fe.status).toBe("open");
    expect(examHref(fe)).toBe("https://fe.study-shiken.com");
  });

  it("AWS AI プラクティショナーは準備中で、リンクを出さない（公開したときの URL は持っている）", () => {
    const aif = EXAMS.find((e) => e.id === "aif")!;
    expect(aif.status).toBe("preparing");
    expect(examHref(aif)).toBeNull();
    expect(aif.url).toBe("https://aif.study-shiken.com");
  });

  it("状態を変えるだけでリンクが出る（公開の切り替えは1か所）", () => {
    const aif = EXAMS.find((e) => e.id === "aif")!;
    expect(examHref({ ...aif, status: "open" })).toBe("https://aif.study-shiken.com");
  });

  it("ID は重ならず、URL は https のサブドメイン", () => {
    expect(new Set(EXAMS.map((e) => e.id)).size).toBe(EXAMS.length);
    for (const e of EXAMS) expect(e.url).toBe(`https://${e.id}.study-shiken.com`);
  });

  it("状態の印は文字でも伝える", () => {
    expect(statusLabel("open")).toBe("公開中");
    expect(statusLabel("preparing")).toBe("準備中");
  });
});

describe("お知らせ（NEWS）", () => {
  it("日付は YYYY-MM-DD の形で、新しい順に並ぶ", () => {
    for (const n of NEWS) expect(n.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const dates = NEWS.map((n) => n.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("日付を「2026年11月28日」の形にする（0 を付けない）", () => {
    expect(formatNewsDate("2026-11-28")).toBe("2026年11月28日");
    expect(formatNewsDate("2027-01-05")).toBe("2027年1月5日");
  });
});
