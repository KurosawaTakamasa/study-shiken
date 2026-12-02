/*
  ================================================================
  問題のファイルを読む（スクリプト用。check-content.ts と build-sets.ts で共通）
  ================================================================
  content/questions/body/j1-XXXX.json（問題文）と content/questions/key/j1-XXXX.json（正解・解説）を、ID の順にすべて読みます。
  画面のサーバーが読む src/lib/questions.server.ts とは別にしているのは、こちらは「server-only」の印を付けられない
  （Next.js の外の tsx で動かす）ためです。
*/

import fs from "node:fs";
import path from "node:path";

import type { QuestionBody, QuestionKey } from "@study-shiken/joho1-core/types";

/** apps/joho1 のフォルダ */
export const ROOT = path.join(import.meta.dirname, "..");
/** 問題のフォルダ */
export const QUESTIONS = path.join(ROOT, "content", "questions");
/** 回の一覧のファイル */
export const SETS_FILE = path.join(ROOT, "content", "sets", "sets.json");
/** 回の一覧とすべての問題をまとめたファイル（画面のサーバーが import で取り込む。scripts/build-sets.ts） */
export const POOL_FILE = path.join(ROOT, "content", "pool.json");

/** 1つのフォルダの j1-XXXX.json の名前を、ID の順にすべて返す */
function listFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();
}

/**
 * 問題をすべて読む。
 *
 * @returns body と key の組の並び（ID の順）と、組にならなかったファイルの説明（body だけ・key だけ・名前の形が違う）
 */
export function readQuestions(): { pairs: { body: QuestionBody; key: QuestionKey }[]; errors: string[] } {
  const bodyDir = path.join(QUESTIONS, "body");
  const keyDir = path.join(QUESTIONS, "key");
  const bodies = listFiles(bodyDir);
  const keys = new Set(listFiles(keyDir));
  const errors: string[] = [];
  const pairs: { body: QuestionBody; key: QuestionKey }[] = [];
  for (const f of bodies) {
    if (!/^j1-\d{4}\.json$/.test(f)) {
      errors.push(`body/${f}：ファイル名は j1-0001.json の形にしてください`);
      continue;
    }
    if (!keys.has(f)) {
      errors.push(`body/${f}：同じ名前の key のファイルがありません`);
      continue;
    }
    keys.delete(f);
    try {
      const body = JSON.parse(fs.readFileSync(path.join(bodyDir, f), "utf8")) as QuestionBody;
      const key = JSON.parse(fs.readFileSync(path.join(keyDir, f), "utf8")) as QuestionKey;
      if (body.id !== f.replace(".json", "")) errors.push(`body/${f}：中の id（${body.id}）とファイル名が違います`);
      pairs.push({ body, key });
    } catch (e) {
      errors.push(`${f}：JSON として読めません（${e instanceof Error ? e.message : String(e)}）`);
    }
  }
  for (const f of keys) errors.push(`key/${f}：同じ名前の body のファイルがありません`);
  return { pairs, errors };
}
