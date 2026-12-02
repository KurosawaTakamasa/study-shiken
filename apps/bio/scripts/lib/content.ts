/*
  ================================================================
  問題のファイルを読む（スクリプト用。content:check と content:build-sets が使う）
  ================================================================
  content/questions/body/ と key/ の JSON を、ID の順にすべて読みます。
  画面のサーバー側の読み込み（src/lib/questions.server.ts）とは別にしているのは、
  スクリプトは「全部の問題」を読み、画面は「回に入っている問題」だけを読むからです。

  コマンドは apps/bio で実行する決まりなので、場所は process.cwd()（＝ apps/bio）から数えます。
*/
import fs from "node:fs";
import path from "node:path";

import type { QuestionBody, QuestionKey } from "@study-shiken/bio-core/types";

export const CONTENT_DIR = path.join(process.cwd(), "content");
export const BODY_DIR = path.join(CONTENT_DIR, "questions", "body");
export const KEY_DIR = path.join(CONTENT_DIR, "questions", "key");
export const SETS_FILE = path.join(CONTENT_DIR, "sets", "sets.json");
/*
  すべての問題の問題文（body）と正解・解説（key）を1つにまとめたファイル（content:build-sets が sets.json と一緒に作る）。
  画面のサーバー（src/lib/questions.server.ts）は、このファイルを import でプログラムに取り込んで使います。
  Cloudflare Workers にはディスクがなく、動いている最中に1問ずつのファイルを読めないためです（2026-12-02）。
*/
export const POOL_FILE = path.join(CONTENT_DIR, "sets", "pool.json");

/** まとめたファイル（POOL_FILE）の形。問題の ID → その問題の body と key */
export type PoolFile = { questions: Record<string, { body: QuestionBody; key: QuestionKey }> };
export const PUBLIC_DIR = path.join(process.cwd(), "public");

/** 1問分のファイル（読めなかったときは error に理由） */
export type LoadedQuestion = { id: string; body?: QuestionBody; key?: QuestionKey; error?: string };

/**
 * フォルダの中の JSON のファイル名（拡張子なし）を並べる。
 *
 * @param dir フォルダ
 */
function jsonNames(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}

/**
 * JSON のファイルを読む。
 *
 * @param file ファイルの場所
 * @returns 中身。読めなければ、理由を投げる
 */
function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

/**
 * すべての問題を読む（body と key の片方しかない問題も、エラーとして並べる）。
 *
 * @returns ID の順の問題の並び
 */
export function loadAllQuestions(): LoadedQuestion[] {
  const ids = [...new Set([...jsonNames(BODY_DIR), ...jsonNames(KEY_DIR)])].sort();
  return ids.map((id) => {
    const bodyFile = path.join(BODY_DIR, `${id}.json`);
    const keyFile = path.join(KEY_DIR, `${id}.json`);
    if (!fs.existsSync(bodyFile)) return { id, error: "body のファイルがありません（key だけあります）" };
    if (!fs.existsSync(keyFile)) return { id, error: "key のファイルがありません（body だけあります）" };
    try {
      return { id, body: readJson<QuestionBody>(bodyFile), key: readJson<QuestionKey>(keyFile) };
    } catch (e) {
      return { id, error: `JSON として読めません：${e instanceof Error ? e.message : String(e)}` };
    }
  });
}

/**
 * PNG の画像の幅と高さを、ファイルの先頭から読む（画像を扱う道具を足さずに済むように）。
 * PNG は、先頭の8バイトの印のあとに IHDR という区切りがあり、16〜23バイトめに幅と高さが入っている決まりです。
 *
 * @param file 画像のファイル
 * @returns 幅と高さ。PNG でなければ null
 */
export function pngSize(file: string): { width: number; height: number } | null {
  const buf = fs.readFileSync(file);
  const signature = "89504e470d0a1a0a";
  if (buf.length < 24 || buf.subarray(0, 8).toString("hex") !== signature) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
