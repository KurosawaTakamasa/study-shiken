/*
  入口のサイトのデータ（試験の一覧・お知らせ）の単体テスト。
  カードのリンク先の決まり（公開中だけリンクする）と、データの形が崩れていないことを確かめます。
*/
import { describe, expect, it } from "vitest";

import { EXAM_CATEGORIES, EXAMS, examHref, groupExamsByCategory, statusLabel } from "./exams";
import { formatNewsDate, NEWS } from "./news";

describe("試験の一覧（EXAMS）", () => {
  it("基本情報は公開中で、リンク先は study-shiken.com/fe（2026-12-21 に fe.study-shiken.com から移した）", () => {
    const fe = EXAMS.find((e) => e.id === "fe")!;
    expect(fe.status).toBe("open");
    expect(examHref(fe)).toBe("https://study-shiken.com/fe");
  });

  it("AWS AI プラクティショナーは公開中で、リンク先は aif.study-shiken.com（2026-11-29 に公開）", () => {
    const aif = EXAMS.find((e) => e.id === "aif")!;
    expect(aif.status).toBe("open");
    expect(examHref(aif)).toBe("https://study-shiken.com/aif");
  });

  it("AWS 認定 AI Business Strategist は公開中で、リンク先は aib.study-shiken.com（2026-12-03）", () => {
    const aib = EXAMS.find((e) => e.id === "aib")!;
    expect(aib.status).toBe("open");
    expect(aib.category).toBe("cloud-ai");
    expect(examHref(aib)).toBe("https://study-shiken.com/aib");
  });

  it("情報処理安全確保支援士（科目A-2）は公開中で、分野は情報処理技術者試験（基本情報の横）。リンク先は sc.study-shiken.com（2026-12-05）", () => {
    const sc = EXAMS.find((e) => e.id === "sc")!;
    expect(sc.status).toBe("open");
    expect(sc.category).toBe("ipa");
    expect(examHref(sc)).toBe("https://study-shiken.com/sc");
    expect(groupExamsByCategory().find((g) => g.category.id === "ipa")!.exams.map((e) => e.id)).toEqual(["fe", "sc"]);
  });

  it("準備中にすると、リンクが出なくなる（公開の切り替えは status の1か所）", () => {
    const aif = EXAMS.find((e) => e.id === "aif")!;
    expect(examHref({ ...aif, status: "preparing" })).toBeNull();
  });

  it("ID は重ならず、URL は https のサブドメイン", () => {
    expect(new Set(EXAMS.map((e) => e.id)).size).toBe(EXAMS.length);
    // G検定は一覧の ID（g-kentei）と住所（gkentei）が違う（2026-12-12 の決定 Q1）。Python 3 実践試験も pyj と python-jissen（2026-12-15 の決定 Q1）
    const HOSTS: Record<string, string> = { "g-kentei": "gkentei", pyj: "python-jissen" };
    // 入口の下（study-shiken.com/<住所>）へ移した試験（2026-12-20〜。docs/spec/23-path-migration.md）
    // 2026-12-21 の PM-4 で、基本情報・情報Ⅰ・生物も移した（これで公開中の試験はすべて入口の下）
    // AWS デベロッパー アソシエイト（dva。2026-12-21）は、はじめから入口の下
    const MOVED = ["clf", "aib", "saa", "sc", "g-kentei", "pyj", "aif", "fe", "joho1", "bio", "dva", "sme"];
    for (const e of EXAMS) {
      const host = HOSTS[e.id] ?? e.id;
      expect(e.url).toBe(MOVED.includes(e.id) ? `https://study-shiken.com/${host}` : `https://${host}.study-shiken.com`);
    }
  });

  it("状態の印は文字でも伝える", () => {
    expect(statusLabel("open")).toBe("公開中");
    expect(statusLabel("preparing")).toBe("準備中");
  });
});

describe("分野（EXAM_CATEGORIES）と、分野ごとのまとめ（2026-11-29）", () => {
  it("どの試験も、ある分野に入っている（分野の id の書きまちがいがない）", () => {
    const ids = new Set(EXAM_CATEGORIES.map((c) => c.id));
    for (const e of EXAMS) expect(ids.has(e.category), e.id).toBe(true);
  });

  it("分野の id は重ならない", () => {
    expect(new Set(EXAM_CATEGORIES.map((c) => c.id)).size).toBe(EXAM_CATEGORIES.length);
  });

  it("ビジネスを含め、分野の順に並ぶ", () => {
    const groups = groupExamsByCategory();
    // プログラミングの資格は 2026-12-15 に Python 3 実践試験を公開して出るようになった
    expect(groups.map((g) => g.category.id)).toEqual(["ipa", "cloud-ai", "programming", "business", "kyotsu"]);
    expect(groups.find((g) => g.category.id === "kyotsu")!.exams.map((e) => e.id)).toEqual(["joho1", "bio"]);
  });

  it("ビジネスから同じポータルの診断士アプリへ進める", () => {
    const business = groupExamsByCategory().find((g) => g.category.id === "business")!;
    expect(business.exams.map((e) => e.id)).toEqual(["sme"]);
    expect(examHref(business.exams[0])).toBe("/sme");
    expect(groupExamsByCategory(EXAMS.filter((e) => e.id !== "sme")).some((g) => g.category.id === "business")).toBe(false);
  });

  it("AWS 認定は、おすすめの順番（CLF → AIF → SAA）とカードの並びが同じで、その後ろに AI Business Strategist（2026-12-03）と G検定（2026-12-13）", () => {
    const aws = EXAM_CATEGORIES.find((c) => c.id === "cloud-ai")!;
    const steps = aws.path!.steps.map((s) => s.examId);
    expect(steps).toEqual(["clf", "aif", "saa"]);
    // AIB はビジネスの立場の認定なので、技術の段階の順番には入れず、カードだけ最後に並べる（exams.ts の説明）
    // デベロッパー アソシエイト（dva。2026-12-21）は、SAA と同じアソシエイトなので SAA のすぐ後ろ（おすすめの順番には入れない）
    expect(groupExamsByCategory().find((g) => g.category.id === "cloud-ai")!.exams.map((e) => e.id)).toEqual([...steps, "dva", "aib", "g-kentei"]);
    for (const id of steps) expect(examHref(EXAMS.find((e) => e.id === id)!), id).not.toBeNull();
  });

  it("おすすめの順番に、公開していない試験や、ない試験を書かない", () => {
    for (const c of EXAM_CATEGORIES) {
      for (const step of c.path?.steps ?? []) {
        const exam = EXAMS.find((e) => e.id === step.examId);
        expect(exam?.category, `${c.id}:${step.examId}`).toBe(c.id);
        expect(exam?.status, step.examId).toBe("open");
      }
    }
  });

  it("カードをそろえるため、できることは3つ、目安の印は2つまで", () => {
    for (const e of EXAMS) {
      expect(e.features, e.id).toHaveLength(3);
      expect(e.tags.length, e.id).toBeLessThanOrEqual(2);
    }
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
