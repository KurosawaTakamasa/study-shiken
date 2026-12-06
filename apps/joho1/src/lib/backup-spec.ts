/*
  ================================================================
  情報Ⅰのアプリの「記録の扱い方」（どのキーを・どう確かめ・どう合わせるか）。G-1・G-6（docs/spec/17-growth.md）
  ================================================================
  書き出し・読み込みのしくみは、生物のアプリと共通のパッケージ packages/single-core/src/backup.ts にあります。
  ここでは、情報Ⅰのアプリで「どのキーを扱うか」「キーごとにどう確かめ、どう合わせるか」だけを決めます。

  ■ このファイルを、ブラウザの部品から分けた理由（G-6）
    この扱い方は、画面（ファイルへの書き出し・読み込み）だけでなく、API の Worker（apps/api の routes/kyotsu.ts）も使います。
    「アカウントに保存」で届いた記録を、サーバーでも同じ関数で確かめ、同じ決まりで合わせるためです
    （画面とサーバーで決まりが食い違うと、保存した記録が読み込めない、といったことが起きるため）。
    そこで、React やブラウザの機能（window・出来事の名前など）を読み込まない「純粋な」ファイルにし、
    API からも読めるように、import は "@/…" ではなく "./…"（このフォルダからの道）で書きます
    （"@/…" はこのアプリの設定〈tsconfig.json〉でだけ通じる書き方で、API の Worker からは読めないため）。
    ブラウザで使う道具一式（joho1Backup）は src/lib/backup.ts にあります。

  ■ 扱うキー（この3つだけ）
    - joho1.guest-records.v1 … 模擬試験・論点の練習の回の記録（src/lib/guest-records.ts）
    - joho1.word-progress.v1 … 用語の覚え具合（src/lib/word-progress.ts）
    - joho1.single-record.v1 … 1問ずつの記録（src/lib/single-record.ts）
    表示の設定（ss-display など）やホームの印（ss-home-member）は入れません。端末ごとの好みや、画面の都合の印なので、
    記録といっしょに別の端末へ持っていくと、かえって困ることがあるためです。

  ■ 合わせ方（「合わせる」を選んだとき）
    - 回の記録：回の ID と解いた日時が同じものは同じ記録として1つにし、新しい順に上限（MAX_RECORDS＝100件）まで残す。
    - 用語：語ごとに、最後に答えた日（last）が新しいほうを残す。同じ日なら、ファイルのほう。
    - 1問ずつ：packages/single-core/src/backup.ts の singleAttemptsKey（解いた記録を足し合わせ、重なりを除く）。
*/

import {
  mergeByNewer,
  mergeNewestFirst,
  singleAttemptsKey,
  type BackupKeySpec,
  type BackupSpec,
} from "@study-shiken/single-core/backup";

import { MAX_RECORDS, parseRecords, RECORDS_KEY, type GuestRecord } from "./guest-records";
import { parseProgress, WORD_PROGRESS_KEY, type ProgressMap } from "./word-progress";

/** 1問ずつの記録のキー（src/lib/single-record.ts の createSingleStore に渡している名前と同じ） */
export const SINGLE_KEY = "joho1.single-record.v1";

/** 回の記録の扱い方 */
const records: BackupKeySpec<GuestRecord[]> = {
  key: RECORDS_KEY,
  label: "回の記録",
  unit: "件",
  parse: parseRecords,
  count: (list) => list.length,
  // 同じ記録かどうかは「回の ID」と「解いた日時（ミリ秒まで）」で見分ける（同じ回を同じ瞬間に2回解くことはないため）
  merge: (cur, inc) => mergeNewestFirst(cur, inc, (r) => `${r.setId}|${r.at}`, (r) => Date.parse(r.at), MAX_RECORDS),
};

/** 用語の覚え具合の扱い方 */
const words: BackupKeySpec<ProgressMap> = {
  key: WORD_PROGRESS_KEY,
  label: "用語",
  unit: "語",
  // 今ある用語の一覧では絞らない（用語のデータを読み込むと重くなるため。src/lib/use-word-progress.ts と同じ考え）
  parse: (raw) => parseProgress(raw),
  count: (map) => Object.keys(map).length,
  // last は "2026-12-06" の形の日付。Date.parse で数にして比べる
  merge: (cur, inc) => mergeByNewer(cur, inc, (p) => Date.parse(p.last)),
};

/** 情報Ⅰのアプリの扱い方（並びの順に、画面の数の一覧に出る） */
export const JOHO1_BACKUP: BackupSpec = { site: "joho1", keys: [records, words, singleAttemptsKey(SINGLE_KEY)] };
