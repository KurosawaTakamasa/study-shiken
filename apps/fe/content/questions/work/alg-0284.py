"""
alg-0284（比べる間隔を縮めながら離れた要素を交換する整列）のトレース表を作るプログラム。
空欄 a に正解（(gap > 1) or (swapped = true)）を入れて combSort({35, 58, 41, 62, 23, 14}) を動かし，
while の繰返しを1回終えるごとの「何回目・gap・その回の交換の回数・data の内容」をトレース表の1行として出力します。
あわせて，a の3つの候補について「繰返しの回数」と「交換の回数の合計」を求め，
解答群のうち正解の「ア」だけが，プログラムの説明（間隔が 1 で，交換が1回も起きなくなるまで繰り返す）と
実行の結果の両方に合うことを assert で確かめます。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

A_OR = "(gap > 1) or (swapped = true)"
A_AND = "(gap > 1) and (swapped = true)"
A_GAP = "gap > 1"
COND = {
    A_OR: lambda gap, swapped: gap > 1 or swapped,
    A_AND: lambda gap, swapped: gap > 1 and swapped,
    A_GAP: lambda gap, swapped: gap > 1,
}


def comb_sort(values, a, trace=False):
    """擬似言語の combSort を書き直したもの。（整列後の内容，繰返しの回数，交換の回数の合計）を返す"""
    data = Array(list(values))
    n = data.length
    gap = n
    swapped = True
    loops = 0
    total = 0
    while COND[a](gap, swapped):
        gap = (gap * 10) // 13
        if gap < 1:
            gap = 1
        swapped = False
        count = 0
        for i in range(1, n - gap + 1):
            if data[i] > data[i + gap]:
                data[i], data[i + gap] = data[i + gap], data[i]
                swapped = True
                count += 1
        loops += 1
        total += count
        if trace:
            print(json.dumps([str(loops), str(gap), str(count), "，".join(str(v) for v in data)], ensure_ascii=False))
    return data.to_list(), loops, total


DATA = [35, 58, 41, 62, 23, 14]
assert comb_sort(DATA, A_OR, trace=True) == (sorted(DATA), 5, 6)
# a を and にすると，交換のなかった2回目（gap = 3）で終わり，整列されない
assert comb_sort(DATA, A_AND) == ([23, 14, 41, 62, 35, 58], 2, 2)
# a を gap > 1 だけにすると，gap が 1 の回を1回行って終わる（この配列ではたまたま整列される）
assert comb_sort(DATA, A_GAP) == (sorted(DATA), 4, 6)

# 正解の条件は，どの並びでも整列でき，最後の回は「gap = 1 で交換なし」になる
for n in range(1, 8):
    for perm in itertools.permutations(range(1, n + 1)):
        assert comb_sort(perm, A_OR)[0] == sorted(perm)
# gap > 1 だけでは整列されない並びがある（解説に載せる例）
assert comb_sort([3, 1, 4, 5, 6, 7, 2], A_GAP)[0] == [1, 3, 2, 4, 5, 6, 7]

CHOICES = {
    "ア": (A_OR, 5, 6),
    "イ": (A_OR, 6, 6),
    "ウ": (A_AND, 2, 2),
    "エ": (A_AND, 4, 6),
    "オ": (A_GAP, 4, 6),
}
ok = [k for k, (a, b, c) in CHOICES.items() if a == A_OR and comb_sort(DATA, a)[1:] == (b, c)]
assert ok == ["ア"]
