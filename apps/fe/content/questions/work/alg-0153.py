"""
alg-0153（回転した整列済み配列の二分探索）のトレース表を作るプログラム。
関数 rotSearch の空欄 a に正解（(data[mid] < target) and (target ≦ data[hi])）を入れて
rotSearch({26, 31, 35, 4, 8, 13, 17, 22}, 17) を動かし，while の繰返しの1回ごとに，
lo・hi・mid・data[mid]・昇順の側・更新内容を，トレース表の1行として JSON の配列で出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div

DATA = [26, 31, 35, 4, 8, 13, 17, 22]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


CONDS = {
    "(data[lo] ≦ target) and (target < data[mid])": lambda d, lo, mid, hi, t: d[lo] <= t and t < d[mid],
    "(data[mid] < target) and (target ≦ data[hi])": lambda d, lo, mid, hi, t: d[mid] < t and t <= d[hi],
    "(data[mid] < target) and (target ≦ data[lo])": lambda d, lo, mid, hi, t: d[mid] < t and t <= d[lo],
    "(data[mid] ≦ target) and (target < data[hi])": lambda d, lo, mid, hi, t: d[mid] <= t and t < d[hi],
}


def rot_search(data, target, cond, trace=False):
    """戻り値：（return の値，mid の値の並び）"""
    lo = 1
    hi = data.length
    mids = []
    while lo <= hi:
        mid = div(lo + hi, 2)
        mids.append(mid)
        if data[mid] == target:
            if trace:
                emit([lo, hi, mid, data[mid], "－", f"一致：{mid} を返す"])
            return mid, mids
        before = (lo, hi)
        if data[lo] <= data[mid]:
            side = "左（data[lo] 〜 data[mid]）"
            if data[lo] <= target and target < data[mid]:
                hi = mid - 1
                act = f"hi ← {hi}"
            else:
                lo = mid + 1
                act = f"lo ← {lo}"
        else:
            side = "右（data[mid] 〜 data[hi]）"
            if cond(data, lo, mid, hi, target):
                lo = mid + 1
                act = f"lo ← {lo}"
            else:
                hi = mid - 1
                act = f"hi ← {hi}"
        if trace:
            emit([before[0], before[1], mid, data[mid], side, act])
    return -1, mids


A = "(data[mid] < target) and (target ≦ data[hi])"
assert rot_search(Array(DATA), 17, CONDS[A], trace=True) == (7, [4, 6, 7])

CHOICES = {
    "ア": ("(data[lo] ≦ target) and (target < data[mid])", "4, 2, 3"),
    "イ": ("(data[mid] < target) and (target ≦ data[lo])", "4, 6, 7"),
    "ウ": ("(data[mid] < target) and (target ≦ data[hi])", "4, 7"),
    "エ": ("(data[mid] ≦ target) and (target < data[hi])", "4, 6, 7"),
    "オ": ("(data[mid] < target) and (target ≦ data[hi])", "4, 6, 7"),
}


def ok(a, b):
    # 条件1：回転のしかたを変えた配列で，ある値は全て正しい位置を，ない値は −1 を返す
    base = sorted(DATA)
    for r in range(len(base)):
        arr = base[r:] + base[:r]
        for t in range(0, 40):
            expect = arr.index(t) + 1 if t in arr else -1
            if rot_search(Array(arr), t, CONDS[a])[0] != expect:
                return False
    # 条件2：rotSearch(data, 17) で mid が取る値の並びが b
    return ", ".join(str(m) for m in rot_search(Array(DATA), 17, CONDS[a])[1]) == b


assert [k for k, v in CHOICES.items() if ok(*v)] == ["オ"]
