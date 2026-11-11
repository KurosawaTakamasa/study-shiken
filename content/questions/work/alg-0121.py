"""
alg-0121（奇偶転置ソート）のトレース表を作るプログラム。
大域の配列 data ← {6, 2, 5, 1, 4, 3} に対して oddEvenSort() を動かし，
外側の繰返し（k）の1回ごとに，start・比べた要素番号の組・交換した組・処理後の data を，トレース表の1行として出力する。
最後に，正解の選択肢（イ）だけが条件を満たすことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, mod  # noqa: E402


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


data = Array([6, 2, 5, 1, 4, 3])
snap = {}


def odd_even_sort():
    n = data.length
    for k in range(1, n + 1):
        start = 1 if mod(k, 2) == 1 else 2
        pairs, swapped = [], []
        for j in range(start, n, 2):  # j を start から n − 1 まで 2 ずつ増やす
            pairs.append(f"({j}, {j + 1})")
            if data[j] > data[j + 1]:
                data[j], data[j + 1] = data[j + 1], data[j]
                swapped.append(f"({j}, {j + 1})")
        snap[k] = fmt(data)
        emit([k, start, " ".join(pairs), " ".join(swapped) or "なし", fmt(data)])


odd_even_sort()
sorted_str = "{1, 2, 3, 4, 5, 6}"
a = snap[2]
b = min(k for k, s in snap.items() if s == sorted_str)
assert a == "{2, 1, 6, 3, 5, 4}" and b == 5

choices = {
    "ア": ("{2, 6, 1, 5, 3, 4}", 5),
    "イ": ("{2, 1, 6, 3, 5, 4}", 5),
    "ウ": ("{2, 1, 6, 3, 5, 4}", 6),
    "エ": ("{2, 1, 4, 3, 5, 6}", 4),
    "オ": ("{2, 1, 6, 3, 5, 4}", 4),
}
ok = [c for c, (x, y) in choices.items() if x == a and y == b]
assert ok == ["イ"], ok
