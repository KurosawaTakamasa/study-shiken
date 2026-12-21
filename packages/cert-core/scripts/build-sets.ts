/*
  ================================================================
  回（セット）を組み、Lambda に同梱する問題のファイルを作るスクリプト（AWS 認定 CLF・SAA・AIB。AWS-6 の土台）
  ================================================================
  使い方（リポジトリのいちばん上で）：
    npm run sets:build -w @study-shiken/cert-core -- --exam clf            … 回を組んで、2つのファイルを書く
    npm run sets:build -w @study-shiken/cert-core -- --exam clf --check    … 書かずに、2つのファイルが今の問題と合っているかだけ確かめる
  AIB（2026-12-03）は、出してよい問題（reviewed）がまだないので、回が0の「空のファイル」ができます（エラーにはしない）。
  そのままでもサイトはビルドでき、回の一覧が空になるだけです。問題が reviewed になったら、もう一度動かして作り直します。
  情報処理安全確保支援士（--exam sc。2026-12-05）も同じです。問題のファイルは apps/sc/content の sc-content の形で、
  科目A-2 の問題だけを使います（scripts/question-files.ts・src/sc-format.ts）。
  ほかの指定（問題の置き場所が決まるまでの、差し替え用）：
    --content <フォルダ>   問題のフォルダ（既定は apps/<試験>/content。scripts/question-files.ts）
    --pool-out <ファイル>  Lambda に同梱するファイル（既定は apps/api/src/content/<試験>-pool.json）

  作るファイルの中身と決まりは src/build-files.ts の説明を見てください。
  apps/clf・apps/saa ができたら、それぞれの package.json に「content:build-sets」として、このスクリプトを呼ぶ近道を足す予定です
  （AWS AI の apps/aif の npm run content:build-sets と同じ使い方にするため）。
*/

import fs from "node:fs";
import path from "node:path";

import { buildSetFiles, type BuildResult } from "../src/build-files";
import { getExamSpec, parseExamId, type ExamSpec } from "../src/exam-spec";
import { defaultPaths, readQuestionFiles, setsFileOf } from "./question-files";

/** スクリプトに渡す指定 */
export type RunOptions = {
  spec: ExamSpec;
  contentDir: string;
  poolFile: string;
  check: boolean; // true なら書かずに確かめるだけ
};

/** 実行の結果（ok が false なら、コマンドは失敗で終える） */
export type RunResult = { ok: boolean; message: string; built?: BuildResult };

/**
 * 回を組み、ファイルを書く（または確かめる）。コマンドの本体。テストから呼べるように、終了はせずに結果を返す。
 *
 * @param options 試験・場所・確かめるだけか
 * @returns 成功したか、と出す文
 */
export function runBuild(options: RunOptions): RunResult {
  const { spec, contentDir, poolFile, check } = options;
  if (!fs.existsSync(path.join(contentDir, "questions"))) {
    return { ok: false, message: `問題のフォルダがありません：${path.join(contentDir, "questions")}（--content で場所を指定できます）` };
  }
  const built = buildSetFiles(spec, readQuestionFiles(spec, contentDir));
  if (built.errors.length > 0) {
    return { ok: false, message: "回に問題があります：\n" + built.errors.map((e) => `  - ${e}`).join("\n"), built };
  }
  const setsFile = setsFileOf(contentDir);
  const tail = `（出してよい問題 ${built.usableCount}問。${built.summary}）`;
  if (check) {
    const same = (file: string, text: string) => fs.existsSync(file) && fs.readFileSync(file, "utf8") === text;
    if (!same(setsFile, built.setsJson) || !same(poolFile, built.poolJson)) {
      return { ok: false, message: `sets.json か ${path.basename(poolFile)} が、今の問題と合っていません。--check を外して作り直してください。`, built };
    }
    return { ok: true, message: `回のファイルは最新です${tail}`, built };
  }
  fs.mkdirSync(path.dirname(setsFile), { recursive: true });
  fs.mkdirSync(path.dirname(poolFile), { recursive: true });
  fs.writeFileSync(setsFile, built.setsJson);
  fs.writeFileSync(poolFile, built.poolJson);
  return { ok: true, message: `書きました${tail}`, built };
}

/**
 * コマンドの引数を読む。
 *
 * @param argv コマンドの引数（process.argv の3つめから）
 * @returns 指定。読めなければ、理由の文
 */
export function parseArgs(argv: readonly string[]): RunOptions | string {
  const value = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const exam = parseExamId(value("--exam"));
  if (!exam) return "--exam clf・saa・aib・sc・gk・pyj・dva のどれかを指定してください";
  const spec = getExamSpec(exam);
  const defaults = defaultPaths(spec);
  const content = value("--content");
  const pool = value("--pool-out");
  return {
    spec,
    contentDir: content ? path.resolve(content) : defaults.contentDir,
    poolFile: pool ? path.resolve(pool) : defaults.poolFile,
    check: argv.includes("--check"),
  };
}

/** コマンドとして動かしたときの処理 */
function main() {
  const options = parseArgs(process.argv.slice(2));
  if (typeof options === "string") {
    console.error(options);
    process.exit(1);
  }
  const result = runBuild(options);
  (result.ok ? console.log : console.error)(result.message);
  if (!result.ok) process.exit(1);
}

// tsx で直接動かしたときだけ main を動かす（テストから runBuild だけを読み込めるようにするため）
if (import.meta.url === `file://${process.argv[1]}`) main();
