/*
  ================================================================
  用語集のファイルをまとめる（npm run content:build-glossary。apps/sc で実行。2026-12-06）
  ================================================================
  用語集のデータは、1語1ファイル（content/glossary/<slug>.json。約180語）です。
  画面のサーバーが動く Cloudflare Workers にはディスクがなく、動いている最中にファイルを読めないので、
  ビルドのときに import で取り込める「まとめたファイル」を、このスクリプトで2つ作ります。

    content/glossary-build/glossary.json … すべての語の中身（用語集のページが使う。サーバーでだけ読む）
    content/glossary-build/links.json    … slug・term・aliases だけの小さな一覧（解説のリンクと proxy.ts が使う。ブラウザにも送る）

  解説のリンクのために、ブラウザへ送るのは小さいほうだけです（中身まで送ると、約1MB になってしまうため）。

  ■ その語が出る分野（domains）
    用語のページの「この用語が出る分野の練習」のリンクの行き先を決めるため、問題のファイル（apps/api/src/content/sc-pool.json）の
    問題文・選択肢・解説の中に、その語（term・aliases）が出てくる問題の数を、分野ごとに数えます。
    数がいちばん多い分野と、その半分以上の分野（2つまで）を使います。どの問題にも出てこない語は、分類の分野（GLOSSARY_CATEGORIES の domain）。
    問題のファイルには正解・解説が入っていますが、ここで取り出すのは「分野の番号」だけで、正解・解説の文は、まとめたファイルに入れません
    （用語集のページはだれでも見られるので、問題の答えを出さないため。CLAUDE.md の「絶対に守るルール」1）。

  ■ 決まりに合わない語があれば止まる
    src/lib/glossary-check.ts の checkGlossary で全体を確かめ、1つでも合わなければ、ファイルを作らずに止まります。
    まとめたファイルが、もとのファイルと食い違っていないか（作り直し忘れ）は、単体テスト（src/lib/glossary.test.ts）が確かめます。
*/

import fs from "node:fs";
import path from "node:path";

import { buildGlossaryFiles, readGlossarySources, type PoolQuestion } from "../src/lib/glossary-build";
import { checkGlossary } from "../src/lib/glossary-check";

/** apps/sc のフォルダ（このスクリプトの1つ上） */
const APP_DIR = path.resolve(import.meta.dirname, "..");
/** 問題のファイル（回を組むスクリプトが作る。正解・解説が入っているので、ここでは分野の番号を数えるのにだけ使う） */
const POOL_PATH = path.resolve(APP_DIR, "../api/src/content/sc-pool.json");
/** 出力先 */
const OUT_DIR = path.join(APP_DIR, "content/glossary-build");

/** スクリプトの本体 */
function main() {
  const sources = readGlossarySources(path.join(APP_DIR, "content/glossary"));
  const errors = checkGlossary(sources);
  if (errors.length > 0) {
    console.error(`用語集のデータに、決まりに合わないところが ${errors.length} 件あります（ファイルは作りません）：`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  const pool = JSON.parse(fs.readFileSync(POOL_PATH, "utf8")) as { questions: Record<string, PoolQuestion> };
  const { glossary, links } = buildGlossaryFiles(sources, Object.values(pool.questions));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, "glossary.json"), `${JSON.stringify(glossary, null, 2)}\n`);
  fs.writeFileSync(path.join(OUT_DIR, "links.json"), `${JSON.stringify(links, null, 2)}\n`);
  console.log(`用語集：${glossary.entries.length} 語をまとめました（${path.relative(APP_DIR, OUT_DIR)}/）`);
}

main();
