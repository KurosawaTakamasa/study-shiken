/*
  ================================================================
  問題のファイルを読む（サーバー専用）
  ================================================================
  content/questions/body（問題文）と key（正解・解説）を読みます。

  ■ "server-only"
    先頭の import "server-only" は、このファイルをブラウザ側の部品（"use client"）から読み込むと、
    ビルドがエラーで止まるようにする印です（Next.js が用意しているしくみ）。
    このファイルは正解（key）を読むので、うっかりブラウザに送るコードに混ざると、解く前に正解が見えてしまいます。
    それを、人の注意ではなくビルドで防ぐためです（CLAUDE.md の「絶対に守るルール」1）。

  ■ process.cwd()
    コマンドを実行したフォルダ（apps/aif）。開発サーバーも本番のサーバーも、ここから content/ を探します。
*/
import "server-only";

import fs from "node:fs";
import path from "node:path";

import { allowDraftFromEnv, isUsable } from "./question-status";
import type { QuestionBody, QuestionKey } from "./types";

const QUESTIONS_DIR = path.join(process.cwd(), "content", "questions");

/**
 * 出してよい問題（状態の決まりに合うもの）の問題文を、すべて読む。
 * 本番では reviewed・published だけ。AIF_ALLOW_DRAFT=1 のときだけ draft も含める（question-status.ts）。
 *
 * @returns 問題文の一覧（ID の順）
 */
export function loadUsableBodies(): QuestionBody[] {
  const dir = path.join(QUESTIONS_DIR, "body");
  if (!fs.existsSync(dir)) return [];
  const allowDraft = allowDraftFromEnv(process.env);
  return fs
    .readdirSync(dir)
    .filter((f) => /^aif-\d{4}\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as QuestionBody)
    .filter((b) => isUsable(b.status, allowDraft));
}

/**
 * 1問の正解・解説を読む。ID は先に loadUsableBodies の中にあることを確かめてから渡すこと
 * （画面から届いた ID をそのままファイル名に使うと、別のファイルを読まされるおそれがあるため。下の形の確認も同じ理由）。
 *
 * @param id 問題の ID（aif-0001 の形）
 * @returns 正解・解説
 */
export function loadKey(id: string): QuestionKey {
  if (!/^aif-\d{4}$/.test(id)) throw new Error("問題の ID の形が正しくありません。");
  return JSON.parse(fs.readFileSync(path.join(QUESTIONS_DIR, "key", `${id}.json`), "utf8")) as QuestionKey;
}
