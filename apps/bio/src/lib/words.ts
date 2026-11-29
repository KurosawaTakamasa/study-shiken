/*
  ================================================================
  用語のページ・カード・クイズで使う、用語のデータの取り出し方（高校生物 演習）
  ================================================================
  用語のデータそのものは packages/bio-core（terms.ts と data/terms/）にあります。
  ここでは、画面ごとに要る形（クイズに渡す軽い形・検索結果の説明の文・構造化データ）を作ります。

  用語は答えを隠す必要がない学習用のデータなので、ブラウザで動く部品（カード・クイズ）に渡してかまいません
  （問題の正解・解説とは違う。CLAUDE.md のルール1は問題の正解・解説の決まり）。
  ただ、ページが重くならないよう、カード・クイズには要る項目だけ（toStudyTerm）を渡します。
*/

import { FIELDS, fieldName } from "@study-shiken/bio-core/fields";
import { findTermByName, lectureName, TERMS, termsOfField, type Term } from "@study-shiken/bio-core/terms";
import type { QuizTerm } from "@study-shiken/bio-core/word-quiz";

import { SITE_ORIGIN } from "@/lib/brand";

/** カード・クイズに渡す用語（クイズに要る項目に、カードの裏に出す読みを足したもの） */
export type StudyTerm = QuizTerm & { reading: string };

/**
 * 用語を、カード・クイズに渡す軽い形にする。まちがえやすい用語は、名前からデータの用語の slug に結んでおく。
 *
 * @param t 用語
 */
export function toStudyTerm(t: Term): StudyTerm {
  return {
    slug: t.slug,
    term: t.term,
    reading: t.reading,
    meaning: t.meaning,
    field: t.field,
    lec: t.lec,
    confusables: t.confusables.map((c) => findTermByName(c.term)?.slug).filter((s): s is string => !!s),
  };
}

/** すべての用語を、カード・クイズに渡す形にしたもの */
export function allStudyTerms(): StudyTerm[] {
  return TERMS.map(toStudyTerm);
}

/** 用語のページの URL（サイトの中のパス） */
export const termPath = (slug: string) => `/words/${slug}`;

/** 章の用語の一覧のページの URL */
export const chapterPath = (field: number) => `/words/chapter/${field}`;

/** 章の用語の一覧の中の、レクチャーの見出しの場所（結果の画面の解説から、ここへリンクする） */
export const lectureAnchor = (lec: string) => `lec-${lec}`;

/** 検索結果の説明の長さの上限（記事と同じ。長いと後ろが「…」で切れるため） */
export const DESCRIPTION_MAX = 120;

/**
 * 文を、上限の長さまでに縮める（はみ出す分は「…」にする）。
 *
 * @param s 文
 * @param max 上限の文字数
 */
export function clip(s: string, max = DESCRIPTION_MAX): string {
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`;
}

/**
 * 用語のページの題名（検索結果に出る）。「生物基礎 ○○とは」で検索されることを考えた形にする。
 *
 * @param t 用語
 */
export function termTitle(t: Term): string {
  return `${t.term}とは？意味をわかりやすく【生物基礎】`;
}

/**
 * 用語のページの説明（検索結果の題名の下に出る）。
 *
 * @param t 用語
 */
export function termDescription(t: Term): string {
  return clip(`生物基礎の用語「${t.term}」（${t.reading}）の意味：${t.meaning}例・まちがえやすい用語と、第${t.field}章「${fieldName(t.field)}」の練習問題へ。`);
}

/**
 * 章の用語の集まりの @id（構造化データの DefinedTermSet。用語のページの inDefinedTermSet から指す）。
 *
 * @param field 章の番号
 */
export const termSetId = (field: number) => `${SITE_ORIGIN}${chapterPath(field)}#terms`;

/**
 * 用語の構造化データ（DefinedTerm ＝ 「ある用語集の中の1つの用語と、その意味」を表す schema.org の型）。
 *
 * @param t 用語
 */
export function definedTermJsonLd(t: Term) {
  return {
    "@type": "DefinedTerm",
    "@id": `${SITE_ORIGIN}${termPath(t.slug)}#term`,
    name: t.term,
    ...(t.aliases.length > 0 ? { alternateName: t.aliases } : {}),
    description: t.meaning,
    url: `${SITE_ORIGIN}${termPath(t.slug)}`,
    inDefinedTermSet: termSetId(t.field),
  };
}

/**
 * 章の用語の集まりの構造化データ（DefinedTermSet ＝ 用語集）。
 *
 * @param field 章の番号
 */
export function definedTermSetJsonLd(field: number) {
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "@id": termSetId(field),
    name: `生物基礎 第${field}章「${fieldName(field)}」の用語`,
    url: `${SITE_ORIGIN}${chapterPath(field)}`,
    inLanguage: "ja",
    hasDefinedTerm: termsOfField(field).map(definedTermJsonLd),
  };
}

/** 章の一覧（用語の数と、各レクチャーの名前つき。/words と章のページで使う） */
export function chapters() {
  return FIELDS.map((f) => {
    const terms = termsOfField(f.id);
    const lecs = [...new Set(terms.map((t) => t.lec))];
    return { id: f.id, name: f.name, count: terms.length, lectures: lecs.map((lec) => ({ lec, name: lectureName(lec), terms: terms.filter((t) => t.lec === lec) })) };
  });
}
