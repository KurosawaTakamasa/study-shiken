/*
  ビルドの出力（ブラウザに配るファイル）に、正解・解説が入っていないことを確かめるテスト（CLAUDE.md の「絶対に守るルール」1）。

  .next/static/ は、ブラウザがダウンロードする JavaScript・CSS の置き場所です。
  key のファイルをうっかりブラウザ側の部品から読み込むと、解説の文がここに入ってしまいます
  （src/lib/questions.server.ts の "server-only" でビルドが止まるはずですが、念のため中身でも確かめます）。
  key の解説の文（各小問の最初の段落）が、どのファイルにも含まれていないことを調べます。

  npm run build のあとで動かすテストなので、.next/static/ がないとき（ビルドの前）は飛ばします。
*/
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { expect, test } from "vitest";

import type { QuestionKey } from "@study-shiken/bio-core/types";

const APP_DIR = path.resolve(__dirname, "../..");
const STATIC_DIR = path.join(APP_DIR, ".next", "static");
const KEY_DIR = path.join(APP_DIR, "content", "questions", "key");

/**
 * フォルダの中のファイルを、下のフォルダまですべて並べる。
 *
 * @param dir フォルダ
 */
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test.skipIf(!existsSync(STATIC_DIR))("ブラウザに配るファイルに、解説の文が入っていない（npm run build のあと）", () => {
  const phrases = readdirSync(KEY_DIR)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => (JSON.parse(readFileSync(path.join(KEY_DIR, f), "utf8")) as QuestionKey).parts)
    .flatMap((p) => p.expl.filter((b) => b.t === "p").slice(0, 1).map((b) => (b as { text: string }).text.slice(0, 20)));
  expect(phrases.length).toBeGreaterThan(0);
  const files = walk(STATIC_DIR).filter((f) => /\.(js|css|json|txt)$/.test(f));
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const phrase of phrases) expect(text.includes(phrase), `${path.relative(APP_DIR, f)} に「${phrase}」`).toBe(false);
  }
});
