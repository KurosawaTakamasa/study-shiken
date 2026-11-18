"""
alg-0165（二次元の累積和による長方形の範囲の合計）のトレース表を作るプログラム。
空欄 a，b に正解を入れて makeSum を動かし，できた二次元配列 s の各行を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，範囲の要素を全て足す方法と同じ結果になることを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D

EXAMPLE = [[3, 1, 4, 1], [5, 9, 2, 6], [5, 3, 5, 8]]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "s[i, j + 1] + s[i + 1, j] − s[i, j]": lambda s, i, j: s[i, j + 1] + s[i + 1, j] - s[i, j],
    "s[i, j + 1] + s[i + 1, j] + s[i, j]": lambda s, i, j: s[i, j + 1] + s[i + 1, j] + s[i, j],
    "s[i, j + 1] + s[i + 1, j]": lambda s, i, j: s[i, j + 1] + s[i + 1, j],
}
B = {
    "s[r1, c1]": lambda s, r1, c1: s[r1, c1],
    "s[r1 + 1, c1 + 1]": lambda s, r1, c1: s[r1 + 1, c1 + 1],
}


def make_sum(rows, a):
    m = len(rows)
    n = len(rows[0])
    arr = Array2D(rows)
    s = Array2D.of_size(m + 1, n + 1, 0)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            s[i + 1, j + 1] = arr[i, j] + A[a](s, i, j)
    return s


def rect_sum(s, r1, c1, r2, c2, b):
    return s[r2 + 1, c2 + 1] - s[r1, c2 + 1] - s[r2 + 1, c1] + B[b](s, r1, c1)


s = make_sum(EXAMPLE, "s[i, j + 1] + s[i + 1, j] − s[i, j]")
for row in s.to_lists():
    emit(row)
assert rect_sum(s, 2, 2, 3, 3, "s[r1, c1]") == 19


def brute(rows, r1, c1, r2, c2):
    return sum(rows[i - 1][j - 1] for i in range(r1, r2 + 1) for j in range(c1, c2 + 1))


CHOICES = {
    "ア": ("s[i, j + 1] + s[i + 1, j] − s[i, j]", "s[r1, c1]"),
    "イ": ("s[i, j + 1] + s[i + 1, j] − s[i, j]", "s[r1 + 1, c1 + 1]"),
    "ウ": ("s[i, j + 1] + s[i + 1, j] + s[i, j]", "s[r1, c1]"),
    "エ": ("s[i, j + 1] + s[i + 1, j]", "s[r1, c1]"),
    "オ": ("s[i, j + 1] + s[i + 1, j] + s[i, j]", "s[r1 + 1, c1 + 1]"),
    "カ": ("s[i, j + 1] + s[i + 1, j]", "s[r1 + 1, c1 + 1]"),
}

rng = random.Random(165)
def random_matrix():
    m, n = rng.randint(1, 5), rng.randint(1, 5)
    return [[rng.randint(0, 9) for _ in range(n)] for _ in range(m)]


MATS = [EXAMPLE] + [random_matrix() for _ in range(50)]


def ok(a, b):
    for rows in MATS:
        s = make_sum(rows, a)
        m, n = len(rows), len(rows[0])
        for r1 in range(1, m + 1):
            for r2 in range(r1, m + 1):
                for c1 in range(1, n + 1):
                    for c2 in range(c1, n + 1):
                        if rect_sum(s, r1, c1, r2, c2, b) != brute(rows, r1, c1, r2, c2):
                            return False
    return True


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
