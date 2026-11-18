"""
alg-0174（山の形に並んだ配列の頂上を二分探索で求める）のトレース表を作るプログラム。
空欄 a，b に正解（mid + 1，mid）を入れて peak({2, 5, 8, 11, 9, 6, 4, 3, 1}) を動かし，
while の繰返しごとに lo・hi・mid・a[mid]・a[mid + 1]・更新後の lo と hi を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての山の形の配列で最大値の要素番号を返すことを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError, div


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {"mid + 1": lambda m: m + 1, "mid": lambda m: m, "mid − 1": lambda m: m - 1}
B = {"mid": lambda m: m, "mid − 1": lambda m: m - 1, "mid + 1": lambda m: m + 1}


def peak(values, a_expr, b_expr, cond="<", trace=False):
    a = Array(values)
    lo, hi = 1, a.length
    count = 0
    while lo < hi:
        count += 1
        if count > 100:
            return "終わらない"
        mid = div(lo + hi, 2)
        x, y = a[mid], a[mid + 1]
        if (x < y) if cond == "<" else (x > y):
            nlo, nhi = A[a_expr](mid), hi
        else:
            nlo, nhi = lo, B[b_expr](mid)
        if trace:
            emit([lo, hi, mid, x, y, nlo, nhi])
        lo, hi = nlo, nhi
    return lo


EXAMPLE = [2, 5, 8, 11, 9, 6, 4, 3, 1]
assert peak(EXAMPLE, "mid + 1", "mid", trace=True) == 4


def mountains():
    """要素数1〜8の山の形の配列（増えてから減る。片方がなくてもよい）を作る"""
    rng = random.Random(174)
    out = []
    for n in range(1, 9):
        for top in range(1, n + 1):
            for _ in range(15):
                vals = sorted(rng.sample(range(1, 60), n))
                big = vals[-1]
                rest = vals[:-1]
                rng.shuffle(rest)
                left = sorted(rest[: top - 1])
                right = sorted(rest[top - 1:], reverse=True)
                out.append(left + [big] + right)
    return out


def safe(values, a, b, cond="<"):
    try:
        return peak(values, a, b, cond)
    except PseudoIndexError:
        return "エラー"


CHOICES = {
    "ア": ("<", "mid", "mid"),
    "イ": ("<", "mid", "mid − 1"),
    "ウ": ("<", "mid − 1", "mid"),
    "エ": ("<", "mid + 1", "mid − 1"),
    "オ": ("<", "mid + 1", "mid + 1"),
    "カ": ("<", "mid + 1", "mid"),
}
CASES = mountains()


def ok(cond, a, b):
    return all(safe(v, a, b, cond) == v.index(max(v)) + 1 for v in CASES)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["カ"]

# 誤りの選択肢が，例の配列でどうなるか（解説の choiceNotes の根拠）
assert safe(EXAMPLE, "mid", "mid") == "終わらない"
assert safe([1, 2, 3], "mid", "mid − 1") == "終わらない"
assert safe([5, 3, 1], "mid + 1", "mid + 1") == "終わらない"
assert safe([1, 3, 2], "mid + 1", "mid − 1") == 1
