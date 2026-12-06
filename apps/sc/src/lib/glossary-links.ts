/*
  ================================================================
  用語集の小さな一覧（slug・term・aliases だけ。2026-12-06）
  ================================================================
  content/glossary-build/links.json（scripts/build-glossary.ts が作る）を取り込みます。使うところは2つです。
    - 問題の解説の中の用語を、用語のページへのリンクにする（回のページ・1問ずつ・見直しのページが、
      packages/cert-ui の GlossaryLinksProvider に渡す。ブラウザに送るので、意味や本文は入れず小さくしている）
    - proxy.ts が、知らない用語の URL（/glossary/<一覧にない slug>）を、ページを作る前に 404 へ回す

  用語の中身（意味・解説・出典）の入った大きなファイル（約1MB）は src/lib/glossary.ts が取り込み、用語集のページだけが使います。
  ここで大きいほうを読まないのは、proxy.ts とブラウザ用のプログラムに、要らない中身を入れないためです。
*/

import type { GlossaryLink } from "@study-shiken/cert-ui/glossary-link";

import linksJson from "../../content/glossary-build/links.json";

/** 用語の一覧（分類の順 → 読みの順） */
export const GLOSSARY_LINKS: readonly GlossaryLink[] = linksJson;

/** 用語の slug の集まり（Set ＝ 「中にあるか」をすばやく調べられる入れ物） */
export const GLOSSARY_SLUGS: ReadonlySet<string> = new Set(GLOSSARY_LINKS.map((l) => l.slug));

/** 用語集の一覧のページの URL */
export const GLOSSARY_PATH = "/glossary";

/**
 * 用語のページの URL。
 *
 * @param slug 用語の slug
 */
export function glossaryPath(slug: string): string {
  return `${GLOSSARY_PATH}/${slug}`;
}
