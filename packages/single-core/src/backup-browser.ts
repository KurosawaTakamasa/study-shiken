/*
  ================================================================
  記録の書き出し・読み込みを、ブラウザの localStorage につなぐ道具一式（G-1・G-6。docs/spec/17-growth.md）
  ================================================================
  決まり（ファイルの形・確かめ方・合わせ方）は、純粋な関数のファイル backup.ts にあります。
  ここでは、それを window.localStorage につなぎ、画面の部品（packages/ui の BackupPanel・AccountSyncPanel）が使う
  操作の一式（BackupController）を作ります。
  backup.ts から分けたのは、backup.ts を API の Worker（ブラウザの window がない場所）からも読むためです（G-6）。
*/

import {
  applyBackup,
  backupFileName,
  buildBackup,
  mergeBackup,
  parseAccountRecords,
  parseBackup,
  type BackupCount,
  type BackupSpec,
  type ImportMode,
  type ParsedBackup,
} from "./backup";

/** createBackupController が返すもの（BackupPanel が使う3つの操作と、AccountSyncPanel が使う2つの操作。G-6） */
export type BackupController = {
  /** 書き出すファイルの名前と中身を作る（localStorage が使えないときは null） */
  exportFile: () => { fileName: string; text: string } | null;
  /** 読み込んだファイルの文字を確かめる（まだ書き込まない） */
  inspect: (text: string) => ParsedBackup;
  /** 確かめた中身を入れる。入れたあとの数を返す（書き込めないときは null） */
  apply: (values: ReadonlyMap<string, unknown>, mode: ImportMode) => BackupCount[] | null;
  /**
   * アカウントに保存するための、今の記録（キー → 中身）と数を作る（G-6。localStorage が使えないときは null）。
   * 中身は exportFile と同じく、parse で確かめたあとのもの（壊れたものをサーバーへ送らないように）。
   */
  exportRecords: () => { records: Record<string, unknown>; counts: BackupCount[] } | null;
  /** アカウントから読んだ記録を確かめる（G-6。parseAccountRecords。まだ書き込まない） */
  inspectAccount: (records: Readonly<Record<string, unknown>>, savedAt: string | null) => ParsedBackup;
};

/**
 * ブラウザの localStorage を使う、書き出し・読み込みの道具一式を作る。
 * window は、関数を呼んだときにだけ触ります（サーバーで読み込まれても、エラーにならないように）。
 *
 * ■ 入れたあとに画面を新しくする
 *   記録を読む部品は、それぞれ「記録が変わった」という出来事（Event）を待っています
 *   （例：情報Ⅰの use-guest-records.ts は "joho1-records-changed"、1問ずつの store.ts は "<キー>:changed"）。
 *   入れたあとに、その出来事を起こして、開いている画面の数や一覧を読み直してもらいます。
 *
 * @param spec サイトの扱い方
 * @param changedEvents 入れたあとに起こす出来事の名前（サイトの部品が待っているもの）
 * @returns 道具一式
 */
export function createBackupController(spec: BackupSpec, changedEvents: readonly string[]): BackupController {
  /** localStorage を読む（使えないブラウザでは null。プライベートブラウズなど） */
  const read = (key: string): string | null => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  return {
    exportFile() {
      try {
        // localStorage が使えるかを、先に1回確かめる（使えないのに空のファイルを渡すと、記録が入っていると思わせてしまう）
        void window.localStorage.length;
      } catch {
        return null;
      }
      const now = new Date();
      // null, 2 ＝ 2字ずつ字下げして書く（人がファイルを開いても読めるように）
      return { fileName: backupFileName(spec.site, now), text: JSON.stringify(buildBackup(spec, read, now), null, 2) };
    },
    inspect: (text) => parseBackup(spec, text),
    exportRecords() {
      try {
        void window.localStorage.length; // 使えるかを先に確かめる（exportFile と同じ理由）
      } catch {
        return null;
      }
      const records: Record<string, unknown> = {};
      const counts: BackupCount[] = [];
      for (const k of spec.keys) {
        const value = k.parse(read(k.key));
        records[k.key] = value;
        counts.push({ key: k.key, label: k.label, unit: k.unit, count: k.count(value) });
      }
      return { records, counts };
    },
    inspectAccount: (records, savedAt) => parseAccountRecords(spec, records, savedAt),
    apply(values, mode) {
      try {
        const counts = applyBackup(spec, window.localStorage, mergeBackup(spec, read, values, mode));
        for (const name of changedEvents) window.dispatchEvent(new Event(name));
        return counts;
      } catch {
        return null; // 書き込めない（容量がいっぱい・プライベートブラウズなど）
      }
    },
  };
}
