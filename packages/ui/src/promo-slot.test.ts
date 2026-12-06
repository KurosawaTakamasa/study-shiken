/*
  差し込む枠（PromoSlot.tsx・promo/pick.ts・promo/config.ts。G-5）のテスト。
    1. 候補がなければ何も出さない（見出しも余白も出さない）
    2. 試験に合わないものは、候補に入らない
    3. 記事の話題（tags）に合う候補があれば、それ以外は候補に入らない。なければ、試験に合う候補から
    4. 乱数で選ぶのは、候補の中からだけ（乱数の関数を差し替えて確かめる）
    5. PR の札・rel="sponsored noopener"・新しいタブ・Amazon の決まりの表示が出る
    6. 1枠まで：見せるのは1つだけ（ほかの候補は、場所だけ取って見えない）
    7. 外の画像を読み込まない（設定の image は自分のサイトの道だけ）
  部品は react-dom/server の renderToStaticMarkup（部品を、ブラウザなしで HTML の文字に変える関数）で HTML にします。
  このとき useEffect は動かないので、見えるのは候補の先頭（JavaScript が動かないときと同じ）です。
  JSX を使わず createElement で組むのは、このファイルを .ts のままにして、
  apps/aif の vitest.config.ts の「packages/ui の *.test.ts」の対象に入れるためです（next-steps.test.ts と同じ）。
*/
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AMAZON_ASSOCIATE_NOTICE, PromoSlot } from "./PromoSlot";
import { PROMOS, type Promo } from "./promo/config";
import { pickIndex, promoCandidates } from "./promo/pick";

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

  it("1枠まで：候補が複数でも、見せるのは1つだけ（ほかは場所だけ取って見えない）", () => {
    const html = renderToStaticMarkup(
      createElement(PromoSlot, { placement: "article-end", exam: "sc", tags: ["security"], promos: SAMPLE }),
    );
    expect(html.match(/data-testid="promo-slot"/g)).toHaveLength(1);
    expect(html.match(/data-promo-shown="true"/g)).toHaveLength(1);
    expect(html.match(/data-promo-shown="false"/g)).toHaveLength(2);
    expect(html.match(/class="col-start-1 row-start-1 invisible"/g)).toHaveLength(2);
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
