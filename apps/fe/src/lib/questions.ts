/*
  ================================================================
  問題本文（content/questions/body/）を読み込む関数
  ================================================================
  画面（サーバーコンポーネント）から、問題本文を読むときに使います。
  正解・解説（key/）は、このファイルでは読みません（読むのは question-keys.ts）。
  「本文を読む関数」と「正解を読む関数」をファイルごと分けておくと、
  本文だけが必要な画面で、うっかり正解まで読んでしまう事故を防ぎやすくなります。

  import "server-only" について：
    このファイルはサーバー側でだけ動かす前提です（ファイルを直接読むため）。
    この1行があると、ブラウザ側の部品（"use client"）から読み込もうとしたときに、
    ビルドがエラーで止まって教えてくれます。

  ファイルを同期的に読む（readFileSync）理由：
    Next.js 16 の Cache Components では、readFileSync で読んだデータは
    「いつ読んでも同じ値」とみなされ、ビルド時に作る HTML にそのまま含められます。
    （await で読むと「リクエストごとに変わるかもしれないデータ」として扱われ、
    "use cache" か <Suspense> が必要になります。）
    問題データは利用者によって変わらないので、ここでは readFileSync で十分です。

  M2 以降、本番では DynamoDB（Lambda 経由）から読むように置き換えます。

  ■ 今これを使うのは、開発用のプレビュー画面（/preview）だけ（Cloudflare 移行の CF-8。2026-12-02）
    画面のサーバーが動く Cloudflare Workers には、ディスク（ファイルを置いておく場所）がありません。
    ここの fs の読み込みは、ディスクのある手元の開発サーバー（next dev）でしか動きません。
    /preview は本番のビルド（Workers に載せるもの）では、ファイルを読む前に 404 にするので、Workers では呼ばれません。
    セットの「分野と難易度」の表は、問題本文を読まずに、取り込んだ分類の一覧で作ります（src/lib/sets.ts）。
    ほかの画面で問題本文が要るようになったら、ここを使わずに、取り込む形か API から読む形にしてください。
*/
import "server-only";

import fs from "node:fs";
import path from "node:path";

import { QUESTION_ID_PATTERN, questionBodySchema } from "../../shared/types/question-schema";
import type { QuestionBody } from "@/types/question";

/** 問題本文のフォルダ（リポジトリの直下から見た場所） */
const BODY_DIR = path.join(process.cwd(), "content", "questions", "body");

/**
 * すべての問題本文を、問題ID順に読み込む。
 * 読み込んだデータは zod のスキーマで確かめ、形が違えばエラーで止める。
 *
 * @returns 問題本文の配列（alg-0001, alg-0002, …, sec-0001, … の順）
 */
export function getAllQuestionBodies(): QuestionBody[] {
  return fs
    .readdirSync(BODY_DIR)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => readBody(path.join(BODY_DIR, name)));
}

/**
 * 問題本文を1問読み込む。
 *
 * @param id 問題ID（例：alg-0001）
 * @returns 問題本文。その問題がなければ undefined
 */
export function getQuestionBody(id: string): QuestionBody | undefined {
  /*
    id をそのままファイル名に使う前に、形（alg-0001 など）を確かめます。
    確かめないと、"../key/alg-0001" のような値を渡されたときに、
    本文のフォルダの外（正解のフォルダなど）を読めてしまうおそれがあるからです。
  */
  if (!QUESTION_ID_PATTERN.test(id)) return undefined;
  const file = path.join(BODY_DIR, `${id}.json`);
  return fs.existsSync(file) ? readBody(file) : undefined;
}

/** ファイルを読み、スキーマで確かめてから返す */
function readBody(file: string): QuestionBody {
  return questionBodySchema.parse(JSON.parse(fs.readFileSync(file, "utf8")));
}
