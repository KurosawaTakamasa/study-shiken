/*
  packages/roadmap の単体テスト（docs/spec/17-growth.md 5-2）。
    1. データの抜け：道や話題に出てくる試験の id がすべて NODES にあるか、URL の形、練習の回（setId）と記事が実在するか
    2. 入口の今の表示と同じか：試験の並び・名前、分野の並び・見出し、おすすめの順番
    3. recommendNext の決まり（recommend.ts の先頭の説明のとおりか）
    4. 「対応」の札（2026-12-06。docs/spec/20-glossary-badge-gauge.md の H-2）：出典と確認日があり、確認日から 92日以内か
  setId と記事は、各アプリのファイル（content/sets/sets.json・src/app/articles/<slug>）を実際に読んで確かめます。
  回の id を変えたり記事を消したりしたときに、ここで気づけるようにするためです。
*/
import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { EDGES } from "./edges";
import { CATEGORIES, formatCheckedOn, getNode, isLive, liveNodes, NODES, type ExamId } from "./nodes";
import { MAX_STEPS, nextExams, practicesFor, recommendNext, stepHref } from "./recommend";
import { OVERVIEW_ARTICLES, TAGS, TOPIC_LINKS } from "./topics";

/** リポジトリのいちばん上のフォルダ（このファイルは packages/roadmap/src/ にある） */
const ROOT = new URL("../../../", import.meta.url);

/**
 * あるアプリの回の id の一覧を、content/sets/sets.json から読む。
 *
 * @param exam 試験の id（アプリのフォルダの名前と同じ）
 * @returns 回の id の集合
 */
function setIdsOf(exam: ExamId): Set<string> {
  const file = new URL(`apps/${exam}/content/sets/sets.json`, ROOT);
  const json = JSON.parse(readFileSync(file, "utf8")) as { sets: { id: string }[] };
  return new Set(json.sets.map((s) => s.id));
}

const nodeIds = new Set(NODES.map((n) => n.id));
const tagSet = new Set(TAGS.map((t) => t.tag));

describe("データの抜け", () => {
  it("試験の id は重ならず、分野はすべて CATEGORIES にある", () => {
    expect(nodeIds.size).toBe(NODES.length);
    const categoryIds = new Set(CATEGORIES.map((c) => c.id));
    for (const n of NODES) expect(categoryIds.has(n.category), n.id).toBe(true);
  });

  it("公開中の試験の URL は https://<id>.study-shiken.com。予定の試験は URL を持たない", () => {
    for (const n of NODES) {
      if (isLive(n)) {
        expect(n.url.startsWith("https://"), n.id).toBe(true);
        // G検定だけは、道の ID（g-kentei）と住所（gkentei）が違う（住所は 2026-12-12 の決定 Q1）
        // Python 3 実践試験も、道の ID（pyj）と住所（python-jissen）が違う（2026-12-15 の決定 Q1）
        const host = n.id === "g-kentei" ? "gkentei" : n.id === "pyj" ? "python-jissen" : n.id;
        // 入口の下（study-shiken.com/<住所>）へ移した試験（2026-12-20〜。docs/spec/23-path-migration.md）
        // 2026-12-21 の PM-4 で、基本情報・情報Ⅰ・生物も移した（これで公開中の試験はすべて入口の下）
        // AWS デベロッパー アソシエイト（dva。2026-12-21）は、はじめから入口の下
        const moved = ["clf", "aib", "saa", "sc", "g-kentei", "pyj", "aif", "fe", "joho1", "bio", "dva"];
        expect(n.url).toBe(moved.includes(n.id) ? `https://study-shiken.com/${host}` : `https://${host}.study-shiken.com`);
        expect(n.features).toHaveLength(3);
        expect(n.badges.length).toBeLessThanOrEqual(2);
      } else {
        expect("url" in n, n.id).toBe(false);
      }
    }
  });

  it("試験のタグは、すべて TAGS にある", () => {
    for (const n of NODES) for (const t of n.tags) expect(tagSet.has(t), `${n.id}:${t}`).toBe(true);
  });

  it("道（EDGES）の両端は NODES にあり、自分への道や同じ組の重なりがない。理由は1文", () => {
    const pairs = new Set<string>();
    for (const e of EDGES) {
      expect(nodeIds.has(e.from), e.from).toBe(true);
      expect(nodeIds.has(e.to), e.to).toBe(true);
      expect(e.from).not.toBe(e.to);
      // related は向きがないので、並びをそろえてから重なりを見る
      const key = e.kind === "related" ? [e.from, e.to].sort().join("~") : `${e.from}>${e.to}`;
      expect(pairs.has(key), key).toBe(false);
      pairs.add(key);
      expect(e.reason.endsWith("。"), e.reason).toBe(true);
      expect(e.reason.slice(0, -1)).not.toContain("。");
    }
  });

  it("話題（TOPIC_LINKS）の試験は公開中で、タグは TAGS にあり、練習の回（setId）がそのアプリに実在する", () => {
    for (const link of TOPIC_LINKS) {
      const node = getNode(link.exam);
      expect(node && isLive(node), link.exam).toBe(true);
      expect(tagSet.has(link.tag), link.tag).toBe(true);
      expect(setIdsOf(link.exam).has(link.practice.setId), `${link.exam}:${link.practice.setId}`).toBe(true);
    }
  });

  it("「〜とは？」の記事は、公開中の試験のアプリに実在する", () => {
    for (const [exam, article] of Object.entries(OVERVIEW_ARTICLES)) {
      const node = getNode(exam);
      expect(node && isLive(node), exam).toBe(true);
      expect(existsSync(new URL(`apps/${exam}/src/app/articles/${article!.slug}`, ROOT)), article!.slug).toBe(true);
    }
  });

  it("おすすめの順番（path）の試験は公開中で、同じ分野に入っている", () => {
    for (const c of CATEGORIES) {
      for (const step of c.path?.steps ?? []) {
        const node = getNode(step.examId);
        expect(node && isLive(node), step.examId).toBe(true);
        expect(node!.category).toBe(c.id);
      }
    }
  });

  it("予定の試験（応用情報・中小企業診断士）は planned で入っている。G検定は 2026-12-13、DVA は 2026-12-21 に公開した", () => {
    for (const id of ["ap", "sme"] as const) expect(getNode(id)?.status, id).toBe("planned");
    expect(getNode("g-kentei")?.status).toBe("live");
    expect(getNode("dva")?.status).toBe("live");
  });
});

describe("入口の今の表示と同じ（2026-12-06 に apps/portal/src/lib/exams.ts から移した中身）", () => {
  it("公開中の試験の並びと名前", () => {
    expect(liveNodes().map((n) => [n.id, n.name])).toEqual([
      ["fe", "基本情報技術者試験 科目B"],
      ["sc", "情報処理安全確保支援士 科目A-2"],
      ["clf", "AWS 認定 クラウドプラクティショナー"],
      ["aif", "AWS 認定 AI プラクティショナー"],
      ["saa", "AWS 認定 ソリューションアーキテクト アソシエイト"],
      ["dva", "AWS 認定 デベロッパー アソシエイト"],
      ["aib", "AWS 認定 AI Business Strategist"],
      ["g-kentei", "G検定（ジェネラリスト検定）"],
      ["joho1", "共通テスト 情報Ⅰ"],
      ["bio", "高校生物（生物基礎）"],
      ["pyj", "Python 3 エンジニア認定実践試験"],
    ]);
  });

  it("分野の並びと見出し、AWS 認定のおすすめの順番", () => {
    expect(CATEGORIES.map((c) => [c.id, c.title])).toEqual([
      ["ipa", "情報処理技術者試験（国家試験）"],
      ["cloud-ai", "クラウド・AI の資格"],
      // 2026-12-15 に足した（Python 3 実践試験）。公開中の試験がないうちは、トップに出ない
      ["programming", "プログラミングの資格"],
      ["business", "ビジネス・経営の資格"],
      ["kyotsu", "大学入学共通テスト"],
    ]);
    expect(CATEGORIES.find((c) => c.id === "cloud-ai")!.path!.steps.map((s) => s.examId)).toEqual(["clf", "aif", "saa"]);
  });
});

describe("recommendNext の決まり", () => {
  it("結果で目安に届いた → step-up の次の試験が先（CLF → SAA、基本情報 → 支援士）", () => {
    const clf = recommendNext({ where: "result", exam: "clf", passed: true });
    expect(clf[0]).toMatchObject({ kind: "exam", examId: "saa", href: "https://study-shiken.com/saa" });
    expect(clf[1]).toMatchObject({ kind: "exam", examId: "aif" }); // related はそのあと

    const fe = recommendNext({ where: "result", exam: "fe", passed: true });
    expect(fe[0]).toMatchObject({ kind: "exam", examId: "sc" });
  });

  it("結果で目安に届いた → 次の試験の「〜とは？」の記事も出す", () => {
    const fe = recommendNext({ where: "result", exam: "fe", passed: true });
    expect(fe.map((s) => s.kind)).toEqual(["exam", "article", "practice"]);
    expect(fe[1].href).toBe("https://study-shiken.com/sc/articles/sc-overview");
  });

  it("結果で届いていない → 同じ試験の話題の練習だけ（ほかの試験は出さない）", () => {
    const steps = recommendNext({ where: "result", exam: "sc", passed: false, tags: ["network"] });
    expect(steps.every((s) => s.examId === "sc")).toBe(true);
    expect(steps.map((s) => s.href)).toEqual([
      "https://study-shiken.com/sc/sets/sc-p3-01",
      "https://study-shiken.com/sc/sets/sc-p6-01",
      "https://study-shiken.com/sc/articles/sc-overview",
    ]);
  });

  it("記事 → タグに合う練習（2つまで）と、関係する試験", () => {
    const steps = recommendNext({ where: "article", exam: "aif", tags: ["ai"] });
    expect(steps.map((s) => [s.kind, s.examId])).toEqual([
      ["practice", "aif"],
      ["practice", "aif"],
      ["exam", "aib"], // AI のタグが重なる試験を先に（step-up の SAA より前）
    ]);
  });

  it("studied にある試験は、次の試験としては後ろへ回す", () => {
    const steps = recommendNext({ where: "mypage", exam: "clf", studied: ["saa"] });
    expect(steps.map((s) => s.examId)).toEqual(["aif", "saa", "clf"]);
  });

  it("予定の試験（応用情報）は出さない（G検定は 2026-12-13 に公開したので、ここでは確かめない）", () => {
    for (const exam of ["fe", "aif"] as const) {
      for (const where of ["article", "result", "mypage"] as const) {
        const ids = recommendNext({ where, exam, passed: true }).map((s) => s.examId);
        expect(ids).not.toContain("ap");
      }
    }
    expect(nextExams("fe").map((x) => x.node.id)).toEqual(["sc"]);
  });

  it("同じものを2度出さず、最大3つ。今の試験そのものは次の試験に出さない", () => {
    for (const node of liveNodes()) {
      for (const where of ["article", "result", "mypage"] as const) {
        for (const passed of [true, false]) {
          const steps = recommendNext({ where, exam: node.id, passed });
          expect(steps.length).toBeLessThanOrEqual(MAX_STEPS);
          expect(new Set(steps.map((s) => s.href)).size).toBe(steps.length);
          expect(steps.filter((s) => s.kind === "exam").map((s) => s.examId)).not.toContain(node.id);
          for (const s of steps) expect(s.href.startsWith("https://"), s.href).toBe(true);
        }
      }
    }
  });

  it("道のない試験（生物）でも、同じ試験の練習を出す", () => {
    const steps = recommendNext({ where: "result", exam: "bio", passed: true });
    expect(steps.map((s) => s.href)).toEqual(["https://study-shiken.com/bio/sets/bio-kiso-c1-01"]);
  });

  it("情報Ⅰの次は基本情報（高校の情報Ⅰから国家試験へ）", () => {
    expect(recommendNext({ where: "mypage", exam: "joho1" })[0]).toMatchObject({ kind: "exam", examId: "fe" });
  });

  it("予定の試験や知らない id を今の試験にすると、何も返さない", () => {
    expect(recommendNext({ where: "mypage", exam: "ap" })).toEqual([]);
    expect(recommendNext({ where: "mypage", exam: "zzz" as ExamId })).toEqual([]);
  });

  it("exclude に渡したリンクは出さず、下の候補から繰り上げる（G-4）", () => {
    // CLF の記事（タグ cloud）：ふつうは練習 p1・p3 が先。p1 を外すと、p3 と次の候補が繰り上がる
    const all = recommendNext({ where: "article", exam: "clf", tags: ["cloud"] }).map((s) => s.href);
    expect(all[0]).toBe("https://study-shiken.com/clf/sets/clf-p1-01");
    const without = recommendNext({
      where: "article",
      exam: "clf",
      tags: ["cloud"],
      exclude: [stepHref("clf", "/sets/clf-p1-01")!],
    }).map((s) => s.href);
    expect(without).not.toContain("https://study-shiken.com/clf/sets/clf-p1-01");
    expect(without[0]).toBe("https://study-shiken.com/clf/sets/clf-p3-01");
    expect(without).toHaveLength(3);
    // 「〜とは？」の記事そのものを読んでいるときは、その記事を出さない
    const onOverview = recommendNext({ where: "article", exam: "clf", exclude: [stepHref("clf", "/articles/clf-overview")!] });
    expect(onOverview.map((s) => s.href)).not.toContain("https://study-shiken.com/clf/articles/clf-overview");
  });

  it("stepHref は公開中の試験だけ URL を作る", () => {
    expect(stepHref("fe", "/sets/practice-01")).toBe("https://study-shiken.com/fe/sets/practice-01");
    expect(stepHref("ap", "/sets/x")).toBeNull();
  });

  it("話題の練習は、tags の順に、同じ回を2度入れない", () => {
    // 基本情報はどの話題も練習 第1回なので、3つのタグでも1つ
    expect(practicesFor("fe", ["algorithm", "programming", "security"])).toHaveLength(1);
    expect(practicesFor("sc", ["network", "security"]).map((l) => l.practice.setId)).toEqual([
      "sc-p3-01",
      "sc-p6-01",
      "sc-p1-01",
      "sc-p2-01",
      "sc-p5-01",
    ]);
  });
});

/*
  「対応」の札（coverage）の決まり（nodes.ts の Coverage の説明。計画書 20 の D4・D5）。
  「確認日から 92日以内」のテストは、日がたつと（コードを変えなくても）失敗します。
  失敗したら、出典のページを開き直して、試験の版・問題数・時間が変わっていないかを確かめ、checkedOn を書きかえてください。
  変わっていたら、札の文と問題・試験の設定を直します（確かめられない札は、外します）。
*/
describe("「対応」の札", () => {
  /** 確認日を過ぎてよい日数（約3か月） */
  const MAX_AGE_DAYS = 92;
  const ONE_DAY = 86_400_000;

  it("資格の9つの試験に札があり、共通テスト（情報Ⅰ・生物）には付けない", () => {
    const withBadge = liveNodes()
      .filter((n) => n.coverage)
      .map((n) => n.id);
    expect(withBadge).toEqual(["fe", "sc", "clf", "aif", "saa", "dva", "aib", "g-kentei", "pyj"]);
    for (const id of ["joho1", "bio"] as const) {
      const n = getNode(id);
      expect(n && isLive(n) && n.coverage, id).toBeFalsy();
    }
  });

  it("どの札にも、出典（公式のページの https の URL）と確認日（YYYY-MM-DD）がある", () => {
    for (const n of liveNodes()) {
      if (!n.coverage) continue;
      const c = n.coverage;
      expect(c.label.length, n.id).toBeGreaterThan(0);
      expect(c.note.length, n.id).toBeGreaterThan(0);
      expect(c.checkedOn, n.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.sources.length, n.id).toBeGreaterThan(0);
      for (const src of c.sources) {
        expect(src.title.length, n.id).toBeGreaterThan(0);
        // 一次資料だけ（試験を行う団体のページ）。まとめサイトなどを出典にしない
        // G検定は実施する JDLA のページ（2026-12-13 に足した）。Python 3 実践試験は Pythonエンジニア育成推進協会のページ（2026-12-15）
        expect(src.url, n.id).toMatch(/^https:\/\/(www\.ipa\.go\.jp|aws\.amazon\.com|docs\.aws\.amazon\.com|www\.jdla\.org|www\.pythonic-exam\.com)\//);
      }
    }
  });

  it("確認日は、今日から 92日以内（未来の日付でもない）", () => {
    const now = Date.now();
    for (const n of liveNodes()) {
      if (!n.coverage) continue;
      const checked = Date.parse(`${n.coverage.checkedOn}T00:00:00+09:00`); // 日本の日付の 0 時
      expect(checked, `${n.id}：確認日が未来です`).toBeLessThanOrEqual(now);
      const days = (now - checked) / ONE_DAY;
      expect(days, `${n.id}：確認日から ${Math.floor(days)}日たちました。出典を開き直して確かめてください`).toBeLessThanOrEqual(MAX_AGE_DAYS);
    }
  });

  it("「最新」「完全対応」、支援士の「新制度に対応」は使わない", () => {
    for (const n of liveNodes()) {
      if (!n.coverage) continue;
      const text = `${n.coverage.label}${n.coverage.note}`;
      for (const word of ["最新", "完全対応", "新制度に対応"]) expect(text, n.id).not.toContain(word);
    }
  });

  it("確認日を「2026年12月6日」の形にする（時差で前の日にずれない）", () => {
    expect(formatCheckedOn("2026-12-06")).toBe("2026年12月6日");
    expect(formatCheckedOn("2027-01-31")).toBe("2027年1月31日");
  });
});
