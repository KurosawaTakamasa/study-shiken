/*
  解説の文から用語集の語を探す関数（glossary-link.ts）の単体テスト。
  「長い語から」「最初の1回だけ」「英字・カタカナの語の境目」「前提知識の箱」「太字」を確かめます。
*/

import type { CertExplBlock } from "@study-shiken/cert-core/explanation";
import { describe, expect, it } from "vitest";

import { buildGlossaryMatcher, findTermSlug, linkText, normalizeTerm, planExplLinks, type LinkedPiece } from "./glossary-link";

/** テスト用の小さな用語集 */
const M = buildGlossaryMatcher([
  { slug: "public-key", term: "公開鍵暗号", aliases: ["公開鍵暗号方式"] },
  { slug: "dh", term: "Diffie-Hellman 鍵交換", aliases: ["DH", "ECDHE", "鍵交換"] },
  { slug: "sha", term: "SHA-2", aliases: ["SHA-256"] },
  { slug: "token", term: "トークン" },
  { slug: "xor", term: "排他的論理和", aliases: ["⊕", "X"] },
  { slug: "signature", term: "デジタル署名", aliases: ["電子署名"] },
]);

/** 切れの並びを「[slug:文字]」の形の1つの文字にする（読みやすく比べるため） */
const show = (pieces: LinkedPiece[]) => pieces.map((p) => (p.slug ? `[${p.slug}:${p.text}]` : p.bold ? `**${p.text}**` : p.text)).join("");

describe("linkText", () => {
  it("コード（`…`）の切れはリンクにせず、code の印を付けてそのまま返す（PY-4）", () => {
    const pieces = linkText("`DH` と書くと，**DH** の意味になる。", M, new Set());
    expect(pieces).toEqual([
      { text: "DH", bold: false, code: true },
      { text: " と書くと，", bold: false },
      { text: "DH", bold: true, slug: "dh" },
      { text: " の意味になる。", bold: false },
    ]);
  });

  it("コードの中の ** は太字の印にしない（PY-4）", () => {
    expect(linkText("`**kw` に入る。", M, new Set())).toEqual([
      { text: "**kw", bold: false, code: true },
      { text: " に入る。", bold: false },
    ]);
  });

  it("長い語を先に合わせる（公開鍵暗号方式 の中の 公開鍵暗号 を別にしない）", () => {
    expect(show(linkText("公開鍵暗号方式を使う。", M, new Set()))).toBe("[public-key:公開鍵暗号方式]を使う。");
  });

  it("同じ用語は最初の1回だけ（別名で出ても2回めはリンクにしない）", () => {
    const used = new Set<string>();
    expect(show(linkText("ECDHE で鍵交換する。DH も使う。", M, used))).toBe("[dh:ECDHE] で鍵交換する。DH も使う。");
    // 別の文（同じ解説の次の段落）でも、もう使った用語はリンクにしない
    expect(show(linkText("鍵交換の話。", M, used))).toBe("鍵交換の話。");
  });

  it("英字の語は語の境目を見る（ECDHE の中の DH・SHA-256 の中の SHA-2 に合わせない）", () => {
    expect(show(linkText("ECDHE", buildGlossaryMatcher([{ slug: "dh", term: "DH" }]), new Set()))).toBe("ECDHE");
    expect(show(linkText("SHA-256 を使う", buildGlossaryMatcher([{ slug: "sha", term: "SHA-2" }]), new Set()))).toBe("SHA-256 を使う");
    expect(show(linkText("SHA-256 を使う", M, new Set()))).toBe("[sha:SHA-256] を使う");
  });

  it("カタカナの語は、前後がカタカナなら合わせない", () => {
    expect(show(linkText("アクセストークンを送る", M, new Set()))).toBe("アクセストークンを送る");
    expect(show(linkText("トークンを送る", M, new Set()))).toBe("[token:トークン]を送る");
  });

  it("1文字の語・記号だけの語は使わない", () => {
    expect(show(linkText("A ⊕ B と X", M, new Set()))).toBe("A ⊕ B と X");
  });

  it("太字の中の語もリンクにし、太字の印は残す", () => {
    const pieces = linkText("これは**電子署名**の話", M, new Set());
    expect(pieces).toEqual([
      { text: "これは", bold: false },
      { text: "電子署名", bold: true, slug: "signature" },
      { text: "の話", bold: false },
    ]);
  });
});

describe("findTermSlug・normalizeTerm", () => {
  it("前提知識の言葉は、そろえてから同じ語か比べる（全角・カタカナ・かっこの添え書き）", () => {
    expect(normalizeTerm("ＳＨＡ－２")).toBe(normalizeTerm("sha-2"));
    expect(findTermSlug("**公開鍵暗号**", M)).toBe("public-key");
    expect(findTermSlug("鍵交換（鍵共有）", M)).toBe("dh");
    expect(findTermSlug("共通鍵暗号", M)).toBeUndefined();
    // 部分一致はしない
    expect(findTermSlug("デジタル署名の検証", M)).toBeUndefined();
  });
});

describe("planExplLinks", () => {
  it("部品の順に読み、表は行ごと・左から。見出しと図はリンクにしない。前提知識の箱は本文の1回に数えない", () => {
    const expl: CertExplBlock[] = [
      { t: "terms", items: [{ term: "公開鍵暗号", desc: "公開鍵暗号の説明" }] },
      { t: "h", text: "公開鍵暗号" },
      { t: "p", text: "公開鍵暗号 と トークン" },
      { t: "table", head: ["トークン", "説明"], rows: [["トークン", "デジタル署名"]] },
      { t: "flow", steps: ["デジタル署名"] },
      { t: "point", text: "デジタル署名 は1回だけ" },
    ];
    const plan = planExplLinks(expl, M);
    expect(plan.get("0.terms.0")).toEqual([{ text: "公開鍵暗号", bold: false, slug: "public-key" }]);
    expect(plan.has("1.p")).toBe(false);
    expect(show(plan.get("2.p")!)).toBe("[public-key:公開鍵暗号] と [token:トークン]");
    expect(show(plan.get("3.rows.0.0")!)).toBe("トークン");
    expect(show(plan.get("3.rows.0.1")!)).toBe("[signature:デジタル署名]");
    expect(show(plan.get("5.p")!)).toBe("デジタル署名 は1回だけ");
  });
});
