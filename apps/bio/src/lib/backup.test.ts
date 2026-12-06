/*
  生物のアプリの「記録の引っ越し・バックアップ」の設定（src/lib/backup.ts）の単体テスト。
  共通のしくみ（packages/single-core/src/backup.ts）は、そちらのテストで確かめています。ここでは、
  生物の3つのキーが正しく扱われるか（キーの名前・確かめ方・合わせ方）を確かめます。
*/
import { buildBackup, mergeBackup, parseBackup } from "@study-shiken/single-core/backup";
import { describe, expect, test } from "vitest";

import { BIO_BACKUP, SINGLE_KEY } from "@/lib/backup";
import { HISTORY_KEY, HISTORY_LIMIT, type HistoryEntry } from "@/lib/history";
import { singleStore } from "@/lib/single-record";
import { WORDS_KEY } from "@/lib/word-progress";

/** 回の記録1件（日の数字だけを変える） */
const entry = (setId: string, day: number): HistoryEntry => ({
  setId,
  title: `回 ${setId}`,
  at: `2026-11-${String(day).padStart(2, "0")}T10:00:00.000Z`,
  earned: 40,
  max: 100,
  byField: [{ field: 1, earned: 10, max: 20 }],
});
/** 用語の記録1つ（last はミリ秒） */
const card = (last: number, box = 1) => ({ box, due: last, right: 1, wrong: 0, last });

/** localStorage の代わり */
const storage = (init: Record<string, unknown>) => {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]));
  return (k: string) => m.get(k) ?? null;
};

describe("生物の記録の書き出し・読み込み", () => {
  test("扱うのは決まった3つのキーだけ（1問ずつのキーは、記録の道具と同じ名前）", () => {
    expect(BIO_BACKUP.site).toBe("bio");
    expect(BIO_BACKUP.keys.map((k) => k.key)).toEqual(["study-shiken-bio-history-v1", "study-shiken-bio-words-v1", "study-shiken-bio-single-v1"]);
    expect(singleStore.key).toBe(SINGLE_KEY);
  });

  test("書き出して読み込むと、件数が分かる。表示の設定などは入らない", () => {
    const read = storage({
      [HISTORY_KEY]: [entry("mock-1", 1)],
      [WORDS_KEY]: { dna: card(1000), atp: card(2000), rna: card(3000) },
      [SINGLE_KEY]: [{ id: "bio-0001", correct: true, at: "2026-12-01T00:00:00.000Z" }],
      "ss-home-member": "1",
    });
    const file = buildBackup(BIO_BACKUP, read, new Date("2026-12-06T03:00:00Z"));
    expect(Object.keys(file.data)).not.toContain("ss-home-member");
    const r = parseBackup(BIO_BACKUP, JSON.stringify(file));
    expect(r.ok && r.counts.map((c) => `${c.label} ${c.count}${c.unit}`)).toEqual(["回の記録 1件", "用語 3語", "1問ずつ 1問"]);
  });

  test("情報Ⅰのファイルは入らない", () => {
    const text = JSON.stringify({ format: "study-shiken-backup", version: 1, site: "joho1", exportedAt: "", data: { [HISTORY_KEY]: [entry("a", 1)] } });
    expect(parseBackup(BIO_BACKUP, text)).toEqual({ ok: false, error: "other-site" });
  });

  test("合わせる：回の記録は重ならず新しい順・上限まで、用語は新しいほう", () => {
    const read = storage({ [HISTORY_KEY]: [entry("mock-1", 3)], [WORDS_KEY]: { dna: card(5000, 4), atp: card(1000, 1) } });
    const values = new Map<string, unknown>([
      [HISTORY_KEY, [entry("mock-1", 3), entry("mock-2", 5)]],
      [WORDS_KEY, { dna: card(4000, 0), atp: card(2000, 2) }],
    ]);
    const w = mergeBackup(BIO_BACKUP, read, values, "merge");
    const list = JSON.parse(w.get(HISTORY_KEY) ?? "[]") as HistoryEntry[];
    expect(list.map((e) => e.setId)).toEqual(["mock-2", "mock-1"]);
    const words = JSON.parse(w.get(WORDS_KEY) ?? "{}");
    expect([words.dna.box, words.atp.box]).toEqual([4, 2]);

    const many = Array.from({ length: HISTORY_LIMIT + 3 }, (_, i) => entry(`s${i}`, (i % 28) + 1));
    expect(JSON.parse(mergeBackup(BIO_BACKUP, storage({}), new Map([[HISTORY_KEY, many]]), "merge").get(HISTORY_KEY) ?? "[]")).toHaveLength(HISTORY_LIMIT);
  });
});
