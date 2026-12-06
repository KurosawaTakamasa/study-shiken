/*
  ================================================================
  用語集のファイルを読み、まとめたファイルの中身を作る（scripts/build-glossary.ts と単体テストで使う。2026-12-06）
  ================================================================
  1語1ファイル（content/glossary/<slug>.json）を読み、画面が import で取り込む2つのファイルの中身を作ります
  （くわしい理由は scripts/build-glossary.ts の説明）。
  まとめる処理をスクリプトの外に出しているのは、単体テストでも同じ処理で作り直し、
  リポジトリにある「まとめたファイル」と同じか（作り直し忘れがないか）を比べられるようにするためです。

  ■ この関数はディスクを読むので、画面のコードからは読み込まない
    node:fs（ファイルを読むための Node.js の部品）を使います。Workers の上では動かないので、ページや部品からは使いません
    （ページは、まとめたファイルを import する src/lib/glossary.ts を使う）。
*/

import fs from "node:fs";
import path from "node:path";

import { explPlainText, type CertExplBlock } from "@study-shiken/cert-core/explanation";
import { buildGlossaryMatcher, linkText, type GlossaryLink } from "@study-shiken/cert-ui/glossary-link";

import { GLOSSARY_CATEGORIES, type GlossaryEntry } from "./glossary-check";

/** 問題のファイル（sc-pool.json）の1問のうち、分野を数えるのに使うところだけ */
export type PoolQuestion = { domain: number; question: string; choices: string[]; explanation?: string; expl?: CertExplBlock[] };

/** まとめたファイルの1語（もとの語 ＋ その語が出る分野） */
export type BuiltGlossaryEntry = GlossaryEntry & {
  /** その語が出る科目A-2 の分野の番号（多い順。1〜2個）。用語のページの「練習へのリンク」に使う */
  domains: number[];
};

/** まとめたファイル（content/glossary-build/glossary.json）の形 */
export type GlossaryFile = { note: string; entries: BuiltGlossaryEntry[] };

/** 1つの分野の数が、いちばん多い分野の数の何割以上なら「出る分野」に入れるか */
const DOMAIN_SHARE = 0.5;
/** 「出る分野」の数の上限（多すぎると、どこを練習すればよいか分からなくなるため） */
const DOMAINS_MAX = 2;

/**
 * 用語集のフォルダから、すべての語のファイルを読む（_ で始まるファイル〈_index.json など〉は、用語ではないので読まない）。
 *
 * @param dir content/glossary のフォルダ
 * @returns 読んだ値と、ファイルの名前（.json を除いたもの）。ファイルの名前の順
 */
export function readGlossarySources(dir: string): { raw: unknown; fileSlug: string }[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .sort()
    .map((f) => ({ raw: JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as unknown, fileSlug: f.slice(0, -".json".length) }));
}

/**
 * 問題ごとに、出てくる用語を探し、用語ごとに「分野 → 問題の数」を数える。
 *
 * @param questions 問題の並び
 * @param links 用語の一覧
 * @returns slug → (分野 → 問題の数)
 */
export function countDomains(questions: readonly PoolQuestion[], links: readonly GlossaryLink[]): Map<string, Map<number, number>> {
  const matcher = buildGlossaryMatcher(links);
  const counts = new Map<string, Map<number, number>>();
  for (const q of questions) {
    const text = [q.question, ...q.choices, q.explanation ?? "", q.expl ? explPlainText(q.expl) : ""].join("\n");
    // 1問の中では、同じ語を1回だけ数える（linkText は、1つの used の中で、同じ用語を1回だけリンクにする）
    const used = new Set<string>();
    linkText(text, matcher, used);
    for (const slug of used) {
      const m = counts.get(slug) ?? new Map<number, number>();
      m.set(q.domain, (m.get(q.domain) ?? 0) + 1);
      counts.set(slug, m);
    }
  }
  return counts;
}

/**
 * 1語の「出る分野」を決める（いちばん多い分野と、その半分以上の分野。2つまで。どの問題にも出なければ分類の分野）。
 *
 * @param counts 分野 → 問題の数（ない語は undefined）
 * @param category 語の分類
 * @returns 分野の番号（多い順。同じ数なら番号の小さい順）
 */
export function pickDomains(counts: ReadonlyMap<number, number> | undefined, category: string): number[] {
  const sorted = [...(counts ?? new Map<number, number>()).entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  if (sorted.length === 0) {
    const c = GLOSSARY_CATEGORIES.find((x) => x.name === category);
    return c ? [c.domain] : [];
  }
  const top = sorted[0][1];
  return sorted
    .filter(([, n]) => n >= top * DOMAIN_SHARE)
    .slice(0, DOMAINS_MAX)
    .map(([d]) => d);
}

/**
 * まとめたファイル2つの中身を作る。
 * 語の並びは、分類の順（GLOSSARY_CATEGORIES）→ 読みの順（ひらがなの文字の番号の順。どのパソコンでも同じ結果になるように）。
 *
 * @param sources readGlossarySources で読んだ値（checkGlossary で確かめたあとのもの）
 * @param questions 問題の並び（分野を数えるため）
 * @returns glossary（すべての中身）と links（slug・term・aliases だけ）
 */
export function buildGlossaryFiles(
  sources: readonly { raw: unknown }[],
  questions: readonly PoolQuestion[],
): { glossary: GlossaryFile; links: GlossaryLink[] } {
  const order = (c: string) => GLOSSARY_CATEGORIES.findIndex((x) => x.name === c);
  const entries = sources
    .map((s) => s.raw as GlossaryEntry)
    .sort((a, b) => order(a.category) - order(b.category) || (a.reading < b.reading ? -1 : a.reading > b.reading ? 1 : 0));
  /*
    解説のリンクと分野の数えに使う一覧。長い語から合わせるので、並びは結果に関係しないが、
    同じ語が2つの用語にあるときは先の用語を使う決まり（buildGlossaryMatcher）なので、並びをいつも同じにしておく
  */
  const links: GlossaryLink[] = entries.map((e) => ({ slug: e.slug, term: e.term, ...(e.aliases?.length ? { aliases: e.aliases } : {}) }));
  const counts = countDomains(questions, links);
  return {
    glossary: {
      note: "scripts/build-glossary.ts が content/glossary/*.json から作ったファイルです。手で直さず、もとのファイルを直して npm run content:build-glossary を実行してください。",
      entries: entries.map((e) => ({ ...e, domains: pickDomains(counts.get(e.slug), e.category) })),
    },
    links,
  };
}
