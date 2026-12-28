/*
  差し込む枠（PromoSlot.tsx・promo/pick.ts・promo/config.ts。G-5）のテスト。
    1. 候補がなければ何も出さない（見出しも余白も出さない）
    2. 試験に合わないものは、候補に入らない
    3. 記事の話題（tags）に合う候補があれば、それ以外は候補に入らない。なければ、試験に合う候補から
    4. 乱数で選ぶのは、候補の中からだけ（乱数の関数を差し替えて確かめる）
    5. PR の札・rel="sponsored noopener"・新しいタブ・Amazon の決まりの表示が出る
    6. 1枠まで：本も講座もないときは、見せるのは1つだけ（ほかの候補は、場所だけ取って見えない）
    7. 外の画像を読み込まない（設定の image は自分のサイトの道だけ）
    8. 本は種類ごとのまとまり（棚の形）にする。記事の最後は3つまで、結果の画面は2つまでで、点数で順番が変わる（2026-12-07）
  部品は react-dom/server の renderToStaticMarkup（部品を、ブラウザなしで HTML の文字に変える関数）で HTML にします。
  このとき useEffect は動かないので、見えるのは候補の先頭（JavaScript が動かないときと同じ）です。
  JSX を使わず createElement で組むのは、このファイルを .ts のままにして、
  apps/aif の vitest.config.ts の「packages/ui の *.test.ts」の対象に入れるためです（next-steps.test.ts と同じ）。
*/
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AMAZON_ASSOCIATE_NOTICE, PromoSlot } from "./PromoSlot";
import { isAllowedRemoteImage, PROMO_USES_REMOTE_IMAGES, PROMOS, SME_PROMO_TAGS, smePromoTag, type Promo } from "./promo/config";
import { pickIndex, promoCandidates, promoGroups } from "./promo/pick";

/** テスト用の設定を1件作る */
function promo(over: Partial<Promo> & Pick<Promo, "id">): Promo {
  return {
    kind: "goods",
    placement: ["article-end"],
    exams: ["fe"],
    title: `題 ${over.id}`,
    note: "説明",
    href: `https://amzn.to/${over.id}`,
    affiliate: "amazon",
    ...over,
  };
}

const SAMPLE: Promo[] = [
  promo({ id: "nw-book", kind: "book", exams: ["sc", "fe"], tags: ["network"] }),
  promo({ id: "nw-tool", exams: ["sc", "fe"], tags: ["network"] }),
  promo({ id: "prog-book", kind: "book", exams: ["fe", "joho1"], tags: ["programming"] }),
  promo({ id: "charger", exams: ["fe", "sc", "clf", "joho1"] }),
  promo({ id: "mypage-only", placement: ["mypage-bottom"], exams: ["fe", "sc", "clf"] }),
];

const ids = (list: readonly Promo[]) => list.map((p) => p.id);

describe("promoCandidates", () => {
  it("試験に合わないもの・場所が違うものは入らない", () => {
    expect(ids(promoCandidates(SAMPLE, { placement: "article-end", exam: "clf" }))).toEqual(["charger"]);
    expect(promoCandidates(SAMPLE, { placement: "article-end", exam: "bio" })).toEqual([]);
  });

  it("話題に合う候補があれば、それ以外は入らない", () => {
    expect(ids(promoCandidates(SAMPLE, { placement: "article-end", exam: "sc", tags: ["security", "network"] }))).toEqual([
      "nw-book",
      "nw-tool",
    ]);
    expect(ids(promoCandidates(SAMPLE, { placement: "article-end", exam: "fe", tags: ["programming"] }))).toEqual(["prog-book"]);
  });

  it("話題に合うものがなければ、試験に合う候補から", () => {
    expect(ids(promoCandidates(SAMPLE, { placement: "article-end", exam: "sc", tags: ["security"] }))).toEqual([
      "nw-book",
      "nw-tool",
      "charger",
    ]);
    expect(ids(promoCandidates(SAMPLE, { placement: "article-end", exam: "clf" }))).toEqual(["charger"]);
  });

  it("本番の設定：支援士のネットワークの記事では支援士の本・かしめペンチ、CLF の記事では CLF の本、話題が合わなければ試験に合う候補全部", () => {
    // 2026-12-06 の開発者の決定で『ネスペR4』（別の試験の本）を外し、支援士の本（話題 security）を1冊足した。
    // ネットワークの記事の話題（network・security）には、支援士の本2冊（security）とかしめペンチ（network）が合う
    expect(ids(promoCandidates(PROMOS, { placement: "article-end", exam: "sc", tags: ["network", "security"] })).sort()).toEqual(
      ["book-sc-kyokasho-2027", "book-sc-security-gijutsu", "goods-crimp-tool"],
    );
    // CLF の本（話題 cloud。2026-12-06 に調査の「新規」6冊を足して7冊）は、cloud の記事ではこの7冊だけが候補
    expect(ids(promoCandidates(PROMOS, { placement: "article-end", exam: "clf", tags: ["cloud"] })).sort()).toEqual([
      "book-clf-dokugaku",
      "book-clf-impress",
      "book-clf-mynavi",
      "book-clf-saitan",
      "book-clf-sbcr",
      "book-clf-shoeisha",
      "book-clf-socius",
    ]);
    // SAA の記事（話題 cloud）では、SAA の本5冊（2026-12-06 に3冊を足した）
    expect(ids(promoCandidates(PROMOS, { placement: "article-end", exam: "saa", tags: ["cloud"] })).sort()).toEqual(
      ["book-saa-impress", "book-saa-mynavi", "book-saa-ric", "book-saa-sbcr", "book-saa-shoeisha"],
    );
    // AIF の記事（話題 ai）では、AIF の本5冊だけが候補（開くたびにこの中から1冊。2026-12-06 に1冊を足した）
    expect(ids(promoCandidates(PROMOS, { placement: "article-end", exam: "aif", tags: ["ai"] })).sort()).toEqual(
      ["book-aif-dokugaku", "book-aif-ichiyazuke", "book-aif-ric", "book-aif-saitan", "book-aif-sbcr"],
    );
    // 基本情報の科目A の話題（security だけ）の記事では、科目A／A＋B の本2冊だけが候補（科目B だけの本は出ない）
    expect(ids(promoCandidates(PROMOS, { placement: "article-end", exam: "fe", tags: ["security"] })).sort()).toEqual(
      ["book-fe-derutoko-ab-2027", "book-fe-imozuru-a"],
    );
    // 話題が合う候補がない記事では、その試験に合う候補全部（CLF の本7冊と、全試験向けの道具）
    const clfAll = ids(promoCandidates(PROMOS, { placement: "article-end", exam: "clf", tags: ["ai"] }));
    expect(clfAll).toHaveLength(9);
    expect(clfAll).toEqual(expect.arrayContaining(["goods-anker-charger", "goods-logicool-keyboard"]));
  });

  it("外した本（ネスペR4・HTML の本。2026-12-06 の開発者の決定）は、設定に残っていない", () => {
    const all = ids(PROMOS);
    expect(all).not.toContain("book-nespe-r4");
    expect(all).not.toContain("book-html-css-js-kihon");
  });
});

describe("紹介を出さない試験（情報Ⅰ・生物。2026-12-06 の開発者の決定）", () => {
  it("情報Ⅰ・生物では、話題が合っても候補がない", () => {
    expect(promoCandidates(PROMOS, { placement: "article-end", exam: "joho1", tags: ["programming"] })).toEqual([]);
    expect(promoCandidates(PROMOS, { placement: "article-end", exam: "bio" })).toEqual([]);
  });
  it("設定のどの紹介にも、情報Ⅰ・生物は入っていない", () => {
    for (const p of PROMOS) {
      expect(p.exams).not.toContain("joho1");
      expect(p.exams).not.toContain("bio");
    }
  });
});

describe("pickIndex", () => {
  it("候補の中からだけ選ぶ（乱数が 0 でも 1 の手前でも、はみ出さない）", () => {
    for (const r of [0, 0.2, 0.5, 0.74, 0.999999]) {
      const i = pickIndex(4, () => r);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThan(4);
    }
    expect(pickIndex(4, () => 0)).toBe(0);
    expect(pickIndex(4, () => 0.999999)).toBe(3);
    expect(pickIndex(1, () => 0.9)).toBe(0);
  });

  it("候補がなければ -1", () => {
    expect(pickIndex(0, () => 0.5)).toBe(-1);
  });
});

describe("PromoSlot", () => {
  it("候補がなければ何も出さない", () => {
    expect(renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "fe", promos: [] }))).toBe("");
    expect(renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "bio", promos: SAMPLE }))).toBe("");
  });

  it("PR の札・rel・新しいタブ・Amazon の決まりの表示", () => {
    const html = renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "clf", promos: SAMPLE }));
    expect(html).toContain('data-testid="promo-pr"');
    expect(html).toContain(">PR<");
    expect(html).toContain('rel="sponsored noopener"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("新しいタブで開きます");
    expect(html).toContain(AMAZON_ASSOCIATE_NOTICE);
    expect(html).toContain('href="https://amzn.to/charger"');
  });

  it("1枠まで：本も講座もないときは、候補が複数でも見せるのは1つだけ（ほかは場所だけ取って見えない）", () => {
    const goodsOnly = [promo({ id: "g1" }), promo({ id: "g2" }), promo({ id: "g3" })];
    const html = renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "fe", promos: goodsOnly }));
    expect(html.match(/data-testid="promo-slot"/g)).toHaveLength(1);
    expect(html).not.toContain('data-promo-layout="shelf"');
    expect(html.match(/data-promo-shown="true"/g)).toHaveLength(1);
    expect(html.match(/data-promo-shown="false"/g)).toHaveLength(2);
    expect(html.match(/class="col-start-1 row-start-1 invisible"/g)).toHaveLength(2);
  });

  it("棚の形：まとまりごとに1件だけ見せ、どのカードにも PR の札、Amazon の決まりの表示は枠に1つ", () => {
    const books = [
      promo({ id: "t1", kind: "book", role: "text" }),
      promo({ id: "t2", kind: "book", role: "text" }),
      promo({ id: "d1", kind: "book", role: "drill" }),
    ];
    const html = renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "fe", promos: books }));
    expect(html.match(/data-testid="promo-slot"/g)).toHaveLength(1);
    expect(html).toContain('data-promo-layout="shelf"');
    expect(html).toContain(">対策の本</h2>");
    // まとまり2つ（テキスト・問題集）。それぞれで見せるのは1件
    expect(html.match(/data-promo-group="/g)).toHaveLength(2);
    expect(html.match(/data-promo-shown="true"/g)).toHaveLength(2);
    expect(html.match(/data-promo-shown="false"/g)).toHaveLength(1);
    // PR の札はカードごと（3件）、決まりの表示は1つ
    expect(html.match(/data-testid="promo-pr"/g)).toHaveLength(3);
    expect(html.match(/data-testid="promo-notice"/g)).toHaveLength(1);
    expect(html).toContain("テキスト：説明を読んで範囲を整理したいときに");
    expect(html).toContain('rel="sponsored noopener"');
  });

  it("結果の画面の一文は、目安に届いたかで変わる", () => {
    const books = [promo({ id: "t1", kind: "book", role: "text", placement: ["result-below"] })];
    const no = renderToStaticMarkup(createElement(PromoSlot, { placement: "result-below", exam: "fe", passed: false, promos: books }));
    const yes = renderToStaticMarkup(createElement(PromoSlot, { placement: "result-below", exam: "fe", passed: true, promos: books }));
    expect(no).toContain("基礎を固めたいときの本です");
    expect(yes).toContain("問題演習を増やしたいときの本です");
  });

  it("外の画像は読み込まない（自分のサイトの道だけ使う）", () => {
    const outside = [promo({ id: "img", image: "https://m.media-amazon.com/x.jpg" })];
    expect(renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "fe", promos: outside }))).not.toContain("<img");
    const protocolRelative = [promo({ id: "img", image: "//m.media-amazon.com/x.jpg" })];
    expect(renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "fe", promos: protocolRelative }))).not.toContain("<img");
    const own = [promo({ id: "img", image: "/promo/cover.png" })];
    expect(renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "fe", promos: own }))).toContain('src="/promo/cover.png"');
  });

  it("本番の設定：どの Amazon のリンクも amzn.to の短い URL か、アソシエイトの tag 付きの amazon.co.jp の商品ページで、外の画像を持たない", () => {
    for (const p of PROMOS) {
      // 押した人が Amazon 以外のドメインを通らないように、行き先を2つの形に限る
      expect(p.href).toMatch(
        /^(https:\/\/amzn\.to\/[A-Za-z0-9]+|https:\/\/www\.amazon\.co\.jp\/dp\/[A-Z0-9]{10}\?tag=kurosawataka0-22)$/,
      );
      expect(p.image).toBeUndefined();
    }
  });
});

describe("promoGroups（本を種類ごとに並べる。2026-12-07）", () => {
  const keys = (groups: ReturnType<typeof promoGroups>) => groups.map((g) => g.key);
  const BOOKS: Promo[] = [
    promo({ id: "t", kind: "book", role: "text", placement: ["article-end", "result-below"] }),
    promo({ id: "d", kind: "book", role: "drill", placement: ["article-end", "result-below"] }),
    promo({ id: "c", kind: "book", role: "cram", placement: ["article-end", "result-below"] }),
    promo({ id: "charger", placement: ["article-end", "result-below"] }),
  ];

  it("記事の最後：テキスト → 問題集 → 直前対策の3つ。話題に合わない道具は出さない", () => {
    expect(keys(promoGroups(BOOKS, { placement: "article-end", exam: "fe" }))).toEqual(["text", "drill", "cram"]);
  });

  it("結果の画面：2つまで。目安に届いていなければテキストから、届いていれば問題集から", () => {
    expect(keys(promoGroups(BOOKS, { placement: "result-below", exam: "fe", passed: false }))).toEqual(["text", "drill"]);
    expect(keys(promoGroups(BOOKS, { placement: "result-below", exam: "fe", passed: true }))).toEqual(["drill", "cram"]);
  });

  it("講座があれば、最後に講座のまとまり（数の上限は変わらない）", () => {
    const withCourse = [...BOOKS, promo({ id: "u", kind: "course", affiliate: "partner", placement: ["article-end", "result-below"] })];
    expect(keys(promoGroups(withCourse, { placement: "article-end", exam: "fe" }))).toEqual(["text", "drill", "course"]);
    expect(keys(promoGroups(withCourse, { placement: "result-below", exam: "fe", passed: true }))).toEqual(["drill", "course"]);
  });

  it("話題に合う道具は、枠が余っていれば最後に足す", () => {
    const list = [
      promo({ id: "t", kind: "book", role: "text", tags: ["network"] }),
      promo({ id: "crimp", tags: ["network"] }),
    ];
    expect(keys(promoGroups(list, { placement: "article-end", exam: "fe", tags: ["network"] }))).toEqual(["text", "goods"]);
  });

  it("本も講座もなければ、今までどおり1件だけのまとまり。情報Ⅰ・生物は空", () => {
    expect(keys(promoGroups([promo({ id: "g" })], { placement: "article-end", exam: "fe" }))).toEqual(["single"]);
    expect(promoGroups(BOOKS, { placement: "result-below", exam: "joho1", passed: false })).toEqual([]);
  });

  it("本番の設定：どの本にも種類があり、結果の画面にも出せる。SAA の記事はテキストと問題集、AIF は テキストと直前対策", () => {
    for (const p of PROMOS.filter((x) => x.kind === "book")) {
      expect(p.role, p.id).toBeDefined();
      expect(p.placement, p.id).toContain("result-below");
    }
    expect(keys(promoGroups(PROMOS, { placement: "article-end", exam: "saa", tags: ["cloud"] }))).toEqual(["text", "drill"]);
    expect(keys(promoGroups(PROMOS, { placement: "article-end", exam: "aif", tags: ["ai"] }))).toEqual(["text", "cram"]);
    expect(keys(promoGroups(PROMOS, { placement: "result-below", exam: "fe", passed: true }))).toEqual(["drill", "text"]);
    // 支援士のネットワークの記事：支援士の本（テキスト）と、話題に合うかしめペンチ
    expect(keys(promoGroups(PROMOS, { placement: "article-end", exam: "sc", tags: ["network", "security"] }))).toEqual(["text", "goods"]);
    // 本のない試験（AIB）は、今までどおり道具を1件
    expect(keys(promoGroups(PROMOS, { placement: "article-end", exam: "aib" }))).toEqual(["single"]);
    // 結果の画面には、道具は出さない（AIB の結果の画面は何も出ない）
    expect(promoGroups(PROMOS, { placement: "result-below", exam: "aib", passed: false })).toEqual([]);
  });
});

describe("診断士の本（2026-12-28）", () => {
  const forSubject = (subject?: string) =>
    ids(promoCandidates(PROMOS, { placement: "article-end", exam: "sme", tags: [smePromoTag(subject)] })).sort();

  it("科目の id を話題に直す。科目がない・知らない id なら sme-all", () => {
    expect(smePromoTag("zaimu")).toBe("sme-zaimu");
    expect(smePromoTag(undefined)).toBe("sme-all");
    expect(smePromoTag("zzz")).toBe("sme-all");
  });

  it("財務・会計の記事では、財務・会計が入っている本だけ", () => {
    expect(forSubject("zaimu")).toEqual([
      "book-sme-kyokasho-jo-2027",
      "book-sme-speed-text-zaimu-2027",
    ]);
  });

  it("科目をしぼらない記事では、1科目だけの本を出さない", () => {
    expect(forSubject()).toEqual([
      "book-sme-ippo-2027",
      "book-sme-kyokasho-jo-2027",
    ]);
  });

  it("どの科目の記事でも、テキストが並び、道具やほかの試験の本は入らない", () => {
    for (const tag of SME_PROMO_TAGS) {
      const groups = promoGroups(PROMOS, { placement: "article-end", exam: "sme", tags: [tag] });
      expect(groups.map((g) => g.key), tag).toEqual(["text"]);
      for (const p of groups.flatMap((g) => g.items)) expect(p.exams, p.id).toEqual(["sme"]);
    }
  });

  it("PR の札は全部のカードに、Amazon の決まりの表示は1つ。画像・スクリプトは読み込まない", () => {
    const html = renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "sme", tags: ["sme-zaimu"] }));
    expect(html.match(/data-testid="promo-pr"/g)).toHaveLength(2);
    expect(html.match(/rel="sponsored noopener"/g)).toHaveLength(2);
    expect(html.match(/data-testid="promo-notice"/g)).toHaveLength(1);
    expect(html).toContain(AMAZON_ASSOCIATE_NOTICE);
    expect(html).not.toMatch(/<(img|script|iframe)/);
  });

  it("Amazon の商品番号（ISBN-10）は、最後のチェック数字が合っている（書きまちがいを見つける）", () => {
    const books = PROMOS.filter((p) => p.exams.includes("sme") && p.kind === "book");
    expect(books).toHaveLength(4);
    for (const p of books) {
      const isbn = /\/dp\/([0-9]{9}[0-9X])\?/.exec(p.href)?.[1] ?? "";
      // 左から 10・9・…・1 を掛けて足すと、正しい ISBN-10 なら 11 で割り切れる（X は 10）
      const sum = [...isbn].reduce((n, c, i) => n + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
      expect(isbn, p.id).toHaveLength(10);
      expect(sum % 11, p.id).toBe(0);
    }
  });
});

describe("商品の画像（外の画像のサーバー。2026-12-07）", () => {
  it("読み込んでよいのは、Amazon・楽天の商品の画像の置き場所だけ", () => {
    expect(isAllowedRemoteImage("https://m.media-amazon.com/images/I/51abcDEF12L._SL500_.jpg")).toBe(true);
    expect(isAllowedRemoteImage("https://thumbnail.image.rakuten.co.jp/@0_mall/book/cabinet/1234/9784000000000.jpg?_ex=200x200")).toBe(true);
    expect(isAllowedRemoteImage("http://m.media-amazon.com/images/I/51abc.jpg")).toBe(false);
    expect(isAllowedRemoteImage("https://ws-fe.amazon-adsystem.com/widgets/q?ASIN=1")).toBe(false);
    expect(isAllowedRemoteImage("https://evil.example.com/images/I/a.jpg")).toBe(false);
    expect(isAllowedRemoteImage(undefined)).toBe(false);
  });

  it("見せているカードは画像を出し、見せていない候補は絵柄のまま（見えない候補の画像は読まない）。どのページかは送らない", () => {
    const list = [
      promo({ id: "a", kind: "book", role: "text", remoteImage: "https://m.media-amazon.com/images/I/aaa.jpg" }),
      promo({ id: "b", kind: "book", role: "text", remoteImage: "https://m.media-amazon.com/images/I/bbb.jpg" }),
    ];
    const html = renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "fe", promos: list }));
    expect(html.match(/data-testid="promo-image"/g)).toHaveLength(1);
    expect(html).toContain('src="https://m.media-amazon.com/images/I/aaa.jpg"');
    expect(html).not.toContain("bbb.jpg");
    expect(html).toMatch(/referrerpolicy="no-referrer"/i);
    expect(html).toContain('loading="lazy"');
  });

  it("決まった置き場所でない画像は、設定に書いても出さない", () => {
    const list = [promo({ id: "a", kind: "book", role: "text", remoteImage: "https://example.com/x.jpg" })];
    expect(renderToStaticMarkup(createElement(PromoSlot, { placement: "article-end", exam: "fe", promos: list }))).not.toContain("<img");
  });

  it("本番の設定の画像は、どれも読み込んでよい置き場所のもの。画像の有無とプライバシーポリシーの切りかえの印が合っている", () => {
    for (const p of PROMOS) if (p.remoteImage !== undefined) expect(isAllowedRemoteImage(p.remoteImage), p.id).toBe(true);
    expect(PROMO_USES_REMOTE_IMAGES).toBe(PROMOS.some((p) => p.remoteImage !== undefined));
  });
});
