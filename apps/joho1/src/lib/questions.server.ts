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

  ■ 見本の回（draft）
    確認の済んでいない問題で組んだ回です（packages/joho1-core/src/sets.ts）。
    公開の前（src/lib/brand.ts の SITE_PUBLIC が false）だけ出し、公開したら出しません（CLAUDE.md の「絶対に守るルール」6）。

  ■ process.cwd()
    コマンドを実行したフォルダ（apps/joho1）。開発サーバーも本番のサーバーも、ここから content/ を探します。
*/
import "server-only";

import fs from "node:fs";
import path from "node:path";

import type { GradableQuestion } from "@study-shiken/joho1-core/grading";
import { setQuestionIds, type Joho1Set } from "@study-shiken/joho1-core/sets";
import type { AreaId } from "@study-shiken/joho1-core/topics";
import { PUBLISHABLE, toPublic, type PublicQuestion, type QuestionBody, type QuestionKey } from "@study-shiken/joho1-core/types";
import type { CatalogItem } from "@study-shiken/single-core/stats";

import { SITE_PUBLIC } from "@/lib/brand";

const CONTENT_DIR = path.join(process.cwd(), "content");
const QUESTIONS_DIR = path.join(CONTENT_DIR, "questions");

/**
 * 回の一覧を読む（ファイルに書いてある順：模擬試験の番号の順 → 論点の練習）。
 *
 * @param includeDraft 見本の回も入れるか（省略時は「公開の前なら入れる」）
 * @returns 回の一覧。ファイルがなければ空
 */
export function loadSets(includeDraft = !SITE_PUBLIC): Joho1Set[] {
  const file = path.join(CONTENT_DIR, "sets", "sets.json");
  if (!fs.existsSync(file)) return [];
  const sets = (JSON.parse(fs.readFileSync(file, "utf8")) as { sets: Joho1Set[] }).sets;
  return includeDraft ? sets : sets.filter((s) => !s.draft);
}

/**
 * 回を ID で探す（URL や画面から届いた ID は信用せず、一覧の中にあるかで確かめる）。
 *
 * @param id 回の ID
 * @returns 回。なければ null
 */
export function findSet(id: unknown): Joho1Set | null {
  if (typeof id !== "string") return null;
  return loadSets().find((s) => s.id === id) ?? null;
}

/**
 * 問題 ID の形を確かめる（ID をそのままファイル名に使うので、別のファイルを読まされないように）。
 * ここで読む ID は、回の一覧（sets.json）から取ったものだけだが、念のため形も確かめる。
 */
function assertId(id: string) {
  if (!/^j1-\d{4}$/.test(id)) throw new Error("問題の ID の形が正しくありません。");
}

/**
 * 1問の問題文を読む。
 *
 * @param id 問題の ID（j1-0001 の形）
 */
export function loadBody(id: string): QuestionBody {
  assertId(id);
  return JSON.parse(fs.readFileSync(path.join(QUESTIONS_DIR, "body", `${id}.json`), "utf8")) as QuestionBody;
}

/**
 * 1問の正解・解説を読む。
 *
 * @param id 問題の ID（j1-0001 の形）
 */
export function loadKey(id: string): QuestionKey {
  assertId(id);
  return JSON.parse(fs.readFileSync(path.join(QUESTIONS_DIR, "key", `${id}.json`), "utf8")) as QuestionKey;
}

/**
 * 回の問題文を、画面に送る形で読む（正解・解説は入らない）。
 *
 * @param set 回
 * @returns 問題文の並び（回の区切りの順）
 */
export function loadPublicQuestions(set: Joho1Set): PublicQuestion[] {
  return setQuestionIds(set).map((id) => toPublic(loadBody(id)));
}

/**
 * 回の問題を、採点に使う形で読む（正解・解説が入る。サーバーの中だけで使う）。
 *
 * @param set 回
 * @returns 採点に使う問題の並び
 */
export function loadGradable(set: Joho1Set): GradableQuestion[] {
  return setQuestionIds(set).map(loadGradableOne);
}

/**
 * 1問を、採点に使う形で読む（正解・解説が入る。サーバーの中だけで使う。回の採点と1問ずつの採点で共通）。
 *
 * @param id 問題の ID（j1-0001 の形）
 * @returns 採点に使う問題
 */
export function loadGradableOne(id: string): GradableQuestion {
  const body = loadBody(id);
  const groupSizes: Record<string, number> = {};
  for (const b of body.blocks) if (b.t === "group") groupSizes[b.id] = b.choices.length;
  return { id, area: body.area, points: body.points, blanks: body.blanks, groupSizes, key: loadKey(id) };
}

/**
 * 1問ずつのモードで出してよい問題の一覧（ID・分野・題。正解は入らない。2026-11-30）。
 *
 * 出してよいのは、状態が reviewed・published で、key に出題から外す印（exclude）のない問題だけです
 * （CLAUDE.md の「絶対に守るルール」6）。回（sets.json）と違い、見本の回のような「確認前でも出す」扱いはしません。
 * 1問ずつのモードは、公開の前後に関係なく、だれでも開けるページだからです。
 * 一覧は、1問ずつの画面（どの問題から出すかを決める）と、記録のページ（題・分野・総数を出す）に渡します。
 *
 * @returns 出してよい問題（ID の順）
 */
export function loadSingleCatalog(): CatalogItem<AreaId>[] {
  const dir = path.join(QUESTIONS_DIR, "body");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^j1-\d{4}\.json$/.test(f))
    .map((f) => loadBody(f.replace(/\.json$/, "")))
    .filter((b) => PUBLISHABLE.includes(b.status) && !loadKey(b.id).exclude)
    .map((b) => ({ id: b.id, group: b.area, title: b.title }))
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
