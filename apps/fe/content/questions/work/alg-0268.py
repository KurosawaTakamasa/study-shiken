"""
alg-0268（0・1・2 の3種類の値を，3つの位置を動かしながら1回の走査で整列する）のトレース表を作るプログラム。
空欄 a，b に正解（mid ≦ high，high ← high − 1）を入れて sortThree({1, 2, 0, 2, 1, 0}) を動かし，
while の1回の繰返しが終わるごとの 調べた値 data[mid]・行った処理・low・mid・high・data を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，要素数1〜7の全ての 0・1・2 の並びを正しく昇順に並べることを
assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


COND = {
    "mid ≦ high": lambda mid, high: mid <= high,
    "mid < high": lambda mid, high: mid < high,
}
# b：data[mid] が 2 のとき，data[mid] と data[high] を入れ替えた後に行う処理
UPDATE = {
    "high ← high − 1": (0, -1),                     # (mid の増分, high の増分)
    "mid ← mid + 1，high ← high − 1": (1, -1),
}


def sort_three(values, a, b, trace=False):
    data = Array(values)
    low, mid, high = 1, 1, data.length
    while COND[a](mid, high):
        v = data[mid]
        if v == 0:
            data[low], data[mid] = data[mid], data[low]
            low, mid = low + 1, mid + 1
            act = "data[low] と入替え"
        elif v == 1:
            mid = mid + 1
            act = "なし"
        else:
            data[mid], data[high] = data[high], data[mid]
            dm, dh = UPDATE[b]
            mid, high = mid + dm, high + dh
            act = "data[high] と入替え"
        if trace:
            emit([v, act, low, mid, high, fmt(data)])
    return data.to_list()


CA, CB = "mid ≦ high", "high ← high − 1"
EX = [1, 2, 0, 2, 1, 0]
assert sort_three(EX, CA, CB, trace=True) == sorted(EX)

CHOICES = {
    "ア": ("mid ≦ high", "high ← high − 1"),
    "イ": ("mid ≦ high", "mid ← mid + 1，high ← high − 1"),
    "ウ": ("mid < high", "high ← high − 1"),
    "エ": ("mid < high", "mid ← mid + 1，high ← high − 1"),
}
ALL = [list(p) for n in range(1, 8) for p in itertools.product([0, 1, 2], repeat=n)]


def ok(a, b):
    return all(sort_three(p, a, b) == sorted(p) for p in ALL)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
# 誤りの選択肢が失敗する例（choiceNotes の根拠）
assert sort_three([1, 2, 0], *CHOICES["イ"]) == [1, 0, 2]
assert sort_three([1, 0], *CHOICES["ウ"]) == [1, 0]
assert sort_three([1, 0], *CHOICES["エ"]) == [1, 0]
# トレース表の例では，誤りの選択肢でもたまたま正しく並ぶ（例を1つ試すだけでは見分けられない）
assert all(sort_three(EX, *CHOICES[k]) == sorted(EX) for k in ["イ", "ウ", "エ"])
