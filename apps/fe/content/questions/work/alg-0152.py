"""
alg-0152（二分探索による最小の積載量の決定）のトレース表を作るプログラム。
関数 minCap の空欄に正解（a：hi ← mid，b：lo ← mid + 1）を入れて minCap({4, 8, 3, 6, 5, 2, 7}, 3) を動かし，
while の繰返しの1回ごとに，lo・hi・mid・trucks(w, mid) の値と，更新後の lo・hi を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div

W = [4, 8, 3, 6, 5, 2, 7]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def trucks(w, cap):
    cnt = 1
    load = 0
    for i in range(1, w.length + 1):
        if load + w[i] > cap:
            cnt += 1
            load = 0
        load += w[i]
    return cnt


def min_cap(w, k, a, b, trace=False, limit=100):
    """a：trucks(w, mid) ≦ k のときの処理，b：そうでないときの処理（"hi=mid","hi=mid-1","lo=mid+1","lo=mid"）
    戻り値：（return の値，trucks の呼出し回数）。止まらないときは None"""
    lo = 0
    hi = 0
    for i in range(1, w.length + 1):
        lo = max(lo, w[i])
        hi += w[i]
    calls = 0
    while lo < hi:
        if calls >= limit:
            return None
        mid = div(lo + hi, 2)
        t = trucks(w, mid)
        calls += 1
        before = (lo, hi)
        op = a if t <= k else b
        if op == "hi=mid":
            hi = mid
        elif op == "hi=mid-1":
            hi = mid - 1
        elif op == "lo=mid+1":
            lo = mid + 1
        elif op == "lo=mid":
            lo = mid
        if trace:
            emit([before[0], before[1], mid, t, "≦ 3：hi ← mid" if t <= k else "> 3：lo ← mid + 1", lo, hi])
    return lo, calls


assert min_cap(Array(W), 3, "hi=mid", "lo=mid+1", trace=True) == (14, 4)


def best(w, k):
    """全ての積載量を順に試して求めた，正しい最小の積載量"""
    cap = max(w)
    while trucks(Array(w), cap) > k:
        cap += 1
    return cap


CHOICES = {
    "ア": ("hi=mid", "lo=mid+1", 3),
    "イ": ("hi=mid", "lo=mid+1", 4),
    "ウ": ("hi=mid-1", "lo=mid+1", 3),
    "エ": ("hi=mid-1", "lo=mid+1", 4),
    "オ": ("hi=mid", "lo=mid", 4),
}


def ok(a, b, c):
    # 条件1：いろいろな w と k で，正しい最小の積載量を返す（止まらない場合は誤り）
    for w in ([4, 8, 3, 6, 5, 2, 7], [1, 2, 3, 4, 5], [9, 1, 1, 1, 9], [5, 5, 5, 5], [3, 1, 4, 1, 5, 9, 2, 6]):
        for k in range(1, len(w) + 1):
            r = min_cap(Array(w), k, a, b)
            if r is None or r[0] != best(w, k):
                return False
    # 条件2：minCap({4, 8, 3, 6, 5, 2, 7}, 3) で trucks を呼び出す回数が c
    return min_cap(Array(W), 3, a, b)[1] == c


assert [key for key, v in CHOICES.items() if ok(*v)] == ["イ"]
