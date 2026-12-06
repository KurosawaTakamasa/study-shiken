/*
  ================================================================
  用語集の1語のデータ（content/glossary/<slug>.json）の形と、決まりを確かめる関数（2026-12-06）
  ================================================================
  用語集のデータは、人（と AI の担当）が JSON を手で書きます。書きまちがい（項目の名前の誤り・空の文・ない用語への関連づけ・
  出典の書き忘れ）があっても、画面はそれらしく出てしまい、気づきにくいので、ここで決まりを機械で確かめます。
  使うところは2つです。
    - 用語集のファイルをまとめる scripts/build-glossary.ts（決まりに合わない語があれば、まとめずに止まる）
    - 単体テスト（src/lib/glossary.test.ts。まとめたファイルと、もとのファイルの両方を確かめる）

  ■ 1語のデータの決まり（docs/spec/15-sc.md の用語集の章）
    slug     … URL に使う名前（英小文字・数字・ハイフン）。ファイルの名前と同じ
    term     … 見出しの語。reading … 読み（かな）。en … 英語の名前（ある語だけ）。aliases … 別名・表記ゆれ（ある語だけ）
    category … 分類（GLOSSARY_CATEGORIES のどれか1つ）
    summary  … 30〜90字の一文の説明（一覧と検索結果の説明に使う）
    body     … 詳しい解説。問題の解説と同じ部品（packages/cert-core/src/explanation.ts の CertExplBlock）の並び
    related  … 関係するほかの用語の slug（ある語だけ。行き先の語が用語集にあること）
    sources  … 一次資料（IPA・NIST・RFC など）の題名・URL・確かめた日。1つ以上
*/

import { checkExpl, type CertExplBlock } from "@study-shiken/cert-core/explanation";
import { SC_CODE_LANGS } from "@study-shiken/cert-core/types";

/**
 * 用語の分類（一覧のページに、この順で並べる）。id は一覧のページの中の見出しへのリンク（/glossary#crypto）に使う英字の名前。
 * domain は、その分類の語が主に出る科目A-2 の分野（問題に出てこない語の「練習へのリンク」の行き先に使う。15-sc.md 3-2 の7分野）。
 */
export const GLOSSARY_CATEGORIES = [
  { name: "暗号", id: "crypto", domain: 1 },
  { name: "PKI と証明書", id: "pki", domain: 1 },
  { name: "認証と認可", id: "auth", domain: 1 },
  { name: "ネットワーク", id: "network", domain: 3 },
  { name: "DNS とメール", id: "dns-mail", domain: 3 },
  { name: "Web", id: "web", domain: 4 },
  { name: "開発と脆弱性管理", id: "devsec", domain: 4 },
  { name: "マルウェアと攻撃", id: "attack", domain: 2 },
  { name: "検知と対応", id: "response", domain: 5 },
  { name: "管理と法令", id: "management", domain: 5 },
] as const;

/** 分類の名前 */
export type GlossaryCategory = (typeof GLOSSARY_CATEGORIES)[number]["name"];

/** 一次資料（題名・URL・確かめた日） */
export type GlossarySource = { title: string; url: string; checked: string };

/** 用語集の1語（content/glossary/<slug>.json の形） */
export type GlossaryEntry = {
  slug: string;
  term: string;
  reading: string;
  en?: string;
  aliases?: string[];
  category: GlossaryCategory;
  summary: string;
  body: CertExplBlock[];
  related?: string[];
  sources: GlossarySource[];
};

/** summary の文字数の範囲（短すぎると説明にならず、長すぎると一覧で読みにくいため） */
export const SUMMARY_LENGTH = { min: 30, max: 90 } as const;

/** body の部品の数の範囲（少なすぎると「詳しい解説」にならず、多すぎるとスマホで長くなりすぎるため） */
export const BODY_BLOCKS = { min: 3, max: 20 } as const;

/** 1語の出典の数の上限（多すぎると、どれが大事か分からなくなるため） */
export const SOURCES_MAX = 8;

/** 知っている項目の名前（ほかの名前があれば、書きまちがい） */
const KEYS = ["slug", "term", "reading", "en", "aliases", "category", "summary", "body", "related", "sources"];

/** 空でない文字か */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/**
 * 用語集の1語のデータが、決まりどおりかを確かめる（ほかの語との関係〈slug の重なり・related の行き先〉は checkGlossary で見る）。
 *
 * @param raw JSON から読んだ値（形が分からない前提で調べる）
 * @param fileSlug ファイルの名前（.json を除いたもの。slug と同じであること。省略すると比べない）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkGlossaryEntry(raw: unknown, fileSlug?: string): string[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return ["1語のデータは { … } の形にしてください"];
  const e = raw as Record<string, unknown>;
  const at = isText(e.slug) ? e.slug : (fileSlug ?? "?");
  const errors: string[] = [];
  const err = (msg: string) => errors.push(`${at}：${msg}`);

  const extra = Object.keys(e).filter((k) => !KEYS.includes(k));
  if (extra.length > 0) err(`知らない項目 ${extra.join("・")} があります`);

  if (!isText(e.slug) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.slug)) err("slug は英小文字・数字・ハイフンにしてください");
  if (fileSlug !== undefined && e.slug !== fileSlug) err(`slug（${String(e.slug)}）とファイルの名前（${fileSlug}）が違います`);
  if (!isText(e.term)) err("term が空です");
  /*
    読みは、かな（ひらがな・カタカナ。外来語は「クッキー」のようにカタカナでよい）と長音・空白・中黒だけ。
    一覧の絞り込みで「かな」で探せるようにするため（絞り込みでは、カタカナとひらがなをそろえて比べる）
  */
  if (!isText(e.reading) || !/^[ぁ-ゖァ-ヺー・ 　]+$/.test(e.reading)) err("reading はかなで書いてください");
  if (e.en !== undefined && !isText(e.en)) err("en が空です");
  if (e.aliases !== undefined && (!Array.isArray(e.aliases) || !e.aliases.every(isText))) err("aliases は空でない文字の並びにしてください");
  if (!GLOSSARY_CATEGORIES.some((c) => c.name === e.category)) err(`category（${String(e.category)}）は決まった分類のどれかにしてください`);

  if (!isText(e.summary)) err("summary が空です");
  else {
    const len = [...e.summary].length;
    if (len < SUMMARY_LENGTH.min || len > SUMMARY_LENGTH.max) err(`summary は ${SUMMARY_LENGTH.min}〜${SUMMARY_LENGTH.max} 字にしてください（今は ${len} 字）`);
  }

  if (!Array.isArray(e.body) || e.body.length < BODY_BLOCKS.min || e.body.length > BODY_BLOCKS.max) {
    err(`body は ${BODY_BLOCKS.min}〜${BODY_BLOCKS.max} 個の部品にしてください`);
  } else {
    // 部品そのものの決まり（前提知識の箱は6語まで・やりとりの図は4人まで…）は、問題の解説と同じ関数で確かめる
    errors.push(...checkExpl(e.body, SC_CODE_LANGS).map((m) => `${at}：body の ${m.replace(/^expl/, "")}`));
  }

  if (e.related !== undefined && (!Array.isArray(e.related) || !e.related.every(isText))) err("related は slug の並びにしてください");
  if (Array.isArray(e.related) && e.related.includes(e.slug)) err("related に自分自身があります");

  if (!Array.isArray(e.sources) || e.sources.length === 0 || e.sources.length > SOURCES_MAX) {
    err(`sources（一次資料）は 1〜${SOURCES_MAX} 個にしてください`);
  } else {
    e.sources.forEach((s: unknown, i) => {
      const o = s as Record<string, unknown> | null;
      if (!o || typeof o !== "object" || !isText(o.title)) return err(`sources[${i}] の title が空です`);
      if (!isText(o.url) || !/^https:\/\/[^\s]+$/.test(o.url)) err(`sources[${i}] の url は https:// から始めてください`);
      if (!isText(o.checked) || !/^\d{4}-\d{2}-\d{2}$/.test(o.checked)) err(`sources[${i}] の checked は "2026-12-06" の形にしてください`);
    });
  }
  return errors;
}

/**
 * 用語集の全体を確かめる（1語ずつの決まり ＋ slug の重なり ＋ related の行き先 ＋ 見出しの語・別名の重なり）。
 *
 * @param entries すべての語（JSON から読んだ値）と、そのファイルの名前
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkGlossary(entries: readonly { raw: unknown; fileSlug?: string }[]): string[] {
  const errors = entries.flatMap((x) => checkGlossaryEntry(x.raw, x.fileSlug));
  const list = entries.map((x) => x.raw as Partial<GlossaryEntry>);
  const slugs = new Set<string>();
  for (const e of list) {
    if (typeof e.slug !== "string") continue;
    if (slugs.has(e.slug)) errors.push(`${e.slug}：slug が2つの語で重なっています`);
    slugs.add(e.slug);
  }
  // 見出しの語・別名が2つの語で重なると、解説のリンクがどちらへ行くか分からなくなる
  const owner = new Map<string, string>();
  for (const e of list) {
    for (const w of [e.term, ...(e.aliases ?? [])]) {
      if (typeof w !== "string" || typeof e.slug !== "string") continue;
      const prev = owner.get(w);
      if (prev && prev !== e.slug) errors.push(`${e.slug}：語「${w}」が ${prev} と重なっています`);
      else owner.set(w, e.slug);
    }
  }
  for (const e of list) {
    for (const r of e.related ?? []) if (!slugs.has(r)) errors.push(`${e.slug}：related の ${r} は用語集にありません`);
  }
  return errors;
}
