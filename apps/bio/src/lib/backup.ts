/*
  ================================================================
  生物のアプリの「記録の引っ越し・バックアップ」の道具一式（G-1・G-6。docs/spec/17-growth.md）
  ================================================================
  書き出し・読み込みのしくみは、情報Ⅰのアプリと共通のパッケージ packages/single-core/src/backup.ts にあります。
  「どのキーを扱うか」「キーごとにどう確かめ、どう合わせるか」は src/lib/backup-spec.ts（API の Worker からも読む純粋なファイル）で決めます。
  このファイルは、それをブラウザの localStorage につなぎ、入れたあとに画面へ知らせる道具一式（bioBackup）を作るだけです。
*/

import { createBackupController } from "@study-shiken/single-core/backup-browser";

import { BIO_BACKUP, SINGLE_KEY } from "@/lib/backup-spec";
import { HISTORY_CHANGED } from "@/lib/history";

export { BIO_BACKUP, SINGLE_KEY };

/**
 * 書き出し・読み込みの道具一式（画面の部品 src/components/BackupSection.tsx が使う）。
 * 入れたあとは、回の記録の一覧（HistoryView）と1問ずつの記録の部品に「変わった」と知らせて、表示を新しくする。
 * 用語の画面は、開くたびに読み直すので、知らせは要らない。
 * 1問ずつの記録の出来事の名前は、packages/single-core/src/store.ts の決まり（"<キー>:changed"）。
 */
export const bioBackup = createBackupController(BIO_BACKUP, [HISTORY_CHANGED, `${SINGLE_KEY}:changed`]);
