/*
  ================================================================
  SNS の配信専用の問題を、1問だけ確かめる（npm run sns:check -- sns-0009 sns-0010）
  ================================================================
  問題を作る担当が、自分の作った問題だけを確かめるためのコマンドです。
  `npm run content:check` は全部の問題を調べるので、何人かが同時に作っている途中だと、
  ほかの人の書きかけのファイルでエラーになります。こちらは、指定した問題だけを調べます。

  確かめること：
    - 本文（content/sns/body/<ID>.json）と正解・解説（key/<ID>.json）が、決まった形（スキーマ）か
    - 1問ずつの中身（選択肢の数、正解が選択肢の範囲か、全部の選択肢に解説があるか など。scripts/lib/content-rules.ts）
    - 投稿の画像1枚に収まる長さか（shared/sns.ts の snsImageProblems）
    - 投稿の文（content/sns/post/<ID>.json の hook と altText）があれば、その長さ

  エラーが1つでもあれば、終了コード 1 で終わります。
*/

import fs from "node:fs";
import path from "node:path";

import { snsImageProblems, xTextLength, X_ALT_TEXT_MAX } from "../shared/sns";

import { SNS_BODY_DIR, SNS_DIR, SNS_KEY_DIR, readJson } from "./lib/content-files";
import { checkPool, type LoadedFile } from "./lib/content-rules";

/** 投稿の本文の1行目（hook）の長さの上限（X の数え方。日本語は1文字で 2）。残りは、分野・ハッシュタグ・リンクに使う */
const HOOK_MAX = 120;

/** ファイルを読む。なければ・JSON として読めなければ、エラーの文を足して undefined を返す */
function load(file: string, errors: string[]): unknown {
  if (!fs.existsSync(file)) {
    errors.push(`${path.relative(process.cwd(), file)} がありません`);
    return undefined;
  }
  try {
    return readJson(file);
  } catch (e) {
    errors.push(`${path.relative(process.cwd(), file)}：JSON として読めません（${(e as Error).message}）`);
    return undefined;
  }
}

const ids = process.argv.slice(2);
if (ids.length === 0) {
  console.error("使い方: npm run sns:check -- <問題ID> [<問題ID> ...]");
  process.exit(1);
}

let failed = false;
for (const id of ids) {
  const errors: string[] = [];
  const bodyData = load(path.join(SNS_BODY_DIR, `${id}.json`), errors);
  const keyData = load(path.join(SNS_KEY_DIR, `${id}.json`), errors);

  if (bodyData !== undefined && keyData !== undefined) {
    const bodyFiles: LoadedFile[] = [{ name: id, data: bodyData }];
    const keyFiles: LoadedFile[] = [{ name: id, data: keyData }];
    const result = checkPool(bodyFiles, keyFiles, "sns");
    errors.push(...result.errors);
    for (const body of result.bodies) errors.push(...snsImageProblems(body));
  }

  // 投稿の文（あれば）
  const postFile = path.join(SNS_DIR, "post", `${id}.json`);
  if (fs.existsSync(postFile)) {
    const post = load(postFile, errors) as { hook?: unknown; altText?: unknown } | undefined;
    if (post) {
      if (typeof post.hook !== "string" || post.hook.trim() === "") errors.push("post：hook（投稿の1行目）がありません");
      else if (xTextLength(post.hook) > HOOK_MAX) errors.push(`post：hook が長すぎます（${xTextLength(post.hook)}。上限 ${HOOK_MAX}）`);
      if (typeof post.altText !== "string" || post.altText.trim() === "") errors.push("post：altText（画像の説明）がありません");
      else if (post.altText.length > X_ALT_TEXT_MAX - 40) errors.push(`post：altText が長すぎます（${post.altText.length} 文字）`);
    }
  }

  if (errors.length > 0) {
    failed = true;
    console.error(`${id}：エラー ${errors.length} 件`);
    for (const e of errors) console.error(`  - ${e}`);
  } else {
    console.log(`${id}：エラーなし`);
  }
}
process.exit(failed ? 1 : 0);
