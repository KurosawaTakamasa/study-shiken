/*
  ================================================================
  生物のアプリの「記録の引っ越し・バックアップ」の設定（G-1。docs/spec/17-growth.md）
  ================================================================
  書き出し・読み込みのしくみは、情報Ⅰのアプリと共通のパッケージ packages/single-core/src/backup.ts にあります。
  ここでは、生物のアプリで「どのキーを扱うか」「キーごとにどう確かめ、どう合わせるか」だけを決めます。

  ■ 扱うキー（この3つだけ）
    - study-shiken-bio-history-v1 … 模擬試験・章別の練習の記録（src/lib/history.ts）
    - study-shiken-bio-words-v1   … 用語を覚えた記録（src/lib/word-progress.ts）
    - study-shiken-bio-single-v1  … 1問ずつの記録（src/lib/single-record.ts）
    表示の設定（ss-display など）やホームの印（ss-home-member）は入れません。端末ごとの好みや画面の都合の印なので、
    記録といっしょに別の端末へ持っていくと、かえって困ることがあるためです。

  ■ 合わせ方（「合わせる」を選んだとき）
    - 回の記録：回の ID と解いた日時が同じものは同じ記録として1つにし、新しい順に上限（HISTORY_LIMIT＝100件）まで残す。
    - 用語：語ごとに、最後に見た時刻（last。ミリ秒）が新しいほうを残す。同じ時刻なら、ファイルのほう。
    - 1問ずつ：packages/single-core/src/backup.ts の singleAttemptsKey（解いた記録を足し合わせ、重なりを除く）。
*/

import type { Progress } from "@study-shiken/bio-core/spaced";
import {
  createBackupController,
  mergeByNewer,
  mergeNewestFirst,
  singleAttemptsKey,
  type BackupKeySpec,
  type BackupSpec,
} from "@study-shiken/single-core/backup";

import { HISTORY_CHANGED, HISTORY_KEY, HISTORY_LIMIT, parseHistory, type HistoryEntry } from "@/lib/history";
import { parseProgress, WORDS_KEY } from "@/lib/word-progress";

/** 1問ずつの記録のキー（src/lib/single-record.ts の createSingleStore に渡している名前と同じ） */
export const SINGLE_KEY = "study-shiken-bio-single-v1";

/** 回の記録の扱い方 */
const history: BackupKeySpec<HistoryEntry[]> = {
  key: HISTORY_KEY,
  label: "回の記録",
  unit: "件",
  parse: parseHistory,
  count: (list) => list.length,
  // 同じ記録かどうかは「回の ID」と「解いた日時（ミリ秒まで）」で見分ける（同じ回を同じ瞬間に2回解くことはないため）
  merge: (cur, inc) => mergeNewestFirst(cur, inc, (e) => `${e.setId}|${e.at}`, (e) => Date.parse(e.at), HISTORY_LIMIT),
};

/** 用語の記録の扱い方 */
const words: BackupKeySpec<Progress> = {
  key: WORDS_KEY,
  label: "用語",
  unit: "語",
  // 今ある用語の一覧では絞らない（ない用語の記録は、用語の画面で読むときに捨てられるので、ここで絞らなくても困らない）
  parse: (raw) => parseProgress(raw),
  count: (p) => Object.keys(p).length,
  merge: (cur, inc) => mergeByNewer(cur, inc, (r) => r.last),
};

/** 生物のアプリの扱い方（並びの順に、画面の数の一覧に出る） */
export const BIO_BACKUP: BackupSpec = { site: "bio", keys: [history, words, singleAttemptsKey(SINGLE_KEY)] };

/**
 * 書き出し・読み込みの道具一式（画面の部品 src/components/BackupSection.tsx が使う）。
 * 入れたあとは、回の記録の一覧（HistoryView）と1問ずつの記録の部品に「変わった」と知らせて、表示を新しくする。
 * 用語の画面は、開くたびに読み直すので、知らせは要らない。
 * 1問ずつの記録の出来事の名前は、packages/single-core/src/store.ts の決まり（"<キー>:changed"）。
 */
export const bioBackup = createBackupController(BIO_BACKUP, [HISTORY_CHANGED, `${SINGLE_KEY}:changed`]);
