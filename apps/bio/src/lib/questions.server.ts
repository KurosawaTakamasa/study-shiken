/*
  ================================================================
  問題と回（セット）のファイルを読む（サーバー専用）
  ================================================================
  content/sets/sets.json（回の一覧）と、content/questions/body（問題文）・key（正解・解説）を読みます。
  回の一覧は scripts/build-sets.ts が作ったものです。

  ■ "server-only"
    先頭の import "server-only" は、このファイルをブラウザ側の部品（"use client"）から読み込むと、
    ビルドがエラーで止まるようにする印です（Next.js が用意しているしくみ）。
    このファイルは正解（key）を読むので、うっかりブラウザに送るコードに混ざると、解く前に正解が見えてしまいます。
    それを、人の注意ではなくビルドで防ぐためです（CLAUDE.md の「絶対に守るルール」1）。

  ■ 見本の回
    公開のスイッチ（src/lib/brand.ts の INDEXABLE）が入っていると、下書きを含む見本の回は一覧にも出さず、
    ID を直接指定しても見つからない（findSet が null を返す）ようにします。

  ■ process.cwd()
    コマンドを実行したフォルダ（apps/bio）。開発サーバーも本番のサーバーも、ここから content/ を探します。
*/
import "server-only";

import fs from "node:fs";
import path from "node:path";

import type { FieldId } from "@study-shiken/bio-core/fields";
import { isPublishable, visibleSets, type BioSet } from "@study-shiken/bio-core/sets";
import type { QuestionBody, QuestionKey } from "@study-shiken/bio-core/types";
import type { CatalogItem } from "@study-shiken/single-core/stats";

import { INDEXABLE } from "@/lib/brand";

const CONTENT_DIR = path.join(process.cwd(), "content");
const QUESTIONS_DIR = path.join(CONTENT_DIR, "questions");

/**
 * 画面に出してよい回の一覧を読む（模擬試験 → 章別の練習の順）。
 *
 * @returns 回の一覧。ファイルがなければ空
 */
export function loadSets(): BioSet[] {
  const file = path.join(CONTENT_DIR, "sets", "sets.json");
  if (!fs.existsSync(file)) return [];
  const sets = (JSON.parse(fs.readFileSync(file, "utf8")) as { sets: BioSet[] }).sets;
  return visibleSets(sets, INDEXABLE);
}

/**
 * 回を ID で探す（URL や画面から届いた ID は信用せず、一覧の中にあるかで確かめる）。
 *
 * @param id 回の ID
 * @returns 回。なければ null
 */
export function findSet(id: unknown): BioSet | null {
  if (typeof id !== "string") return null;
  return loadSets().find((s) => s.id === id) ?? null;
}

/**
 * 問題 ID の形を確かめる（画面から届いた ID をそのままファイル名に使うと、別のファイルを読まされるおそれがあるため）。
 * ここで読む ID は、回の一覧（sets.json）から取ったものだけだが、念のため形も確かめる。
 */
function assertId(id: string) {
  if (!/^bio-\d{4}$/.test(id)) throw new Error("問題の ID の形が正しくありません。");
}

/**
 * 1問の問題文を読む。
 *
 * @param id 問題の ID（bio-0001 の形）
 */
export function loadBody(id: string): QuestionBody {
  assertId(id);
  return JSON.parse(fs.readFileSync(path.join(QUESTIONS_DIR, "body", `${id}.json`), "utf8")) as QuestionBody;
}

/**
 * 1問の正解・解説を読む。
 *
 * @param id 問題の ID（bio-0001 の形）
 */
export function loadKey(id: string): QuestionKey {
  assertId(id);
  return JSON.parse(fs.readFileSync(path.join(QUESTIONS_DIR, "key", `${id}.json`), "utf8")) as QuestionKey;
}

/**
 * 1問ずつのモードで出してよい問題の一覧（ID・分野・テーマ。正解は入らない。2026-11-30）。
 *
 * 出してよいのは、状態が reviewed・published で（sets.ts の isPublishable）、key に出題から外す印（exclude）のない問題だけです
 * （CLAUDE.md の「絶対に守るルール」6）。1問ずつのモードは、公開のスイッチに関係なく、確認の済んだ問題だけを出します。
 * 一覧は、1問ずつの画面（どの問題から出すかを決める）と、記録のページ（テーマ・分野・総数を出す）に渡します。
 * 題には body の topic（テーマ。正解が分かる書き方はしない決まり）を使います。
 *
 * @returns 出してよい問題（ID の順）
 */
export function loadSingleCatalog(): CatalogItem<FieldId>[] {
  const dir = path.join(QUESTIONS_DIR, "body");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^bio-\d{4}\.json$/.test(f))
    .map((f) => loadBody(f.replace(/\.json$/, "")))
    .filter((b) => isPublishable(b.status) && !loadKey(b.id).exclude)
    .map((b) => ({ id: b.id, group: b.field, title: b.topic }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * 1問ずつのモードで出してよい問題か（画面から届いた ID を信用せず、一覧の中にあるかで確かめる）。
 *
 * @param id 届いた値
 * @returns 出してよい問題の ID なら true
 */
export function isSingleQuestion(id: unknown): id is string {
  return typeof id === "string" && loadSingleCatalog().some((c) => c.id === id);
}
