/*
  ================================================================
  SNS の配信専用の問題を、1つのファイルにまとめる（npm run sns:build）
  ================================================================
  content/sns/body/ と key/ には、問題を1問1ファイルで置いています（作る・直す・差分を見るのが楽なため）。
  いっぽう、アプリと Lambda は、動いているときにフォルダの中を読めません（content/ フォルダは置かれないため）。
  そこで、このスクリプトで全部の問題を2つのファイルにまとめ、それをプログラムに import で取り込みます。

    content/sns/bodies.generated.json … 本文の配列（shared/sns-bodies.ts が読む。ブラウザに送ってよい）
    content/sns/keys.generated.json   … 正解・解説の配列（src/lib/sns-keys.ts が読む。サーバー側だけ）

  本文と正解を別のファイルに分けているのは、本文だけが必要なところ（Lambda・問題ページ）に、
  正解が一緒に取り込まれないようにするためです（CLAUDE.md「絶対に守るルール」1）。

  問題を足した・直したら、このスクリプトを実行し直します。忘れると、shared/sns.test.ts
  （フォルダの中身と、まとめたファイルを比べるテスト）が失敗して気づけます。
  「〜.generated.json」は、このスクリプトが作るファイルです。手では書き換えません。
*/

import path from "node:path";

import { snsQuestionBodySchema, snsQuestionKeySchema } from "../shared/types/question-schema";

import { SNS_BODY_DIR, SNS_DIR, SNS_KEY_DIR, listJsonNames, readJson, writeJson } from "./lib/content-files";

/** フォルダの中の問題を ID 順に読み、スキーマで形を確かめて、配列にして返す */
function loadAll<T>(dir: string, parse: (data: unknown) => T): T[] {
  return listJsonNames(dir).map((name) => parse(readJson(path.join(dir, `${name}.json`))));
}

const bodies = loadAll(SNS_BODY_DIR, (data) => snsQuestionBodySchema.parse(data));
const keys = loadAll(SNS_KEY_DIR, (data) => snsQuestionKeySchema.parse(data));

writeJson(path.join(SNS_DIR, "bodies.generated.json"), bodies);
writeJson(path.join(SNS_DIR, "keys.generated.json"), keys);
console.log(`まとめました：本文 ${bodies.length} 問、正解・解説 ${keys.length} 問`);
