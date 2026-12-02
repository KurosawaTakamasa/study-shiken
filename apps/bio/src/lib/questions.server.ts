/*
  ================================================================
  問題と回（セット）のファイルを読む（サーバー専用）
  ================================================================
  content/sets/sets.json（回の一覧）と、content/sets/pool.json（すべての問題の問題文〈body〉と正解・解説〈key〉）を読みます。
  どちらも scripts/build-sets.ts（npm run content:build-sets）が、content/questions/ の1問ずつのファイルから作ったものです。

  ■ ファイルを「読む」のではなく、ビルドのときに「取り込む」（Cloudflare 移行。2026-12-02）
    以前は、動いている最中に fs.readFileSync・readdirSync で content/questions/body・key の1問ずつのファイルを読んでいました。
    ところが、この画面のサーバーが動く Cloudflare Workers には、ディスク（ファイルを置いておく場所）がありません。
    ビルドのときに作り置くページでは動きますが、動いている最中に読む所（出題・採点のサーバーアクション、1問ずつのモード）は、
    ファイルが見つからずに 500 のエラーになります。
    そこで、JSON のファイルを import で読み込み、ビルドのときにプログラムの中へ取り込む形にしました
    （import した JSON は、ビルドの道具〈Turbopack〉がプログラムの一部として埋め込むので、動いている最中にディスクは要らない）。
    1問ずつのファイル（約150問）は import で並べて書けない（ファイル名の一覧を動いている最中に調べられない）ので、
    build-sets で1つにまとめたファイル（pool.json）を取り込みます（AWS AI のアプリ apps/aif/src/lib/questions.server.ts と同じ考え方）。
    問題を直したのに pool.json を作り直し忘れると、画面が古い問題のままになるので、単体テスト（scripts/pool.test.ts）で気づけるようにしています。

  ■ "server-only"
    先頭の import "server-only" は、このファイルをブラウザ側の部品（"use client"）から読み込むと、
    ビルドがエラーで止まるようにする印です（Next.js が用意しているしくみ）。
    このファイルは正解（key）を取り込むので、うっかりブラウザに送るコードに混ざると、解く前に正解が見えてしまいます。
    それを、人の注意ではなくビルドで防ぐためです（CLAUDE.md の「絶対に守るルール」1）。

  ■ 見本の回
    公開のスイッチ（src/lib/brand.ts の INDEXABLE）が入っていると、下書きを含む見本の回は一覧にも出さず、
    ID を直接指定しても見つからない（findSet が null を返す）ようにします。
*/
import "server-only";

import type { FieldId } from "@study-shiken/bio-core/fields";
import { isPublishable, visibleSets, type BioSet } from "@study-shiken/bio-core/sets";
import type { QuestionBody, QuestionKey } from "@study-shiken/bio-core/types";
import type { CatalogItem } from "@study-shiken/single-core/stats";

import { INDEXABLE } from "@/lib/brand";

/*
  JSON の import は、中身をそのまま値として受け取れる書き方です（tsconfig.json の resolveJsonModule）。
  中身の形は TypeScript が JSON から推し量りますが、細かい形は要らないので、下の形として扱います。
*/
import poolJson from "../../content/sets/pool.json";
import setsJson from "../../content/sets/sets.json";

/** 回の一覧（content/sets/sets.json） */
const ALL_SETS = (setsJson as unknown as { sets: BioSet[] }).sets;

/** すべての問題の問題文と正解・解説（content/sets/pool.json。問題の ID → body と key） */
const POOL = (poolJson as unknown as { questions: Record<string, { body: QuestionBody; key: QuestionKey }> }).questions;

/**
 * 画面に出してよい回の一覧を読む（模擬試験 → 章別の練習の順）。
 *
 * @returns 回の一覧
 */
export function loadSets(): BioSet[] {
  return visibleSets(ALL_SETS, INDEXABLE);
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
 * 1問を ID で探す。
 * 形（bio-0001 の形）を確かめたうえで、Object.hasOwn で「このファイルに書いてある問題か」を確かめます。
 * "__proto__" や "constructor" のような名前を渡されたときに、JavaScript のオブジェクトがもともと持っている値を、
 * 問題とまちがえて返さないためです。ここで読む ID は、回の一覧（sets.json）から取ったものだけだが、念のため確かめる。
 *
 * @param id 問題の ID
 * @returns 問題文と正解・解説
 * @throws Error 知らない ID・おかしな形の ID のとき
 */
function findQuestion(id: string): { body: QuestionBody; key: QuestionKey } {
  if (!/^bio-\d{4}$/.test(id)) throw new Error("問題の ID の形が正しくありません。");
  if (!Object.hasOwn(POOL, id)) throw new Error(`問題が見つかりません（${id}）`);
  return POOL[id];
}

/**
 * 1問の問題文を読む。
 *
 * @param id 問題の ID（bio-0001 の形）
 */
export function loadBody(id: string): QuestionBody {
  return findQuestion(id).body;
}

/**
 * 1問の正解・解説を読む。
 *
 * @param id 問題の ID（bio-0001 の形）
 */
export function loadKey(id: string): QuestionKey {
  return findQuestion(id).key;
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
  return Object.values(POOL)
    .filter(({ body, key }) => isPublishable(body.status) && !key.exclude)
    .map(({ body }) => ({ id: body.id, group: body.field, title: body.topic }))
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
