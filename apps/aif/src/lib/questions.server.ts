/*
  ================================================================
  問題と回（セット）のファイルを読む（サーバー専用）
  ================================================================
  content/sets/sets.json（回の一覧）と、content/questions/body（問題文）・key（正解・解説）を読みます。
  回の一覧は scripts/build-sets.ts が作ったもので、出してよい問題（reviewed・published）だけで組んであります。

  ■ "server-only"
    先頭の import "server-only" は、このファイルをブラウザ側の部品（"use client"）から読み込むと、
    ビルドがエラーで止まるようにする印です（Next.js が用意しているしくみ）。
    このファイルは正解（key）を読むので、うっかりブラウザに送るコードに混ざると、解く前に正解が見えてしまいます。
    それを、人の注意ではなくビルドで防ぐためです（CLAUDE.md の「絶対に守るルール」1）。

  ■ process.cwd()
    コマンドを実行したフォルダ（apps/aif）。開発サーバーも本番のサーバーも、ここから content/ を探します。

  ■ 2026-11-29（MX-7 後半）の変更
    始めるたびにでたらめに問題を選ぶ形から、決まった回（sets.json）で出す形にしました（開発者の決定）。
    ログインした人の出題・採点は API の Worker（apps/api/src/routes/aif-exam.ts）が、同梱した同じ回の組で行います
    （Cloudflare 移行の CF-5 で、Lambda から移した）。
*/
import "server-only";

import fs from "node:fs";
import path from "node:path";

import type { AifSet } from "@study-shiken/aif-core/sets";
import type { QuestionBody, QuestionKey } from "@study-shiken/aif-core/types";

const CONTENT_DIR = path.join(process.cwd(), "content");
const QUESTIONS_DIR = path.join(CONTENT_DIR, "questions");

/**
 * 回の一覧を読む（模擬試験の番号の順 → 練習の分野・番号の順）。
 *
 * @returns 回の一覧。ファイルがなければ空
 */
export function loadSets(): AifSet[] {
  const file = path.join(CONTENT_DIR, "sets", "sets.json");
  if (!fs.existsSync(file)) return [];
  return (JSON.parse(fs.readFileSync(file, "utf8")) as { sets: AifSet[] }).sets;
}

/**
 * 回を ID で探す（URL や画面から届いた ID は信用せず、一覧の中にあるかで確かめる）。
 *
 * @param id 回の ID
 * @returns 回。なければ null
 */
export function findSet(id: unknown): AifSet | null {
  if (typeof id !== "string") return null;
  return loadSets().find((s) => s.id === id) ?? null;
}

/**
 * 問題 ID の形を確かめる（画面から届いた ID をそのままファイル名に使うと、別のファイルを読まされるおそれがあるため）。
 * ここで読む ID は、回の一覧（sets.json）から取ったものだけだが、念のため形も確かめる。
 */
function assertId(id: string) {
  if (!/^aif-\d{4}$/.test(id)) throw new Error("問題の ID の形が正しくありません。");
}

/**
 * 1問の問題文を読む。
 *
 * @param id 問題の ID（aif-0001 の形）
 */
export function loadBody(id: string): QuestionBody {
  assertId(id);
  return JSON.parse(fs.readFileSync(path.join(QUESTIONS_DIR, "body", `${id}.json`), "utf8")) as QuestionBody;
}

/**
 * 1問の正解・解説を読む。
 *
 * @param id 問題の ID（aif-0001 の形）
 */
export function loadKey(id: string): QuestionKey {
  assertId(id);
  return JSON.parse(fs.readFileSync(path.join(QUESTIONS_DIR, "key", `${id}.json`), "utf8")) as QuestionKey;
}
