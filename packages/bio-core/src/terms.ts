/*
  ================================================================
  生物基礎の用語のデータ（「用語を覚える」機能と、用語ごとのページ /words/<slug> で使う）
  ================================================================
  用語のデータは data/terms/ch1.json〜ch6.json（授業資料の第1〜6章）にあります（2026-11-29 開発者の依頼「単語を覚える機能」）。
  授業資料の正本（Dropbox/20_高校生物/参考資料/高校生物入門/生物基礎/ の各レクチャーの pptx）に書いてあることだけで作り、
  用語ごとに出典（pptx のファイル名とスライドの番号）を持たせています。過去問・教科書の文は写していません（docs/spec/11-biology.md 2-3）。

  ■ 用語はブラウザに送ってよいデータ
    問題の正解・解説（content/questions/key）と違い、用語の意味は「答えを隠す必要がない学習用のデータ」です。
    そのため、カードやクイズの画面（ブラウザで動く部品）にそのまま渡します。
    ただし、問題の正解が分かる書き方（「bio-0003 の答えは②」のようなこと）は、用語のデータに書きません。

  ■ 分野（章）はレクチャーの番号から決める
    lec が "1-4" なら第1章（分野1）。分野とレクチャーを別々に持つと食い違うことがあるので、片方（lec）だけを持たせます。

  このファイルは、画面（apps/bio）とスクリプト（content:check）の両方から読む「純粋な」部品です（ブラウザの機能も、ファイルの読み書きも使わない）。
*/

import ch1 from "../data/terms/ch1.json";
import ch2 from "../data/terms/ch2.json";
import ch3 from "../data/terms/ch3.json";
import ch4 from "../data/terms/ch4.json";
import ch5 from "../data/terms/ch5.json";
import ch6 from "../data/terms/ch6.json";
import { FIELDS, LECTURES, type FieldId } from "./fields";

/** 出典（授業資料の pptx のファイル名と、スライドの番号〈1から〉） */
export type TermSource = { file: string; slides: number[] };

/** 用語の図（授業資料の自作の図。画面では public/ の縮めた画像を出す） */
export type TermFigure = {
  /** 授業資料の 図/ の中の場所（例 "第1章/ATP分子.png"）。どの図から作ったかの記録 */
  from: string;
  /** 図の代わりの文（読み上げソフト・画像が出ないときのため。必ず書く） */
  alt: string;
  /** 画面で使う画像の場所（例 "/figures/terms/atp.png"。apps/bio/public の中） */
  src?: string;
  /** 画像の幅と高さ（ピクセル。画像が読み込まれる前に場所を空けておき、画面がずれないようにするため） */
  width?: number;
  height?: number;
};

/** まちがえやすい用語（用語の名前と、どこが違うか） */
export type Confusable = { term: string; note: string };

/** 用語1つ分のデータ（data/terms/chN.json の1項目） */
export type TermData = {
  /** URL に使う名前（/words/<slug>。英小文字・数字・ハイフン） */
  slug: string;
  /** 用語（授業資料の表記） */
  term: string;
  /** 読み（ひらがな） */
  reading: string;
  /** 別名・略称 */
  aliases: string[];
  /** 短い定義（カードの裏とクイズに出す。用語そのものの文字は入れない） */
  meaning: string;
  /** 少しくわしい説明（用語のページに出す） */
  detail?: string;
  /** 授業資料のレクチャーの番号（例 "1-4"。Udemy・YouTube と同じ番号） */
  lec: string;
  /** 例 */
  examples: string[];
  /** まちがえやすい用語 */
  confusables: Confusable[];
  /** 関係する用語の名前 */
  related: string[];
  figure?: TermFigure;
  sources: TermSource[];
  /** 授業資料で「発展」とされている用語なら true */
  advanced?: boolean;
};

/** 画面で使う用語（データに、分野〈章〉の番号を足したもの） */
export type Term = TermData & { field: FieldId };

/**
 * レクチャーの番号から分野（章）の番号を取り出す（"1-4" → 1）。
 *
 * @param lec レクチャーの番号
 * @returns 分野の番号。形が違えば null
 */
export function fieldOfLec(lec: string): FieldId | null {
  const m = /^([1-6])-\d+$/.exec(lec);
  return m ? (Number(m[1]) as FieldId) : null;
}

/**
 * JSON のデータに分野の番号を足す。
 *
 * @param list 1つの章のデータ
 * @param field その章の番号（lec から決まらないとき〈形が違うとき〉の予備）
 */
function withField(list: unknown, field: FieldId): Term[] {
  return (list as TermData[]).map((t) => ({ ...t, field: fieldOfLec(t.lec) ?? field }));
}

/** すべての用語（第1章 → 第6章、各章の中はレクチャー順） */
export const TERMS: readonly Term[] = [
  ...withField(ch1, 1),
  ...withField(ch2, 2),
  ...withField(ch3, 3),
  ...withField(ch4, 4),
  ...withField(ch5, 5),
  ...withField(ch6, 6),
];

/**
 * 1つの章の用語を返す。
 *
 * @param field 章（分野）の番号
 * @param terms 探す用語の並び（省略するとすべて）
 */
export function termsOfField(field: number, terms: readonly Term[] = TERMS): Term[] {
  return terms.filter((t) => t.field === field);
}

/**
 * slug から用語を探す。
 *
 * @param slug URL の名前（URL はだれでも書き換えられるので、一覧にあるかで確かめる）
 * @returns 用語。なければ null
 */
export function findTerm(slug: string, terms: readonly Term[] = TERMS): Term | null {
  return terms.find((t) => t.slug === slug) ?? null;
}

/** 名前の比べ方（全角・半角の違いと、前後の空白を気にしないため） */
const norm = (s: string) => s.normalize("NFKC").trim();

/**
 * 用語の名前（または別名）から用語を探す。まちがえやすい用語・関係する用語は名前で書いてあるので、これで用語のページへつなぐ。
 *
 * @param name 用語の名前
 * @returns 用語。このデータにない用語なら null（画面ではリンクにせず、名前だけを出す）
 */
export function findTermByName(name: string, terms: readonly Term[] = TERMS): Term | null {
  const n = norm(name);
  return terms.find((t) => norm(t.term) === n) ?? terms.find((t) => t.aliases.some((a) => norm(a) === n)) ?? null;
}

/**
 * 関係する用語（用語のページの「関係する用語」）。名前で書いたものをデータの用語に結び、足りなければ同じレクチャーの用語で補う。
 *
 * @param term 用語
 * @param max いくつまで出すか
 * @returns 関係する用語（自分は入らない・重ならない）
 */
export function relatedTerms(term: Term, max = 6, terms: readonly Term[] = TERMS): Term[] {
  const out: Term[] = [];
  const push = (t: Term | null) => {
    if (t && t.slug !== term.slug && !out.some((o) => o.slug === t.slug)) out.push(t);
  };
  term.related.forEach((name) => push(findTermByName(name, terms)));
  term.confusables.forEach((c) => push(findTermByName(c.term, terms)));
  terms.filter((t) => t.lec === term.lec).forEach(push);
  return out.slice(0, max);
}

/**
 * レクチャーの名前（"1-4" → 「代謝とATP」）。
 *
 * @param lec レクチャーの番号
 */
export function lectureName(lec: string): string {
  return LECTURES[lec] ?? "";
}

/** meaning（短い定義）の長さの範囲。カード1枚・クイズの選択肢1つに収まるように */
export const MEANING_MIN = 15;
export const MEANING_MAX = 90;

/**
 * 用語のデータの形を確かめる（content:check と単体テストで使う）。
 * 1つでも見つかったら、公開の前に直す。
 *
 * @param terms 確かめる用語の並び
 * @returns 見つかった問題の文の並び（空なら問題なし）
 */
export function checkTerms(terms: readonly Term[]): string[] {
  const errors: string[] = [];
  const slugs = new Set<string>();
  const names = new Set<string>();
  for (const t of terms) {
    const at = `用語「${t.term}」（${t.slug}）`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug)) errors.push(`${at}：slug は英小文字・数字・ハイフンだけにする`);
    if (slugs.has(t.slug)) errors.push(`${at}：slug が重なっている`);
    slugs.add(t.slug);
    if (names.has(norm(t.term))) errors.push(`${at}：同じ用語が2回ある`);
    names.add(norm(t.term));
    if (!t.term.trim() || !t.reading.trim()) errors.push(`${at}：用語と読みは必ず書く`);
    if (t.meaning.length < MEANING_MIN || t.meaning.length > MEANING_MAX)
      errors.push(`${at}：meaning は ${MEANING_MIN}〜${MEANING_MAX} 文字にする（今 ${t.meaning.length} 文字）`);
    /*
      意味から用語を当てるクイズで、答えが見えてしまわないように、meaning に用語・別名の文字を入れない。
      （1文字の別名〈例：「核」〉は、ほかのことばの一部にもなりやすいので確かめない）
    */
    for (const w of [t.term, ...t.aliases]) {
      if (w.length >= 2 && norm(t.meaning).includes(norm(w))) errors.push(`${at}：meaning に「${w}」が入っている（クイズで答えが見える）`);
    }
    if (!LECTURES[t.lec] || fieldOfLec(t.lec) === null) errors.push(`${at}：lec「${t.lec}」は授業資料のレクチャーにない`);
    if (!FIELDS.some((f) => f.id === t.field)) errors.push(`${at}：章の番号が正しくない`);
    if (t.sources.length === 0) errors.push(`${at}：出典（sources）がない`);
    for (const s of t.sources) {
      if (!s.file.endsWith(".pptx") || s.slides.length === 0 || s.slides.some((n) => !Number.isInteger(n) || n < 1))
        errors.push(`${at}：出典の形が正しくない（pptx のファイル名と、1からのスライドの番号）`);
      if (!s.file.startsWith(`${t.field}-`)) errors.push(`${at}：出典のファイル「${s.file}」がこの章のレクチャーでない`);
    }
    if (t.examples.length > 3) errors.push(`${at}：例は3つまで`);
    if (t.figure) {
      if (!t.figure.alt.trim()) errors.push(`${at}：図の代わりの文（alt）がない`);
      if (!t.figure.src || !t.figure.width || !t.figure.height) errors.push(`${at}：図の src・width・height がない（画像を public/figures/terms/ に作る）`);
    }
  }
  return errors;
}
