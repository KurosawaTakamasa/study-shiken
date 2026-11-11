"""
alg-0123（再帰を使わないマージソート）のトレース表を作るプログラム。
大域の配列 data ← {6, 2, 7, 3, 9, 5, 1, 8, 4} に対して mergeSort() を動かし，
merge を呼び出した1回ごとに，w・引数（lo，mid，hi）・処理後の data を，トレース表の1行として出力する。
最後に，正解の選択肢（エ）だけが「a：w が 2 の繰返しを終えた直後の data，b：merge の呼出し回数」
を満たすことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array  # noqa: E402


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


data = Array([6, 2, 7, 3, 9, 5, 1, 8, 4])
work = Array.of_length(data.length, 0)
snap = {}
calls = 0


def merge(lo, mid, hi):
    global calls
    calls += 1
    i, j, k = lo, mid + 1, lo
    while i <= mid and j <= hi:
        if data[i] <= data[j]:
            work[k] = data[i]
            i += 1
        else:
            work[k] = data[j]
            j += 1
        k += 1
    while i <= mid:
        work[k] = data[i]
        i += 1
        k += 1
    while j <= hi:
        work[k] = data[j]
        j += 1
        k += 1
    for k in range(lo, hi + 1):
        data[k] = work[k]


def merge_sort():
    n = data.length
    w = 1
    while w < n:
        lo = 1
        while lo + w <= n:
            mid = lo + w - 1
            hi = lo + 2 * w - 1
            if hi > n:
                hi = n
            merge(lo, mid, hi)
            emit([w, f"merge({lo}, {mid}, {hi})", fmt(data)])
            lo = lo + 2 * w
        snap[w] = fmt(data)
        w = w * 2


merge_sort()
assert fmt(data) == "{1, 2, 3, 4, 5, 6, 7, 8, 9}"
a, b = snap[2], calls
assert a == "{2, 3, 6, 7, 1, 5, 8, 9, 4}" and b == 8

choices = {
    "ア": ("{2, 6, 3, 7, 5, 9, 1, 8, 4}", 8),
    "イ": ("{2, 3, 6, 7, 1, 5, 8, 9, 4}", 9),
    "ウ": ("{2, 3, 6, 7, 1, 4, 5, 8, 9}", 8),
    "エ": ("{2, 3, 6, 7, 1, 5, 8, 9, 4}", 8),
    "オ": ("{2, 3, 6, 7, 1, 4, 5, 8, 9}", 7),
}
ok = [c for c, (x, y) in choices.items() if x == a and y == b]
assert ok == ["エ"], ok
