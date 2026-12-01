/*
  ================================================================
  AWS 認定（CLF・SAA）の問題ファイルの置き場所と読み込み（スクリプト用）
  ================================================================
  問題は試験ごとのアプリのフォルダの下に置きます（docs/spec/13-aws-clf-saa.md 5-1）。

    apps/clf/content/questions/body/clf-0001.json   … 問題文（ブラウザに送ってよい）
    apps/clf/content/questions/key/clf-0001.json    … 正解・解説・事実の確認（サーバーだけが読む）
    apps/clf/content/batches/clf-b01.json           … 10問ずつのバッチ（{ name, questionIds }）
    apps/clf/content/verify/clf-b01/                … 検証の担当が解いた答え（answers.json）と照合の結果（report.md）
    （SAA は apps/saa/… に同じ形で置く）

  アプリの画面（apps/clf・apps/saa）は別の作業で作ります。問題のフォルダを先に置いておくと、
  画面を作るときに、AWS AI（apps/aif/content/questions）と同じ場所から読めます。

  Node.js のファイルの読み書き（fs）を使うので、スクリプトとテストだけが使います（画面・Lambda からは使わない）。
*/
import fs from "node:fs";
import path from "node:path";

import type { ExamId } from "@study-shiken/cert-core/exam-spec";

/** リポジトリのいちばん上のフォルダ（このファイルは packages/cert-content/src にある） */
export const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..", "..");

/** 試験ごとのフォルダの場所 */
export function contentPaths(exam: ExamId) {
  const root = path.join(REPO_ROOT, "apps", exam, "content");
  return {
    root,
    body: path.join(root, "questions", "body"),
    key: path.join(root, "questions", "key"),
    batches: path.join(root, "batches"),
    verify: path.join(root, "verify"),
  };
}

/** 読み込んだ問題1問（読めなかったときは error に理由が入る） */
export type LoadedQuestion = { id: string; body?: unknown; key?: unknown; error?: string };

/**
 * JSON のファイルを読む。
 *
 * @param file ファイルの場所
 * @returns 中身。ファイルがない・JSON として読めないときは、理由の文を投げる
 */
export function readJson(file: string): unknown {
  if (!fs.existsSync(file)) throw new Error(`${path.basename(file)} がありません`);
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`${path.basename(file)} を JSON として読めません（${(e as Error).message}）`);
  }
}

/**
 * 試験の問題をすべて読む（body のファイルの名前の順）。key だけあって body がないものも、エラーとして並べる。
 *
 * @param exam 試験の ID
 * @returns 問題の並び
 */
export function loadQuestions(exam: ExamId): LoadedQuestion[] {
  const p = contentPaths(exam);
  const idOf = (f: string) => f.replace(/\.json$/, "");
  const list = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map(idOf) : []);
  const ids = [...new Set([...list(p.body), ...list(p.key)])].sort();
  return ids.map((id) => {
    try {
      return { id, body: readJson(path.join(p.body, `${id}.json`)), key: readJson(path.join(p.key, `${id}.json`)) };
    } catch (e) {
      return { id, error: (e as Error).message };
    }
  });
}

/** バッチのファイルの中身 */
export type Batch = { name: string; questionIds: string[] };

/**
 * バッチのファイルを読む。
 *
 * @param exam 試験の ID
 * @param name バッチの名前（clf-b01 など）
 * @returns バッチ
 */
export function loadBatch(exam: ExamId, name: string): Batch {
  const batch = readJson(path.join(contentPaths(exam).batches, `${name}.json`)) as Batch;
  if (batch.name !== name || !Array.isArray(batch.questionIds)) throw new Error(`${name}.json の形が違います（{ name, questionIds }）`);
  return batch;
}
