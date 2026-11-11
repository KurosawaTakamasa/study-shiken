"""
alg-0119（間隔を空けた挿入ソート：シェルソートの1回分）のトレース表を作るプログラム。
大域の配列 data ← {6, 9, 2, 8, 4, 1, 5, 3} に対して gapSort(3) を動かし，
外側の繰返し（i）の1回ごとに，key・ずらした回数の累計 moved・処理後の data を，トレース表の1行として出力する。
最後に，正解の選択肢（ウ）だけが「a：処理後の data，b：戻り値」を満たすことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array  # noqa: E402


def fmt(arr):
    """配列を擬似言語の書き方 {1, 2, 3} の文字列にする"""
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


data = Array([6, 9, 2, 8, 4, 1, 5, 3])


def gap_sort(h):
    moved = 0
    for i in range(h + 1, data.length + 1):
        key = data[i]
        j = i - h
        while j >= 1:
            if data[j] <= key:
                break  # 繰返し処理を終了する
            data[j + h] = data[j]
            moved += 1
            j = j - h
        data[j + h] = key
        emit([i, key, moved, fmt(data)])
    return moved


result = gap_sort(3)
final = fmt(data)
assert final == "{5, 3, 1, 6, 4, 2, 8, 9}" and result == 6

choices = {
    "ア": ("{2, 6, 9, 1, 4, 8, 3, 5}", 6),
    "イ": ("{5, 3, 1, 6, 4, 2, 8, 9}", 4),
    "ウ": ("{5, 3, 1, 6, 4, 2, 8, 9}", 6),
    "エ": ("{1, 2, 3, 4, 5, 6, 8, 9}", 19),
}
ok = [c for c, (a, b) in choices.items() if a == final and b == result]
assert ok == ["ウ"], ok
