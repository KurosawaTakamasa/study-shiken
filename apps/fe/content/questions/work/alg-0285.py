"""
alg-0285（整列済みの配列で，値以上になる最初の位置と，値を超える最初の位置を二分探索で求めて個数を得る）の
トレース表を作るプログラム。
空欄 a・b に正解（<，≦）を入れて countOf({1, 2, 4, 4, 4, 4, 4, 6, 7, 8, 9, 9}, 4) を動かし，
mid を求めるたびの「何回目・lo・hi・mid・data[mid]・次の lo・次の hi」をトレース表の1行として出力します。
あわせて，a・b の4通りの組合せについて，ランダムに作った多数の配列で個数が正しいのは（<，≦）だけであること，
c（mid を求める回数）が解答群の値と合うことを assert で確かめます。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

LT = "<"
LE = "≦"
CMP = {LT: lambda u, v: u < v, LE: lambda u, v: u <= v}


def count_of(values, x, a, b, trace=False, reset_lo=False):
    """擬似言語の countOf を書き直したもの。（戻り値，mid を求めた回数）を返す。
    reset_lo=True は「2回目の探索で lo を 1 に戻す」と読み誤ったときの回数を調べるためのもの"""
    data = Array(list(values))
    n = data.length
    times = 0
    lo = 1
    hi = n + 1
    first = 0
    for phase, op in ((1, a), (2, b)):
        if phase == 2:
            first = lo
            if reset_lo:
                lo = 1
            hi = n + 1
        while lo < hi:
            mid = (lo + hi) // 2
            times += 1
            row = [str(times), str(lo), str(hi), str(mid), str(data[mid])]
            if CMP[op](data[mid], x):
                lo = mid + 1
            else:
                hi = mid
            if trace:
                print(json.dumps(row + [str(lo), str(hi)], ensure_ascii=False))
    return lo - first, times


DATA = [1, 2, 4, 4, 4, 4, 4, 6, 7, 8, 9, 9]
X = 4
assert count_of(DATA, X, LT, LE, trace=True) == (5, 7)

# 4通りの組合せのうち，どの配列・どの値でも個数が正しいのは（<，≦）だけ
random.seed(20261213)
always = {(a, b): True for a in (LT, LE) for b in (LT, LE)}
for _ in range(3000):
    n = random.randint(0, 12)
    arr = sorted(random.randint(1, 6) for _ in range(n))
    x = random.randint(0, 7)
    for key in always:
        if count_of(arr, x, key[0], key[1])[0] != arr.count(x):
            always[key] = False
assert [k for k, v in always.items() if v] == [(LT, LE)]

# c の値（mid を求める回数）
assert count_of(DATA, X, LT, LT)[1] == 8
assert count_of(DATA, X, LE, LT)[1] == 7
assert count_of(DATA, X, LE, LE)[1] == 7
assert count_of(DATA, X, LT, LE, reset_lo=True)[1] == 8  # ウ：2回目の探索を lo = 1 から始めると考えた

CHOICES = {
    "ア": (LT, LT, 8),
    "イ": (LT, LE, 7),
    "ウ": (LT, LE, 8),
    "エ": (LE, LT, 7),
    "オ": (LE, LE, 7),
}
ok = [k for k, (a, b, c) in CHOICES.items() if always[(a, b)] and count_of(DATA, X, a, b)[1] == c]
assert ok == ["イ"]
