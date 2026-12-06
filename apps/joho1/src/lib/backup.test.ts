/*
  情報Ⅰのアプリの「記録の引っ越し・バックアップ」の設定（src/lib/backup.ts）の単体テスト。
  共通のしくみ（packages/single-core/src/backup.ts）は、そちらのテストで確かめています。ここでは、
  情報Ⅰの3つのキーが正しく扱われるか（キーの名前・確かめ方・合わせ方）を確かめます。
*/
import { buildBackup, mergeBackup, parseBackup } from "@study-shiken/single-core/backup";
import { describe, expect, test } from "vitest";

import { JOHO1_BACKUP, SINGLE_KEY } from "@/lib/backup";
import { MAX_RECORDS, RECORDS_KEY, type GuestRecord } from "@/lib/guest-records";
import { singleStore } from "@/lib/single-record";
import { WORD_PROGRESS_KEY } from "@/lib/word-progress";

/** 回の記録1件（日の数字だけを変える） */
const rec = (setId: string, day: number): GuestRecord => ({
  setId,
  title: `回 ${setId}`,
  earned: 50,
  points: 100,
  sections: [{ title: "第1問", earned: 10, points: 20 }],
  at: `2026-11-${String(day).padStart(2, "0")}T10:00:00.000Z`,
});
/** 用語の覚え具合1つ */
const word = (last: string, level = 1) => ({ level, due: last, seen: 1, lapses: 0, last });

/** localStorage の代わり */
const storage = (init: Record<string, unknown>) => {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]));
  return (k: string) => m.get(k) ?? null;
};

describe("情報Ⅰの記録の書き出し・読み込み", () => {
  test("扱うのは決まった3つのキーだけ（1問ずつのキーは、記録の道具と同じ名前）", () => {
    expect(JOHO1_BACKUP.site).toBe("joho1");
    expect(JOHO1_BACKUP.keys.map((k) => k.key)).toEqual(["joho1.guest-records.v1", "joho1.word-progress.v1", "joho1.single-record.v1"]);
    expect(singleStore.key).toBe(SINGLE_KEY);
  });

  test("書き出して読み込むと、件数が分かる。表示の設定などは入らない", () => {
    const read = storage({
      [RECORDS_KEY]: [rec("mock-1", 2), rec("mock-2", 1)],
      [WORD_PROGRESS_KEY]: { bit: word("2026-12-01"), byte: word("2026-12-02") },
      [SINGLE_KEY]: [
        { id: "j1-0001", correct: true, at: "2026-12-01T00:00:00.000Z" },
        { id: "j1-0001", correct: false, at: "2026-12-02T00:00:00.000Z" },
        { id: "j1-0002", correct: true, at: "2026-12-02T00:00:00.000Z" },
      ],
      "ss-display": "dark",
    });
    const file = buildBackup(JOHO1_BACKUP, read, new Date("2026-12-06T03:00:00Z"));
    expect(Object.keys(file.data)).not.toContain("ss-display");
    const r = parseBackup(JOHO1_BACKUP, JSON.stringify(file));
    expect(r.ok && r.counts.map((c) => `${c.label} ${c.count}${c.unit}`)).toEqual(["回の記録 2件", "用語 2語", "1問ずつ 2問"]);
  });

  test("生物のファイルは入らない", () => {
    const text = JSON.stringify({ format: "study-shiken-backup", version: 1, site: "bio", exportedAt: "", data: { [RECORDS_KEY]: [rec("a", 1)] } });
    expect(parseBackup(JOHO1_BACKUP, text)).toEqual({ ok: false, error: "other-site" });
  });

  test("形の違う記録は捨てる", () => {
    const text = JSON.stringify({ format: "study-shiken-backup", version: 1, site: "joho1", exportedAt: "", data: { [RECORDS_KEY]: [rec("a", 1), { setId: 1 }], [WORD_PROGRESS_KEY]: { x: { level: 99 } } } });
    const r = parseBackup(JOHO1_BACKUP, text);
    expect(r.ok && r.counts.map((c) => c.count)).toEqual([1, 0]);
  });

  test("合わせる：回の記録は重ならず新しい順・上限まで、用語は新しいほう", () => {
    const read = storage({
      [RECORDS_KEY]: [rec("mock-1", 3), rec("mock-1", 1)],
      [WORD_PROGRESS_KEY]: { bit: word("2026-12-05", 3), byte: word("2026-12-01", 1) },
    });
    const values = new Map<string, unknown>([
      [RECORDS_KEY, [rec("mock-2", 2), rec("mock-1", 1)]],
      [WORD_PROGRESS_KEY, { bit: word("2026-12-04", 0), byte: word("2026-12-03", 2), cpu: word("2026-12-01") }],
    ]);
    const w = mergeBackup(JOHO1_BACKUP, read, values, "merge");
    const recs = JSON.parse(w.get(RECORDS_KEY) ?? "[]") as GuestRecord[];
    expect(recs.map((r) => `${r.setId}@${r.at.slice(8, 10)}`)).toEqual(["mock-1@03", "mock-2@02", "mock-1@01"]);
    const words = JSON.parse(w.get(WORD_PROGRESS_KEY) ?? "{}");
    expect([words.bit.level, words.byte.level, words.cpu.level]).toEqual([3, 2, 1]);

    const many = Array.from({ length: MAX_RECORDS + 5 }, (_, i) => rec(`s${i}`, (i % 28) + 1));
    const capped = JSON.parse(mergeBackup(JOHO1_BACKUP, storage({}), new Map([[RECORDS_KEY, many]]), "merge").get(RECORDS_KEY) ?? "[]");
    expect(capped).toHaveLength(MAX_RECORDS);
  });
});
