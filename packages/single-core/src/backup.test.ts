/*
  記録の書き出し・読み込みの共通のしくみ（backup.ts）の単体テスト。
  情報Ⅰ（apps/joho1）・生物（apps/bio）の npm run test から、一緒に動かします（各アプリの vitest.config.ts）。
  ここでは、本物のサイトのキーではなく、テスト用の小さな扱い方（SPEC）で、しくみだけを確かめます。
*/
import { describe, expect, test } from "vitest";

import {
  applyBackup,
  backupFileName,
  buildBackup,
  describeCounts,
  MAX_BACKUP_BYTES,
  mergeBackup,
  mergeByNewer,
  mergeNewestFirst,
  parseAccountRecords,
  parseBackup,
  singleAttemptsKey,
  toJstIso,
  type BackupKeySpec,
  type BackupSpec,
} from "./backup";
import { MAX_ATTEMPTS, type SingleAttempt } from "./record";

/** テスト用のキー：数の並び（新しい＝大きい順に5件まで） */
const numbers: BackupKeySpec<number[]> = {
  key: "t.numbers.v1",
  label: "数",
  unit: "件",
  parse: (raw) => {
    try {
      const v: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(v) ? v.filter((n): n is number => typeof n === "number") : [];
    } catch {
      return [];
    }
  },
  count: (v) => v.length,
  merge: (cur, inc) => mergeNewestFirst(cur, inc, String, (n) => n, 5),
};

const SPEC: BackupSpec = { site: "test", keys: [numbers, singleAttemptsKey("t.single.v1")] };

/** localStorage の代わり（Map） */
function memoryStorage(init: Record<string, string> = {}) {
  const map = new Map(Object.entries(init));
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
}

const NOW = new Date("2026-12-06T03:00:00.000Z"); // 日本の時刻で 12:00

describe("書き出し", () => {
  test("日時は日本の時刻、ファイル名に日付が入る", () => {
    expect(toJstIso(NOW)).toBe("2026-12-06T12:00:00+09:00");
    // 日本では日付が変わっている時刻（世界標準時 15:30 ＝ 日本 0:30）
    expect(backupFileName("joho1", new Date("2026-12-06T15:30:00Z"))).toBe("study-shiken-joho1-記録-2026-12-07.json");
  });

  test("決まった形で、キーごとに確かめた中身を入れる（壊れた要素は持ち出さない）", () => {
    const s = memoryStorage({ "t.numbers.v1": JSON.stringify([3, "x", 1]), "ss-display": "dark" });
    const file = buildBackup(SPEC, s.getItem, NOW);
    expect(file).toEqual({
      format: "study-shiken-backup",
      version: 1,
      site: "test",
      exportedAt: "2026-12-06T12:00:00+09:00",
      data: { "t.numbers.v1": [3, 1], "t.single.v1": [] },
    });
  });
});

describe("読み込みの確かめ（parseBackup）", () => {
  const good = (data: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    JSON.stringify({ format: "study-shiken-backup", version: 1, site: "test", exportedAt: "2026-12-06T12:00:00+09:00", data, ...extra });

  test("書き出したものは、そのまま読める", () => {
    const s = memoryStorage({ "t.numbers.v1": "[1,2]" });
    const r = parseBackup(SPEC, JSON.stringify(buildBackup(SPEC, s.getItem, NOW)));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.values.get("t.numbers.v1")).toEqual([1, 2]);
      expect(r.exportedAt).toBe("2026-12-06T12:00:00+09:00");
    }
  });

  test("壊れたもの・形の違うものは、理由つきで断る", () => {
    expect(parseBackup(SPEC, "{これはJSONではない")).toEqual({ ok: false, error: "not-json" });
    expect(parseBackup(SPEC, "[]")).toEqual({ ok: false, error: "not-backup" });
    expect(parseBackup(SPEC, JSON.stringify({ format: "other", version: 1, site: "test", data: {} }))).toEqual({ ok: false, error: "not-backup" });
    expect(parseBackup(SPEC, good({ "t.numbers.v1": [1] }, { version: 2 }))).toEqual({ ok: false, error: "version" });
    expect(parseBackup(SPEC, good({ "t.numbers.v1": [1] }, { site: "bio" }))).toEqual({ ok: false, error: "other-site" });
    expect(parseBackup(SPEC, good({ "t.numbers.v1": [1] }, { data: "x" }))).toEqual({ ok: false, error: "not-backup" });
  });

  test("1MB を超えるものは、中身を読まずに断る", () => {
    const big = good({ "t.numbers.v1": [1] }, { pad: "あ".repeat(Math.ceil(MAX_BACKUP_BYTES / 3) + 10) });
    expect(parseBackup(SPEC, big)).toEqual({ ok: false, error: "too-large" });
  });

  test("知らないキーは捨て、中身は1件ずつ確かめる", () => {
    const r = parseBackup(SPEC, good({ "t.numbers.v1": [5, "bad", 4], "ss-display": "dark", __proto__: { x: 1 } }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect([...r.values.keys()]).toEqual(["t.numbers.v1"]);
      expect(r.values.get("t.numbers.v1")).toEqual([5, 4]);
      expect(describeCounts(r.counts)).toBe("数 2件");
    }
  });

  test("入れられるものが1つもなければ断る", () => {
    expect(parseBackup(SPEC, good({ "t.numbers.v1": ["x"], other: [1] }))).toEqual({ ok: false, error: "empty" });
  });
});

describe("入れ方（mergeBackup・applyBackup）", () => {
  const incoming = new Map<string, unknown>([["t.numbers.v1", [9, 2]]]);

  test("合わせる：重ならないように合わせ、上限まで残す", () => {
    const s = memoryStorage({ "t.numbers.v1": "[8,7,6,2]", "t.single.v1": "[]" });
    const writes = mergeBackup(SPEC, s.getItem, incoming, "merge");
    expect(writes.get("t.numbers.v1")).toBe("[9,8,7,6,2]");
    // ファイルになかったキーは書かない
    expect(writes.has("t.single.v1")).toBe(false);
    const counts = applyBackup(SPEC, s, writes);
    expect(s.map.get("t.numbers.v1")).toBe("[9,8,7,6,2]");
    expect(describeCounts(counts)).toBe("数 5件");
  });

  test("同じファイルを2回合わせても、増えない", () => {
    const s = memoryStorage({ "t.numbers.v1": "[1]" });
    applyBackup(SPEC, s, mergeBackup(SPEC, s.getItem, incoming, "merge"));
    const once = s.map.get("t.numbers.v1");
    applyBackup(SPEC, s, mergeBackup(SPEC, s.getItem, incoming, "merge"));
    expect(s.map.get("t.numbers.v1")).toBe(once);
  });

  test("置きかえる：ファイルにあるキーは、ファイルの中身だけにする（ファイルにないキーは今のまま）", () => {
    const s = memoryStorage({ "t.numbers.v1": "[8,7]", "t.single.v1": JSON.stringify([{ id: "q1", correct: true, at: "2026-12-01T00:00:00Z" }]) });
    applyBackup(SPEC, s, mergeBackup(SPEC, s.getItem, incoming, "replace"));
    expect(s.map.get("t.numbers.v1")).toBe("[9,2]");
    expect(JSON.parse(s.map.get("t.single.v1") ?? "[]")).toHaveLength(1);
  });
});

describe("合わせ方の道具", () => {
  test("mergeByNewer：キーごとに新しいほう。同じ日時ならファイルのほう", () => {
    const cur = { a: { t: 5, from: "cur" }, b: { t: 1, from: "cur" }, c: { t: 3, from: "cur" } };
    const inc = { a: { t: 4, from: "file" }, b: { t: 2, from: "file" }, c: { t: 3, from: "file" }, d: { t: 1, from: "file" } };
    const out = mergeByNewer(cur, inc, (v) => v.t);
    expect(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.from]))).toEqual({ a: "cur", b: "file", c: "file", d: "file" });
  });

  test("mergeByNewer：日時が比べられないときは、ファイルのほう", () => {
    const out = mergeByNewer({ a: { t: Number.NaN, v: 1 } }, { a: { t: Number.NaN, v: 2 } }, (x) => x.t);
    expect(out.a.v).toBe(2);
  });

  test("1問ずつ：足し合わせて重なりを除き、古い順に並べ、上限で古いものから消す", () => {
    const spec = singleAttemptsKey("k");
    const a = (id: string, day: number, correct = true): SingleAttempt => ({ id, correct, at: `2026-11-${String(day).padStart(2, "0")}T10:00:00.000Z` });
    const merged = spec.merge([a("q1", 1), a("q2", 3)], [a("q1", 1), a("q1", 2, false)]);
    expect(merged).toEqual([a("q1", 1), a("q1", 2, false), a("q2", 3)]);
    expect(spec.count(merged)).toBe(2);

    const many = Array.from({ length: MAX_ATTEMPTS }, (_, i) => ({ id: `q${i}`, correct: true, at: new Date(Date.UTC(2026, 0, 1) + i * 60000).toISOString() }));
    const newer = { id: "new", correct: true, at: "2026-12-01T00:00:00.000Z" };
    const capped = spec.merge(many, [newer]);
    expect(capped).toHaveLength(MAX_ATTEMPTS);
    expect(capped.at(-1)).toEqual(newer);
    expect(capped[0].id).toBe("q1"); // いちばん古い q0 が消える
  });
});

describe("アカウントに保存した記録（parseAccountRecords。G-6）", () => {
  test("キーごとの中身を、ファイルと同じ決まりで確かめる（知らないキーは捨て、壊れた要素・形の違う中身は parse で除く）", () => {
    const r = parseAccountRecords(
      SPEC,
      { "t.numbers.v1": [2, "x", 1], "t.single.v1": "形の違う中身", "ss-display": "dark" },
      "2026-12-06T03:00:00.000Z",
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      // 知らないキー（ss-display）は捨てる。形の違うキーは、parse で空にする（ファイルを読むときと同じ）
      expect([...r.values.keys()]).toEqual(["t.numbers.v1", "t.single.v1"]);
      expect(r.values.get("t.numbers.v1")).toEqual([2, 1]);
      expect(r.values.get("t.single.v1")).toEqual([]);
      expect(r.exportedAt).toBe("2026-12-06T03:00:00.000Z");
    }
  });

  test("保存した記録がない・空なら empty", () => {
    expect(parseAccountRecords(SPEC, {}, null)).toEqual({ ok: false, error: "empty" });
    expect(parseAccountRecords(SPEC, { "t.numbers.v1": [] }, null)).toEqual({ ok: false, error: "empty" });
  });
});
