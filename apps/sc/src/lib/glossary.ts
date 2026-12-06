/*
  ================================================================
  用語集（情報処理安全確保支援士。/glossary と /glossary/<slug>。2026-12-06）
  ================================================================
  開発者の依頼（2026-12-06）：「情報処理安全確保支援士の解説で、出てくる用語（暗号化の方式、認証方式など）の詳細な解説ページを
  別で作成してリンクで見られるようにして下さい。用語集的な使い方ができるように。問題解説ではその用語にリンクを貼る」。

  ■ データ
    1語1ファイル（content/glossary/<slug>.json）を、scripts/build-glossary.ts が1つのファイル
    （content/glossary-build/glossary.json）にまとめ、ここで import して取り込みます。
    Workers にはディスクがないので、動いている最中にファイルを読まず、ビルドのときにプログラムの中へ入れるためです（pool.server.ts と同じ）。
    形と決まりは src/lib/glossary-check.ts、まとめ方は src/lib/glossary-build.ts にあります。

  ■ このファイルは用語集のページだけが使う
    中身は約1MB あるので、ブラウザ用の部品（"use client"）からは読み込みません。
    解説のリンクに要る小さな一覧は src/lib/glossary-links.ts にあります。

  ■ 問題の答えは入れない
    用語集はだれでも読めるページなので、問題の正解・解説の文は入れません（用語の一般的な説明だけ。CLAUDE.md の「絶対に守るルール」1）。
    まとめたファイルの domains（その語が出る分野の番号）だけは、問題のファイルを数えて作りますが、正解・解説の文は入りません。
*/

import { getExamSpec } from "@study-shiken/cert-core/exam-spec";

import glossaryJson from "../../content/glossary-build/glossary.json";

import type { BuiltGlossaryEntry, GlossaryFile } from "./glossary-build";
import { GLOSSARY_CATEGORIES } from "./glossary-check";
import { GLOSSARY_PATH, glossaryPath } from "./glossary-links";
import { SETS } from "./sets";
import { SITE } from "./site";

export { GLOSSARY_CATEGORIES, GLOSSARY_PATH, glossaryPath };
export type { BuiltGlossaryEntry as GlossaryTerm };

/** すべての語（分類の順 → 読みの順） */
export const GLOSSARY: readonly BuiltGlossaryEntry[] = (glossaryJson as unknown as GlossaryFile).entries;

/** slug → 語（すばやく引くため） */
const BY_SLUG = new Map(GLOSSARY.map((e) => [e.slug, e]));

/** 用語集の内容を最後に大きく変えた日（sitemap.xml の更新日に使う。語を足す・直したら変える） */
export const GLOSSARY_UPDATED = "2026-12-06";

/**
 * slug から語を引く。
 *
 * @param slug URL の [slug] の値
 * @returns 語（ない slug なら undefined）
 */
export function findGlossary(slug: string): BuiltGlossaryEntry | undefined {
  return BY_SLUG.get(slug);
}

/**
 * 分類ごとに語をまとめる（一覧のページで、分類の見出しの下に並べる）。語のない分類は入れない。
 *
 * @returns 分類（名前・見出しの id）と、その分類の語の並び
 */
export function glossaryByCategory() {
  return GLOSSARY_CATEGORIES.map((c) => ({ category: c, entries: GLOSSARY.filter((e) => e.category === c.name) })).filter(
    (g) => g.entries.length > 0,
  );
}

/**
 * 分類の見出しの id（一覧のページの中の見出しへのリンク /glossary#crypto に使う）。
 *
 * @param category 分類の名前
 */
export function categoryAnchor(category: string): string {
  return GLOSSARY_CATEGORIES.find((c) => c.name === category)?.id ?? "";
}

/**
 * 関係する用語（related の並びの順。用語集にない slug は飛ばす）。
 *
 * @param e 語
 */
export function relatedTerms(e: BuiltGlossaryEntry): BuiltGlossaryEntry[] {
  return (e.related ?? []).map((s) => BY_SLUG.get(s)).filter((x): x is BuiltGlossaryEntry => x !== undefined);
}

/**
 * その語が出る分野の練習への案内（分野の名前・練習の一覧の分野の見出し・ログインなしで解ける第1回）。
 *
 * @param e 語
 * @returns 分野ごとの案内（domains の順）
 */
export function practiceLinksOf(e: BuiltGlossaryEntry) {
  const spec = getExamSpec(SITE.exam);
  return e.domains
    .map((id) => {
      const domain = spec.domains.find((d) => d.id === id);
      // 分野の練習のうち、いちばん初めの回（分野ごとの第1回は、ログインしなくても解ける。exam-spec の guestSetLimit）
      const first = SETS.find((s) => s.mode === "practice" && s.domain === id);
      return domain ? { id, name: domain.name, listHref: `/practice#domain-${id}`, firstSet: first ? { href: `/sets/${first.id}`, title: first.title } : null } : null;
    })
    .filter((x) => x !== null);
}

/**
 * 用語のページの題名（検索結果の題名。後ろに「｜スタディしけん」が付く）。
 * 「〇〇とは」は、用語を調べる人がよく使う検索の言い方なので、それに合わせる。試験の略称「支援士」を添え、何の用語集かを伝える。
 *
 * @param e 語
 */
export function glossaryTitle(e: BuiltGlossaryEntry): string {
  return `${e.term}とは｜支援士の用語集`;
}

/** この用語集（DefinedTermSet）の @id（各語の inDefinedTermSet から指す） */
export const GLOSSARY_SET_ID = `${SITE.siteOrigin}${GLOSSARY_PATH}#glossary`;

/**
 * 1語の構造化データ（DefinedTerm）。schema.org の「用語集の中の1つの語と、その意味」の型。
 *
 * @param e 語
 */
export function definedTermJsonLd(e: BuiltGlossaryEntry) {
  return {
    "@type": "DefinedTerm",
    "@id": `${SITE.siteOrigin}${glossaryPath(e.slug)}#term`,
    name: e.term,
    // alternateName ＝ 別の呼び方（英語の名前と別名）
    ...(e.en || e.aliases?.length ? { alternateName: [...(e.en ? [e.en] : []), ...(e.aliases ?? [])] } : {}),
    description: e.summary,
    url: `${SITE.siteOrigin}${glossaryPath(e.slug)}`,
    inDefinedTermSet: GLOSSARY_SET_ID,
  };
}

/** 用語集の名前（構造化データの DefinedTermSet の name） */
const GLOSSARY_SET_NAME = "情報処理安全確保支援士の用語集";

/**
 * 用語集の全体の構造化データ（DefinedTermSet。一覧のページに出す）。中に、すべての語（DefinedTerm）を入れる。
 * 一覧のページでは、語ごとに @id・名前・URL だけにする（説明と別名は、それぞれの用語のページの DefinedTerm に入れる）。
 * 約180語の説明まで入れると、一覧のページの HTML が大きくなり（構造化データだけで約70KB）、スマホでの読み込みが遅くなるためです。
 * @id が同じなので、検索エンジンは、一覧の語と用語のページの語が同じものだと分かります。
 */
export function definedTermSetJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "@id": GLOSSARY_SET_ID,
    name: GLOSSARY_SET_NAME,
    url: `${SITE.siteOrigin}${GLOSSARY_PATH}`,
    inLanguage: "ja",
    hasDefinedTerm: GLOSSARY.map((e) => {
      const t = definedTermJsonLd(e);
      return { "@type": t["@type"], "@id": t["@id"], name: t.name, url: t.url, inDefinedTermSet: t.inDefinedTermSet };
    }),
  };
}

/**
 * 用語のページに出す構造化データ（DefinedTerm。それだけで読めるように、用語集〈DefinedTermSet〉の名前と URL も入れる）。
 *
 * @param e 語
 */
export function definedTermPageJsonLd(e: BuiltGlossaryEntry) {
  return {
    "@context": "https://schema.org",
    ...definedTermJsonLd(e),
    inDefinedTermSet: { "@type": "DefinedTermSet", "@id": GLOSSARY_SET_ID, name: GLOSSARY_SET_NAME, url: `${SITE.siteOrigin}${GLOSSARY_PATH}` },
  };
}
