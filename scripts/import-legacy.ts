/*
  ================================================================
  既存リポジトリ（2026_ymg_fe）の問題135問を、問題プールに取り込むスクリプト
  ================================================================
  使い方（リポジトリの直下で実行します）：
    npm run content:import-legacy -- ~/dev/2026_ymg_fe/data

    「--」のあとに書いた引数は、npm ではなくこのスクリプトに渡されます。

  何をするか：
    1. 既存リポジトリの data/sets.js から、問題ファイルの一覧（並び順）を読み取る
    2. 各問題ファイルを、隔離された箱（vm）の中で実行して、セットのデータを取り出す
    3. 新しい形（本文と正解・解説）に変換する（変換の中身は lib/legacy-convert.ts）
    4. 変換したデータを zod のスキーマで確かめる
    5. content/questions/body/・key/ に1問1ファイルで書き出し、対応表 legacy-map.json も作る

  安全のため：
    content/questions/body/ にすでに問題があるときは、何も書かずに止まります。
    M8 で付けた分類（subCategory）などを、取り込み直しで消してしまわないためです。
    どうしても取り込み直すときは、body/・key/・legacy-map.json を自分で消してから実行します。

  このスクリプトは、以前の scripts/convert-legacy.mjs（セットごとに JSON にしていたもの）を
  置き換えるものです。
*/

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm"; // 別のプログラムを、隔離された環境で実行するための機能

import { questionBodySchema, questionKeySchema } from "../shared/types/question-schema";
import {
  BODY_DIR,
  KEY_DIR,
  LEGACY_MAP_FILE,
  listJsonNames,
  writeJson,
} from "./lib/content-files";
import { convertLegacySets, type LegacySet } from "./lib/legacy-convert";

// ----------------------------------------------------------------
// 既存ファイルの読み取り
// ----------------------------------------------------------------

/**
 * 既存の JavaScript ファイルを、隔離された箱（コンテキスト）の中で実行する。
 *
 * vm を使う理由：
 *   問題ファイルをそのまま import して実行すると、このスクリプトの変数や
 *   Node.js の機能（ファイルの削除など）に手が届いてしまいます。
 *   vm の箱の中には、こちらが渡したもの（globals）しか置かれないので、より安全です。
 *   （ただし vm は「完全な防御」ではありません。信頼できる自分のリポジトリのファイルだけに使います）
 *
 * @param file 実行するファイルのパス
 * @param globals 箱の中に置いておく変数（例：CBT、window）
 */
function runInBox(file: string, globals: Record<string, unknown>): void {
  const context = vm.createContext(globals);
  vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
}

/**
 * data/sets.js を実行して、問題ファイル名の一覧を取り出す。
 * sets.js は「window.SET_FILES = [...]」と書かれているので、window という空の箱を用意しておく。
 */
function readSetFileNames(dataDir: string): string[] {
  const window: { SET_FILES?: unknown } = {};
  runInBox(path.join(dataDir, "sets.js"), { window });
  const files = window.SET_FILES;
  if (!Array.isArray(files) || !files.every((f) => typeof f === "string")) {
    throw new Error("sets.js から SET_FILES（問題ファイルの一覧）を読み取れませんでした");
  }
  return files;
}

/**
 * 問題ファイル1つを実行して、CBT.addSet(...) に渡されたセットを取り出す。
 * 1つのファイルには1セットだけ入っている前提なので、それ以外ならエラーにする。
 */
function readLegacySet(file: string): LegacySet {
  const sets: unknown[] = [];
  runInBox(file, {
    CBT: {
      addSet(set: unknown) {
        sets.push(set);
      },
    },
  });
  if (sets.length !== 1) {
    throw new Error(`${file}：セットが ${sets.length} 個あります（1個のはず）`);
  }
  /*
    「as LegacySet」は、TypeScript に「この値は LegacySet 型として扱って」と伝える書き方（型アサーション）です。
    中身を確かめてはくれないので、変換したあとに zod のスキーマで必ず確かめます（下の main）。
  */
  return sets[0] as LegacySet;
}

// ----------------------------------------------------------------
// 本体
// ----------------------------------------------------------------

function main(): void {
  // process.argv[2] は、コマンドで指定された最初の引数（既存リポジトリの data フォルダ）
  const dataDir = process.argv[2];
  if (!dataDir) {
    console.error("使い方: npm run content:import-legacy -- <2026_ymg_fe の data フォルダ>");
    process.exit(1);
  }

  // すでに問題があれば、上書きせずに止まる（ファイルの先頭のコメントを参照）
  if (listJsonNames(BODY_DIR).length > 0) {
    console.error(`${BODY_DIR} にすでに問題があるため、取り込みを中止しました。`);
    console.error("取り込み直す場合は、body/・key/・legacy-map.json を消してから実行してください。");
    process.exit(1);
  }

  // 1〜2. sets.js の順に、問題ファイルを読み取る
  const sets = readSetFileNames(dataDir).map((name) => readLegacySet(path.join(dataDir, name)));

  // 3. 新しい形に変換する
  const { bodies, keys, map } = convertLegacySets(sets);

  // 4. 書き出す前に、全問をスキーマで確かめる。1問でも合わなければ、何も書かずに止まる
  const problems: string[] = [];
  for (const body of bodies) {
    const r = questionBodySchema.safeParse(body);
    if (!r.success) problems.push(`${body.id}（本文）: ${r.error.message}`);
  }
  for (const key of keys) {
    const r = questionKeySchema.safeParse(key);
    if (!r.success) problems.push(`${key.id}（正解・解説）: ${r.error.message}`);
  }
  if (problems.length > 0) {
    console.error("形式が合わない問題があったため、取り込みを中止しました。");
    for (const p of problems) console.error(p);
    process.exit(1);
  }

  // 5. 1問1ファイルで書き出す
  for (const body of bodies) writeJson(path.join(BODY_DIR, `${body.id}.json`), body);
  for (const key of keys) writeJson(path.join(KEY_DIR, `${key.id}.json`), key);
  writeJson(LEGACY_MAP_FILE, map);

  const count = (c: string) => bodies.filter((b) => b.category === c).length;
  console.log(
    `${sets.length} セット・${bodies.length} 問を取り込みました` +
      `（アルゴリズム ${count("algorithm")} 問、セキュリティ ${count("security")} 問）。`,
  );
}

main();
