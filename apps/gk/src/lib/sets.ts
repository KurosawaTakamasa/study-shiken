/*
  ================================================================
  回（セット）の一覧（content/sets/sets.json を取り込む）
  ================================================================
  sets.json には、回の ID・名前・種類・分野・問題の ID しか入っていません（正解・解説は入っていない）。
  そのため、回の一覧だけが要るページ（トップ・一覧・マイページ・sitemap）と proxy.ts は、正解の入った問題のファイル
  （src/lib/pool.server.ts）ではなく、こちらを使います（要らない正解を、プログラムに取り込まないため）。
  中身は API に同梱した問題のファイルの sets と同じです（packages/cert-core/scripts/build-sets.ts が両方を作る）。
*/

import type { SetsFile } from "@study-shiken/cert-core/build-files";
import type { CertSet } from "@study-shiken/cert-core/sets";

import setsJson from "../../content/sets/sets.json";

/** すべての回（模擬試験の番号の順 → 練習の分野・番号の順） */
export const SETS: readonly CertSet[] = (setsJson as unknown as SetsFile).sets;
