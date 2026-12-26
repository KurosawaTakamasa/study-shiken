/*
  ================================================================
  問題と回（セット）を読む（サーバー専用）
  ================================================================
  回の一覧・問題文・正解・解説を、scripts/build-sets.ts が作ったファイル（apps/api/src/content/aif-pool.json）から読みます。
  このファイルは、ログインした人の出題・採点をする API の Worker（apps/api/src/routes/aif-exam.ts）が読むものと同じで、
  出してよい問題（reviewed・published）だけで組んであります（回の一覧は content/sets/sets.json と同じ中身）。

  ■ ファイルを「読む」のではなく、ビルドのときに「取り込む」（Cloudflare 移行の CF-8。2026-12-02）
    以前は、動いている最中に fs.readFileSync で content/sets/sets.json と content/questions/body・key の1問ずつのファイルを読んでいました。
    ところが、この画面のサーバーが動く Cloudflare Workers には、ディスク（ファイルを置いておく場所）がありません。
    ビルドのときに作り置くページ（generateStaticParams のページ）では動きますが、動いている最中に読む所
    （ゲストの出題・採点のサーバーアクション、知らない回の ID の確かめ）は、ファイルが見つからずに 500 のエラーになりました。
    そこで、JSON のファイルを import で読み込み、ビルドのときにプログラムの中へ取り込む形にしました
    （import した JSON は、ビルドの道具〈Turbopack〉がプログラムの一部として埋め込むので、動いている最中にディスクは要らない）。
    1問ずつのファイル（400問あまり）を1つずつ import するより、すでにある1つにまとめたファイルを使うほうが簡単で、
    API と同じ中身になる（画面と API で問題がずれない）ので、API のファイルを使っています。

  ■ "server-only"
    先頭の import "server-only" は、このファイルをブラウザ側の部品（"use client"）から読み込むと、
    ビルドがエラーで止まるようにする印です（Next.js が用意しているしくみ）。
    取り込んだファイルには正解・解説（key）が入っているので、うっかりブラウザに送るコードに混ざると、解く前に正解が見えてしまいます。
    それを、人の注意ではなくビルドで防ぐためです（CLAUDE.md の「絶対に守るルール」1）。
    サーバーの処理（Worker）のプログラムに取り込むだけなら、ブラウザには届きません。

  ■ 2026-11-29（MX-7 後半）の変更
    始めるたびにでたらめに問題を選ぶ形から、決まった回（sets.json）で出す形にしました（開発者の決定）。
    ログインした人の出題・採点は API の Worker（apps/api/src/routes/aif-exam.ts）が、同梱した同じ回の組で行います
    （Cloudflare 移行の CF-5 で、Lambda から移した）。
*/

import "server-only";
import { countByDomain } from "@study-shiken/aif-core/single";

import type { AifSet } from "@study-shiken/aif-core/sets";
import type { QuestionBody, QuestionKey } from "@study-shiken/aif-core/types";

/*
  回の一覧と、出してよい問題すべての問題文・正解・解説が1つになったファイル（scripts/build-sets.ts が作る）。
  JSON の import は、中身をそのまま値として受け取れる書き方です（tsconfig.json の resolveJsonModule）。
  中身の形は TypeScript が JSON から推し量りますが、400問あまりの細かい形は要らないので、下の PoolFile の形として扱います。
*/
import poolJson from "../../../api/src/content/aif-pool.json";

/** 1問の問題文のうち、画面に出す部分（状態・難易度・出典などの作業の記録は、取り込むファイルに入っていない） */
export type BodyView = Pick<QuestionBody, "id" | "domain" | "topic" | "question" | "choices" | "answerCount">;

/** 1問の正解・解説（採点と、採点したあとの解説に使う） */
export type KeyView = Pick<QuestionKey, "answer" | "explanation" | "expl" | "choiceNotes">;

/** 取り込むファイルの形（scripts/build-sets.ts の PoolFile と同じ） */
type PoolFile = { sets: AifSet[]; questions: Record<string, BodyView & KeyView> };

const POOL = poolJson as unknown as PoolFile;

export function singleDomainCounts() {
  return countByDomain(Object.values(POOL.questions));
}

/**
 * 回の一覧を読む（模擬試験の番号の順 → 練習の分野・番号の順）。
 *
 * @returns 回の一覧
 */
export function loadSets(): AifSet[] {
  return POOL.sets;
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
 * 1問を ID で探す。
 * Object.hasOwn で「このファイルに書いてある問題か」を確かめるのは、"__proto__" や "constructor" のような名前を渡されたときに、
 * JavaScript のオブジェクトがもともと持っている値を、問題とまちがえて返さないためです。
 * ここで読む ID は回の一覧（sets）から取ったものだけですが、念のため確かめます。
 *
 * @param id 問題の ID（aif-0001 の形）
 * @returns 問題文・正解・解説
 * @throws Error 知らない ID のとき
 */
function findQuestion(id: string): BodyView & KeyView {
  if (!/^aif-\d{4}$/.test(id) || !Object.hasOwn(POOL.questions, id)) throw new Error(`問題が見つかりません（${id}）`);
  return POOL.questions[id];
}

/**
 * 1問の問題文を読む（正解・解説は入れない）。
 *
 * @param id 問題の ID（aif-0001 の形）
 * @returns 画面に出す部分だけ
 */
export function loadBody(id: string): BodyView {
  const q = findQuestion(id);
  // 正解・解説の項目をうっかり画面へ渡さないよう、問題文の項目だけを選んで新しいオブジェクトにする
  return { id: q.id, domain: q.domain, topic: q.topic, question: q.question, choices: q.choices, answerCount: q.answerCount };
}

/**
 * 1問の正解・解説を読む（採点のあとにだけ使う）。
 *
 * @param id 問題の ID（aif-0001 の形）
 * @returns 正解・解説
 */
export function loadKey(id: string): KeyView {
  const q = findQuestion(id);
  return { answer: q.answer, explanation: q.explanation, expl: q.expl, choiceNotes: q.choiceNotes };
}
