/*
  ================================================================
  生物のアプリの「記録の扱い方」（どのキーを・どう確かめ・どう合わせるか）。G-1・G-6（docs/spec/17-growth.md）
  ================================================================
  書き出し・読み込みのしくみは、情報Ⅰのアプリと共通のパッケージ packages/single-core/src/backup.ts にあります。
  ここでは、生物のアプリで「どのキーを扱うか」「キーごとにどう確かめ、どう合わせるか」だけを決めます。

  ■ このファイルを、ブラウザの部品から分けた理由（G-6）
    この扱い方は、画面（ファイルへの書き出し・読み込み）だけでなく、API の Worker（apps/api の routes/kyotsu.ts）も使います。
    「アカウントに保存」で届いた記録を、サーバーでも同じ関数で確かめ、同じ決まりで合わせるためです
    （画面とサーバーで決まりが食い違うと、保存した記録が読み込めない、といったことが起きるため）。
    そこで、出来事の名前など画面の都合のものは置かず、API からも読めるように、import は "@/…" ではなく "./…" で書きます
    （"@/…" はこのアプリの設定〈tsconfig.json〉でだけ通じる書き方で、API の Worker からは読めないため）。
    読む先も、localStorage に触らない純粋なファイル（history-data.ts・word-progress-data.ts）にしています
    （API の Worker には window がないので、window に触れる関数があるファイルを読むと、型の確かめで失敗するため）。
    ブラウザで使う道具一式（bioBackup）は src/lib/backup.ts にあります。

  ■ 扱うキー（この3つだけ）
    - study-shiken-bio-history-v1 … 模擬試験・章別の練習の記録（src/lib/history.ts・history-data.ts）
    - study-shiken-bio-words-v1   … 用語を覚えた記録（src/lib/word-progress.ts・word-progress-data.ts）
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
  mergeByNewer,
  mergeNewestFirst,
  singleAttemptsKey,
  type BackupKeySpec,
  type BackupSpec,
} from "@study-shiken/single-core/backup";

import { HISTORY_KEY, HISTORY_LIMIT, parseHistory, type HistoryEntry } from "./history-data";
import { parseProgress, WORDS_KEY } from "./word-progress-data";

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
