# alg-0264：一つの配列でパスカルの三角形の n 段目を求める pascalRow
from math import comb

from pseudo import Array, report


def pascal_row(n, a, b):
    c = Array([0] * (n + 1))
    c[1] = 1
    for i in range(2, n + 2):
        for j in a(i):
            c[j] = b(c, j)
    return c.to_list()


UP = lambda i: range(2, i + 1)
DOWN = lambda i: range(i, 1, -1)
BM = lambda c, j: c[j] + c[j - 1]
BP = lambda c, j: c[j] + c[j + 1]
OPTIONS = {"ア": (UP, BM), "イ": (UP, BP), "ウ": (DOWN, BM), "エ": (DOWN, BP)}
NS = [0, 1, 2, 3, 4, 6]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [pascal_row(n, a, b) for n in NS]
        exp = [[comb(n, k) for k in range(n + 1)] for n in NS]
        ok = got == exp
        notes[mark] = f"結果 {got}"
    except Exception as ex:
        ok, notes[mark] = False, f"実行時エラー：{ex}"
    if ok:
        correct.append(mark)
report(correct, notes)
