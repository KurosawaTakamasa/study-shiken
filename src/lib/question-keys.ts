/*
  ================================================================
  正解・解説（content/questions/key/）を読み込む関数
  ================================================================
  正解・解説は、ブラウザに先に送ってはいけないデータです（CLAUDE.md の「絶対に守るルール」1）。
  そのため、この関数を使ってよい場所を限っています。
    - 開発用のプレビュー画面（/preview。本番では 404 になる）
    - M1 の採点（Server Action。提出を受け取ったあと、サーバー側で使う）
  M2 以降、本番の採点は Lambda が DynamoDB から読むので、この関数は使わなくなります。

  import "server-only" があるので、ブラウザ側の部品から読み込むとビルドがエラーになります。
*/
import "server-only";

import fs from "node:fs";
import path from "node:path";

import { QUESTION_ID_PATTERN, questionKeySchema } from "../../shared/types/question-schema";
import type { QuestionKey } from "@/types/question";

/** 正解・解説のフォルダ */
const KEY_DIR = path.join(process.cwd(), "content", "questions", "key");

/**
 * 正解・解説を1問読み込む。
 *
 * @param id 問題ID（例：alg-0001）
 * @returns 正解・解説。その問題がなければ undefined
 */
export function getQuestionKey(id: string): QuestionKey | undefined {
  // ID の形を確かめてからファイル名に使う（フォルダの外を読まれないように）
  if (!QUESTION_ID_PATTERN.test(id)) return undefined;
  const file = path.join(KEY_DIR, `${id}.json`);
  if (!fs.existsSync(file)) return undefined;
  return questionKeySchema.parse(JSON.parse(fs.readFileSync(file, "utf8")));
}
