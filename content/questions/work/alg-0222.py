"""
alg-0222（k番目に小さい値を，分割を繰り返して絞り込む探索）のトレース表を作るプログラム。
空欄 a，b に正解（hi ← p − 1，lo ← p + 1）を入れて，data ＝ {6, 9, 1, 7, 2, 4, 8, 5}，k ＝ 6 で select を動かし，
partition を呼び出すたびに，回数・lo・hi・基準値・p・partition の後の data をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，要素数1〜7の全ての並びと全ての k で k 番目に小さい値を返し，
かつ記述中の c（例での partition の呼出し回数と戻り値）が合っていることを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def partition(data, lo, hi):
    """
    問題文の partition：data[hi] を基準値とし，data[lo]〜data[hi] を
    「基準値より小さい値（元の順）・基準値・基準値より大きい値（元の順）」の順に並べ替え，基準値の位置を返す
    """
    pivot = data[hi]
    seg = [data[i] for i in range(lo, hi)]
    small = [x for x in seg if x < pivot]
    large = [x for x in seg if x > pivot]
    new = small + [pivot] + large
    for i, x in enumerate(new):
        data[lo + i] = x
    return lo + len(small)


class Endless(Exception):
    pass


def select(data, k, a, b, rows=None):
    lo, hi = 1, data.length
    calls = 0
    while lo < hi:
        if calls > 100:
            raise Endless()
        pivot = data[hi]
        p = partition(data, lo, hi)
        calls += 1
        if rows is not None:
            rows.append([calls, lo, hi, pivot, p, fmt(data.to_list())])
        if p == k:
            return data[p], calls
        elif k < p:
            lo, hi, k = UPDATE[a](lo, hi, k, p)
        else:
            lo, hi, k = UPDATE[b](lo, hi, k, p)
    return data[lo], calls


UPDATE = {
    "hi ← p − 1": lambda lo, hi, k, p: (lo, p - 1, k),
    "lo ← p + 1": lambda lo, hi, k, p: (p + 1, hi, k),
    "k ← k − p の後に lo ← p + 1": lambda lo, hi, k, p: (p + 1, hi, k - p),
}

EXAMPLE = [6, 9, 1, 7, 2, 4, 8, 5]
K = 6


def quicksort_calls(values):
    """全体を整列する（左右の両方を分割し続ける）ときの partition の呼出し回数（ウ の 5 回の根拠）"""
    data = Array(values)
    calls = 0

    def qs(lo, hi):
        nonlocal calls
        if lo < hi:
            p = partition(data, lo, hi)
            calls += 1
            qs(lo, p - 1)
            qs(p + 1, hi)

    qs(1, data.length)
    assert data.to_list() == sorted(values)
    return calls


def safe_select(values, k, a, b):
    try:
        return select(Array(values), k, a, b)
    except (Endless, PseudoIndexError):
        return None


if __name__ == "__main__":
    rows = []
    d = Array(EXAMPLE)
    assert select(d, K, "hi ← p − 1", "lo ← p + 1", rows) == (7, 3)
    for r in rows:
        emit(r)

    CHOICES = {
        "ア": ("lo ← p + 1", "hi ← p − 1", (3, 1)),
        "イ": ("hi ← p − 1", "lo ← p + 1", (3, 7)),
        "ウ": ("hi ← p − 1", "lo ← p + 1", (5, 7)),
        "エ": ("hi ← p − 1", "k ← k − p の後に lo ← p + 1", (3, 6)),
    }

    def ok(a, b, c):
        for n in range(1, 8):
            for perm in itertools.permutations(range(1, n + 1)):
                for k in range(1, n + 1):
                    r = safe_select(list(perm), k, a, b)
                    if r is None or r[0] != k:
                        return False
        r = safe_select(EXAMPLE, K, a, b)
        return r is not None and (r[1], r[0]) == c

    assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]

    # 誤答の c の値の根拠
    assert safe_select(EXAMPLE, K, "lo ← p + 1", "hi ← p − 1") == (1, 3)
    assert safe_select(EXAMPLE, K, "hi ← p − 1", "k ← k − p の後に lo ← p + 1") == (6, 3)
    assert quicksort_calls(EXAMPLE) == 5
