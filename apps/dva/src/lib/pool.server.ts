/*
  ================================================================
  問題と回（セット）のファイルを取り込む（サーバー専用。AWS 認定 デベロッパー アソシエイト）
  ================================================================
  回の一覧と、出してよい問題（reviewed・published）すべての問題文・正解・解説が1つになったファイル
  （apps/api/src/content/dva-pool.json。packages/cert-core/scripts/build-sets.ts が作る）を読みます。
  2026-12-21 にサイトを作ったときは、問題がまだないので、回も問題もない空のファイルです（AIB・SC のはじめと同じ）。
  API の Worker（apps/api/src/routes/cert-exam.ts）が、ログインした人の出題・採点に使うものと同じファイルです
  （画面と API で問題がずれないように、同じファイルを使う。AWS AI の apps/aif/src/lib/questions.server.ts と同じ考え方）。

  ■ ファイルを「読む」のではなく、ビルドのときに「取り込む」
    この画面のサーバーが動く Cloudflare Workers には、ディスク（ファイルを置いておく場所）がありません。
    そこで、JSON のファイルを import で読み込み、ビルドのときにプログラムの中へ取り込みます
    （JSON の import は、中身をそのまま値として受け取れる書き方。tsconfig.json の resolveJsonModule）。

  ■ "server-only"
    このファイルを、ブラウザ側の部品（"use client"）から読み込むと、ビルドがエラーで止まるようにする印です。
    取り込んだファイルには正解・解説（key）が入っているので、うっかりブラウザに送るコードに混ざると、解く前に正解が見えてしまいます。
    それを、人の注意ではなくビルドで防ぐためです（CLAUDE.md の「絶対に守るルール」1）。
    ブラウザ用のファイルに正解・解説が入っていないことは、ビルドのあとに src/app/bundle.test.ts でも確かめます。
*/

import "server-only";

import type { PoolFile } from "@study-shiken/cert-core/build-files";

import poolJson from "../../../api/src/content/dva-pool.json";

/** 問題のファイルの中身（形は TypeScript が JSON から推し量るが、細かい形は要らないので PoolFile として扱う） */
export const POOL = poolJson as unknown as PoolFile;
