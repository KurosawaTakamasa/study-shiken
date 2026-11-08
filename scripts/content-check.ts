/*
  ================================================================
  問題プールの形式チェック（npm run content:check）
  ================================================================
  content/questions/body/ と key/ のすべてのファイルを読み込み、形式の誤りを探します。
  最後に、分野・難易度ごとの問題数の表を表示します。
  チェックの中身は lib/content-rules.ts にあります。

  エラーが1つでもあれば、終了コード 1（失敗）で終わります。
  終了コード＝プログラムが終わるときに返す数字で、0 が成功、それ以外が失敗の意味です。
  CI（自動テストのしくみ）やほかのスクリプトが「チェックが通ったか」を判断するのに使います。
*/

import path from "node:path";

import { BODY_DIR, KEY_DIR, listJsonNames, readJson } from "./lib/content-files";
import { buildSummary, checkPool, type LoadedFile } from "./lib/content-rules";

/** フォルダの中の JSON ファイルをすべて読み込む。JSON として読めないファイルはエラーに入れる */
function loadDir(dir: string, label: string, errors: string[]): LoadedFile[] {
  const files: LoadedFile[] = [];
  for (const name of listJsonNames(dir)) {
    try {
      files.push({ name, data: readJson(path.join(dir, `${name}.json`)) });
    } catch (e) {
      // try / catch ＝ 中でエラーが起きても止まらずに、catch の中の処理に進むしくみ
      errors.push(`${label}/${name}.json：JSON として読めません（${(e as Error).message}）`);
    }
  }
  return files;
}

function main(): void {
  const readErrors: string[] = [];
  const bodyFiles = loadDir(BODY_DIR, "body", readErrors);
  const keyFiles = loadDir(KEY_DIR, "key", readErrors);

  const result = checkPool(bodyFiles, keyFiles);
  const errors = [...readErrors, ...result.errors];

  for (const line of buildSummary(result.bodies)) console.log(line);
  console.log("");

  /*
    警告は件数が多くなりやすい（取り込み直後は全問が未分類）ので、
    同じ内容の警告は1行にまとめて件数だけを表示する。
  */
  if (result.warnings.length > 0) {
    const grouped = new Map<string, number>();
    for (const w of result.warnings) {
      const message = w.slice(w.indexOf("：") + 1); // 「alg-0001：」の部分を除いた内容
      grouped.set(message, (grouped.get(message) ?? 0) + 1);
    }
    console.log(`警告 ${result.warnings.length} 件`);
    for (const [message, n] of grouped) console.log(`  - ${message}（${n} 問）`);
  }

  if (errors.length > 0) {
    console.error(`エラー ${errors.length} 件`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(`エラーなし（${bodyFiles.length} 問）`);
}

main();
