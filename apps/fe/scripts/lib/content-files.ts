/*
  ================================================================
  問題ファイル（content/questions/）の置き場所と、JSON の読み書き
  ================================================================
  取り込み・形式チェック・レビューの各スクリプトで共通に使います。
  置き場所を1か所で決めておけば、フォルダ名を変えるときにここだけ直せば済みます。
*/

import fs from "node:fs"; //     ファイルの読み書き（Node.js に最初から入っている機能）
import path from "node:path"; // ファイルの場所（パス）の組み立て

/** 問題プールのフォルダ。process.cwd() はコマンドを実行した場所（リポジトリの直下を想定） */
export const QUESTIONS_DIR = path.join(process.cwd(), "content", "questions");

/** 問題本文（QuestionBody）を1問1ファイルで置くフォルダ */
export const BODY_DIR = path.join(QUESTIONS_DIR, "body");

/** 正解・解説（QuestionKey）を1問1ファイルで置くフォルダ */
export const KEY_DIR = path.join(QUESTIONS_DIR, "key");

/** バッチ（問題の作成・検証・レビューの単位）の一覧を置くフォルダ */
export const BATCHES_DIR = path.join(QUESTIONS_DIR, "batches");

/** 模擬試験・練習のセット（scripts/build-sets.ts が作る） */
export const SETS_FILE = path.join(process.cwd(), "content", "sets", "sets.json");

/** 問題の分類（分野・細かい分野・難易度）の一覧（scripts/build-question-summaries.ts が作る。src/lib/sets.ts が読む） */
export const QUESTION_SUMMARIES_FILE = path.join(process.cwd(), "content", "sets", "question-summaries.generated.json");

/** SNS の配信専用の問題（M1.5）。問題プールと同じく、本文と正解・解説を別のフォルダに置く */
export const SNS_DIR = path.join(process.cwd(), "content", "sns");
export const SNS_BODY_DIR = path.join(SNS_DIR, "body");
export const SNS_KEY_DIR = path.join(SNS_DIR, "key");

/** 検証役の結果とプログラム（content/sns/verify/<問題ID>/python.py・python.json） */
export const SNS_VERIFY_DIR = path.join(SNS_DIR, "verify");

/** SNS の配信の予定（どの日に、どの問題を、どんな本文で投稿するか） */
export const SNS_QUEUE_FILE = path.join(SNS_DIR, "queue.json");

/**
 * JSON ファイルを読み込んで、中身を返す。
 * 戻り値の型は unknown（何が入っているか分からない）にしている。
 * 読み込んだデータを信じてそのまま使わず、必ず zod のスキーマで確かめてから使うためである。
 *
 * @param file 読み込むファイルのパス
 * @returns JSON を JavaScript の値に直したもの
 */
export function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/**
 * 値を JSON ファイルに書き出す。フォルダがなければ作る。
 * 字下げは半角スペース2つ、最後に改行を付ける（Git で差分を見やすくするため）。
 *
 * @param file 書き出すファイルのパス
 * @param data 書き出す値
 */
export function writeJson(file: string, data: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

/**
 * フォルダの中の .json ファイルの名前（拡張子なし）を、名前順に返す。
 * フォルダがなければ空の配列を返す。
 *
 * @param dir 調べるフォルダ
 * @returns ファイル名（拡張子なし）の配列。例：["alg-0001", "alg-0002"]
 */
export function listJsonNames(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -".json".length))
    .sort();
}
