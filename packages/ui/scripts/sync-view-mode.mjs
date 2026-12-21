/*
  view-mode.css の「写し」を、全アプリの globals.css に入れる（または入れ直す）スクリプト（2026-12-06）。

  なぜ要るのか：
    Tailwind の @custom-variant（sm:・mob: などの「〜のときだけ効く」書き方の決まり）は、
    Tailwind を読み込んだファイル（各アプリの globals.css）に直接書かないと効かなかったため
    （Next.js の Turbopack は @import したファイルを別々に組み立てる）。
    もとは packages/ui/src/view-mode.css の1か所にしておき、このスクリプトで写す。

  使い方（リポジトリのいちばん上で）：node packages/ui/scripts/sync-view-mode.mjs
*/
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const START = "/* ==== view-mode.css の写しの始まり";
const END = "/* ==== view-mode.css の写しの終わり ==== */";
/** 写しを入れるアプリ（Tailwind を使うすべてのアプリ） */
const APPS = ["portal", "fe", "aif", "clf", "saa", "aib", "sc", "gk", "pyj", "dva", "joho1", "bio"];

/**
 * 文字の中から、写しの始まりから終わりまで（終わりの行を含む）を取り出す。
 * @param {string} text ファイルの中身
 * @returns {string | null} 写しの部分（なければ null）
 */
export function extractBlock(text) {
  const i = text.indexOf(START);
  const j = text.indexOf(END);
  if (i < 0 || j < 0) return null;
  return text.slice(i, j + END.length);
}

const source = extractBlock(readFileSync(join(ROOT, "packages/ui/src/view-mode.css"), "utf8"));
if (!source) throw new Error("view-mode.css に写しの印がありません");

for (const app of APPS) {
  const path = join(ROOT, "apps", app, "src/app/globals.css");
  let css = readFileSync(path, "utf8");
  const old = extractBlock(css);
  if (old) {
    css = css.replace(old, source);
  } else {
    // まだ写しがなければ、Tailwind を読み込む行のすぐあとに入れる（sm: などの決まりを、ほかの CSS より先に決めるため）
    const anchor = '@import "tailwindcss";\n';
    if (!css.includes(anchor)) throw new Error(`${app} の globals.css に ${anchor.trim()} がありません`);
    css = css.replace(anchor, `${anchor}\n${source}\n`);
  }
  writeFileSync(path, css);
  console.log(`${app}: 写しを入れました`);
}
