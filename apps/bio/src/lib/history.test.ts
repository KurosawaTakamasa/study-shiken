/*
  この端末の記録（src/lib/history.ts）の単体テスト。localStorage を使わない純粋な関数だけを確かめます。
*/
import { expect, test } from "vitest";

import { addEntry, HISTORY_LIMIT, parseHistory, type HistoryEntry } from "./history";

const entry = (n: number): HistoryEntry => ({
  setId: `bio-kiso-c1-0${n}`,
  title: `第${n}回`,
  at: "2026-11-29T00:00:00.000Z",
  earned: n,
  max: 10,
  byField: [{ field: 1, earned: n, max: 10 }],
});

test("parseHistory：空・壊れた文字・形の違う記録は捨てる", () => {
  expect(parseHistory(null)).toEqual([]);
  expect(parseHistory("{")).toEqual([]);
  expect(parseHistory('{"a":1}')).toEqual([]);
  expect(parseHistory(JSON.stringify([entry(1), { setId: 1 }, null]))).toEqual([entry(1)]);
});

test("addEntry：新しいものを先頭にし、上限を超えたら古いものを消す", () => {
  const list = Array.from({ length: HISTORY_LIMIT }, (_, i) => entry(i));
  const next = addEntry(list, entry(999));
  expect(next).toHaveLength(HISTORY_LIMIT);
  expect(next[0].earned).toBe(999);
  expect(next.at(-1)?.earned).toBe(HISTORY_LIMIT - 2);
});
