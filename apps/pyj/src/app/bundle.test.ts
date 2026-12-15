/*
  ================================================================
  ビルドの出力（ブラウザに配るファイル）に、正解・解説が入っていないことを確かめるテスト（CLAUDE.md の「絶対に守るルール」1）
  ================================================================
  ブラウザがダウンロードするファイルの置き場所は2つあります。
    .next/static/       … next build が作る JavaScript・CSS など
    .open-next/assets/  … Cloudflare に出すときに OpenNext が集めた、そのまま配るファイル（.next/static の写しと public/ の中身）
  問題のファイル（apps/api/src/content/pyj-pool.json）は src/lib/pool.server.ts の "server-only" でサーバーだけに閉じ込めていますが、
  うっかりブラウザ側の部品から読み込むと、解説の文がここに入ってしまいます。念のため、中身でも確かめます。

  確かめ方：すべての問題の「解説の文（explanation の最初の20字）」と「選択肢ごとの説明の最初の20字」が、
  どのファイルにも含まれていないこと。問題文と選択肢は、解くときにブラウザへ送ってよいものなので調べません。
  ビルドのあとで動かすテストなので、置き場所がないとき（ビルドの前）は飛ばします。
  問題のファイルに問題がないとき（回のファイルを空にして作り直したときなど）も、調べる文がないので飛ばします。
  Python 3 実践試験は 2026-12-15 の時点で 165問が入っているので、ビルドのあとなら必ず動きます。
*/
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { expect, test } from "vitest";

import type { PoolFile } from "@study-shiken/cert-core/build-files";

import poolJson from "../../../api/src/content/pyj-pool.json";

const APP_DIR = path.resolve(__dirname, "../..");
const OUTPUT_DIRS = [path.join(APP_DIR, ".next", "static"), path.join(APP_DIR, ".open-next", "assets")];

/**
 * フォルダの中のファイルを、下のフォルダまですべて並べる。
 *
 * @param dir フォルダ
 * @returns ファイルの道（パス）の並び
 */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** 調べる文（正解・解説だけにある文）。短すぎると問題文とたまたま重なるので、20字以上のものだけ */
function secretPhrases(): string[] {
  const pool = poolJson as unknown as PoolFile;
  return Object.values(pool.questions)
    .flatMap((q) => [q.explanation, ...q.choiceNotes.map(([, note]) => note)])
    .map((t) => t.trim().slice(0, 20))
    .filter((t) => [...t].length >= 20);
}

/** 問題のファイルに問題が1問でもあるか（ないときは、調べる文がないので飛ばす） */
const HAS_QUESTIONS = Object.keys((poolJson as unknown as PoolFile).questions).length > 0;

for (const dir of OUTPUT_DIRS) {
  test.skipIf(!existsSync(dir) || !HAS_QUESTIONS)(`${path.relative(APP_DIR, dir)} に、解説の文が入っていない（ビルドのあと）`, () => {
    const phrases = secretPhrases();
    expect(phrases.length).toBeGreaterThan(100);
    // 文字のファイルだけを読む（画像・フォントは文字の解説を含まない）
    const files = walk(dir).filter((f) => /\.(js|mjs|css|json|txt|html|map)$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      // JSON の中では日本語がそのまま入るとは限らないので、\uXXXX の形に直した文でも調べる
      for (const phrase of phrases) {
        const escaped = JSON.stringify(phrase).slice(1, -1).replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
        expect(text.includes(phrase) || text.includes(escaped), `${path.relative(APP_DIR, f)} に「${phrase}」`).toBe(false);
      }
    }
  });
}
