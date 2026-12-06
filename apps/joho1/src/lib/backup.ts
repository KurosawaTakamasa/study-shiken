/*
  ================================================================
  情報Ⅰのアプリの「記録の引っ越し・バックアップ」の道具一式（G-1・G-6。docs/spec/17-growth.md）
  ================================================================
  書き出し・読み込みのしくみは、生物のアプリと共通のパッケージ packages/single-core/src/backup.ts にあります。
  「どのキーを扱うか」「キーごとにどう確かめ、どう合わせるか」は src/lib/backup-spec.ts（API の Worker からも読む純粋なファイル）で決めます。
  このファイルは、それをブラウザの localStorage につなぎ、入れたあとに画面へ知らせる道具一式（joho1Backup）を作るだけです。
  （記録を読む部品〈use-guest-records.ts など〉は React のフックを含むので、API から読むファイルには入れられないため、ここに分けています）
*/

import { createBackupController } from "@study-shiken/single-core/backup-browser";

import { JOHO1_BACKUP, SINGLE_KEY } from "@/lib/backup-spec";
import { RECORDS_CHANGED } from "@/lib/use-guest-records";
import { WORD_PROGRESS_CHANGED } from "@/lib/use-word-progress";

export { JOHO1_BACKUP, SINGLE_KEY };

/**
 * 書き出し・読み込みの道具一式（画面の部品 src/components/BackupSection.tsx が使う）。
 * 入れたあとは、回の記録・用語・1問ずつの記録を読む部品に「変わった」と知らせて、表示を新しくする。
 * 1問ずつの記録の出来事の名前は、packages/single-core/src/store.ts の決まり（"<キー>:changed"）。
 */
export const joho1Backup = createBackupController(JOHO1_BACKUP, [RECORDS_CHANGED, WORD_PROGRESS_CHANGED, `${SINGLE_KEY}:changed`]);
