/*
  用語集（content/glossary/*.json と、まとめたファイル content/glossary-build/）の単体テスト。
    - もとのファイルが決まりどおりか（slug の重なり・related の行き先・出典・部品の上限など。glossary-check.ts）
    - まとめたファイルが、もとのファイルから作り直したものと同じか（npm run content:build-glossary の実行忘れ）
    - 問題の解説の文を、用語集に写していないか（20字以上続けて同じところがないか）
    - 一覧の絞り込みの比べ方（GlossaryIndex の matchesQuery）
*/

import path from "node:path";

import { explPlainText, type CertExplBlock } from "@study-shiken/cert-core/explanation";
import { describe, expect, it } from "vitest";

import { matchesQuery, searchKey } from "@/components/glossary/GlossaryIndex";
import sitemap from "@/app/sitemap";

import poolJson from "../../../api/src/content/sc-pool.json";
import glossaryFile from "../../content/glossary-build/glossary.json";
import linksFile from "../../content/glossary-build/links.json";

import { definedTermSetJsonLd, findGlossary, GLOSSARY, practiceLinksOf, relatedTerms } from "./glossary";
import { buildGlossaryFiles, pickDomains, readGlossarySources, type PoolQuestion } from "./glossary-build";
import { checkGlossary, checkGlossaryEntry } from "./glossary-check";
import { GLOSSARY_LINKS, GLOSSARY_SLUGS } from "./glossary-links";
import { SITE } from "./site";

/** もとのファイル（1語1ファイル） */
const SOURCES = readGlossarySources(path.resolve(import.meta.dirname, "../../content/glossary"));
/** 問題（分野を数えるのと、解説の写しを調べるのに使う） */
const QUESTIONS = Object.values((poolJson as unknown as { questions: Record<string, PoolQuestion> }).questions);

describe("もとのファイル（content/glossary）", () => {
  it("すべての語が決まりどおり（slug の重なり・related の行き先・出典・部品の上限）", () => {
    expect(SOURCES.length).toBeGreaterThan(0);
    expect(checkGlossary(SOURCES)).toEqual([]);
  });

  it("決まりに合わない語は、理由つきで見つかる", () => {
    const good = SOURCES[0].raw as Record<string, unknown>;
    expect(checkGlossaryEntry({ ...good, sources: [] }).join()).toContain("sources");
    expect(checkGlossaryEntry({ ...good, summary: "短い" }).join()).toContain("summary");
    expect(checkGlossaryEntry({ ...good, body: [{ t: "p", text: "1つ" }] }).join()).toContain("body");
    expect(checkGlossaryEntry({ ...good, extra: 1 }).join()).toContain("知らない項目");
    expect(checkGlossaryEntry(good, "other-name").join()).toContain("ファイルの名前");
    // ほかの語との関係
    const a = { ...good, slug: "a-term", term: "語A", aliases: [], related: ["no-such"] };
    const b = { ...good, slug: "a-term", term: "語B", aliases: [], related: [] };
    const errors = checkGlossary([{ raw: a }, { raw: b }]).join("\n");
    expect(errors).toContain("slug が2つの語で重なっています");
    expect(errors).toContain("related の no-such は用語集にありません");
  });
});

describe("まとめたファイル（content/glossary-build）", () => {
  it("もとのファイルから作り直したものと同じ（違うなら npm run content:build-glossary を実行する）", () => {
    const rebuilt = buildGlossaryFiles(SOURCES, QUESTIONS);
    expect(glossaryFile).toEqual(rebuilt.glossary);
    expect(linksFile).toEqual(rebuilt.links);
  });

  it("小さな一覧と中身の一覧の slug が同じで、どの語も引ける", () => {
    expect(GLOSSARY_LINKS.map((l) => l.slug)).toEqual(GLOSSARY.map((e) => e.slug));
    expect(GLOSSARY_SLUGS.size).toBe(GLOSSARY.length);
    for (const e of GLOSSARY) expect(findGlossary(e.slug)).toBe(e);
    expect(findGlossary("no-such-term")).toBeUndefined();
  });

  it("すべての語に、練習の分野（1〜7）と、関係する用語の行き先がある", () => {
    for (const e of GLOSSARY) {
      expect(e.domains.length, e.slug).toBeGreaterThan(0);
      for (const d of e.domains) expect(d >= 1 && d <= 7, `${e.slug} の分野 ${d}`).toBe(true);
      expect(practiceLinksOf(e).length, e.slug).toBe(e.domains.length);
      expect(relatedTerms(e).length, e.slug).toBe(e.related?.length ?? 0);
    }
  });

  it("出る分野は、いちばん多い分野と、その半分以上の分野（2つまで）。問題に出ない語は分類の分野", () => {
    expect(pickDomains(new Map([[3, 4], [1, 10], [6, 5]]), "暗号")).toEqual([1, 6]);
    expect(pickDomains(undefined, "Web")).toEqual([4]);
  });
});

describe("問題の解説を写していない", () => {
  /*
    何字続けて同じなら「写した」とみなすか。
    2026-12-06 に調べると、20字で比べると77語が引っかかったが、中身は「CRQC：Cryptographically Relevant Quantum Computer」のような
    略語の元の名前・法律や告示の名前の引用・URL・「〜の総称。ウイルス・ワーム・トロイの木馬」のような決まった言い方で、
    いちばん長い一致でも50字（内部統制の「入力情報の完全性・正確性・正当性の確保，…」＝基準の項目の並び）だった。
    解説の文を写したのなら、1文（60字ほど）以上が続けて同じになるので、60字で確かめる（まとまった文の写しだけを見つけるため）。
  */
  const N = 60;
  it(`用語の説明と、問題の解説（explanation・expl）が ${N}字以上続けて同じところがない`, () => {
    // 問題の解説の文の、N字ずつの切れ（空白と太字の印は除いてから比べる）
    const squash = (s: string) => s.replaceAll("**", "").replace(/\s+/g, "");
    // 文は行ごとに分けて比べる（部品と部品のつなぎ目をまたいだ、たまたまの一致を数えないため）
    const lines = (s: string) => s.split("\n").map(squash);
    const pieces = new Set<string>();
    for (const q of QUESTIONS) {
      for (const line of lines(`${q.explanation ?? ""}\n${q.expl ? explPlainText(q.expl) : ""}`))
        for (let i = 0; i + N <= line.length; i++) pieces.add(line.slice(i, i + N));
    }
    const copied: string[] = [];
    for (const e of GLOSSARY) {
      const hit = lines(`${e.summary}\n${explPlainText(e.body as CertExplBlock[])}`)
        .flatMap((line) => Array.from({ length: Math.max(0, line.length - N + 1) }, (_, i) => line.slice(i, i + N)))
        .find((x) => pieces.has(x));
      if (hit) copied.push(`${e.slug}：「${hit}」`);
    }
    expect(copied).toEqual([]);
  });
});

describe("一覧の絞り込み（GlossaryIndex）", () => {
  const item = { slug: "firewall", term: "ファイアウォール", reading: "ふぁいあうぉーる", en: "Firewall", aliases: ["FW"], summary: "" };

  it("用語・読み・英語・別名を、全角半角・カタカナひらがな・大文字小文字をそろえて比べる", () => {
    const key = searchKey(item);
    expect(matchesQuery(key, "")).toBe(true);
    expect(matchesQuery(key, "ファイア")).toBe(true);
    expect(matchesQuery(key, "ふぁいあ")).toBe(true);
    expect(matchesQuery(key, "ＦＩＲＥ")).toBe(true);
    expect(matchesQuery(key, "fw")).toBe(true);
    expect(matchesQuery(key, "うぉーる　fire")).toBe(true);
    expect(matchesQuery(key, "うぉーる tls")).toBe(false);
  });
});

describe("sitemap と構造化データ", () => {
  it("sitemap に用語集の一覧と、すべての語のページが載る", () => {
    const urls = new Set(sitemap().map((x) => x.url));
    expect(urls.has(`${SITE.siteOrigin}/glossary`)).toBe(true);
    for (const e of GLOSSARY) expect(urls.has(`${SITE.siteOrigin}/glossary/${e.slug}`)).toBe(true);
  });

  it("DefinedTermSet に、すべての語の DefinedTerm が入る", () => {
    const set = definedTermSetJsonLd();
    expect(set["@type"]).toBe("DefinedTermSet");
    expect(set.hasDefinedTerm).toHaveLength(GLOSSARY.length);
    expect(set.hasDefinedTerm.every((t) => t["@type"] === "DefinedTerm" && t.inDefinedTermSet === set["@id"])).toBe(true);
  });
});
