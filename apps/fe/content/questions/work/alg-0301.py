"""
alg-0301（二つの整列済みの配列から一つずつ選んだ和が目標に最も近くなる組を，一方は先頭から・他方は末尾から動かして探す）のトレース表を作るプログラム。
空欄 a・b に正解を入れて closest({4, 10, 14, 21, 24}, {3, 15, 23, 25, 29}, 30) を動かし，
★の行を実行するごとの i，j，sum，diff，best をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての組を調べた結果（総当たり）と常に一致し，c・d の値とも合うことを assert で確かめます。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_LT = "sum < target"
A_GT = "sum > target"
B_AND = "(i ≦ aの要素数) and (j ≧ 1)"
B_OR = "(i ≦ aの要素数) or (j ≧ 1)"


def closest(a_values, b_values, target, ca, cb, trace=False):
    """擬似言語の closest を書き直したもの。(戻り値, ★の行の実行回数, 最後に求めた diff) を返す"""
    a = Array(a_values)
    b = Array(b_values)
    i, j = 1, b.length
    best = -1
    count = 0
    diff = None
    while (i <= a.length and j >= 1) if cb == B_AND else (i <= a.length or j >= 1):
        total = a[i] + b[j]  # ★（範囲の外を読むと PseudoIndexError）
        count += 1
        diff = total - target
        if diff < 0:
            diff = -diff
        if best == -1 or diff < best:
            best = diff
        if trace:
            emit([i, j, total, diff, best])
        if total == target:
            return 0, count, diff
        elif (total < target) if ca == A_LT else (total > target):
            i += 1
        else:
            j -= 1
    return best, count, diff


def safe(a, b, t, ca, cb):
    try:
        return closest(a, b, t, ca, cb)
    except PseudoIndexError:
        return ("error", "error", "error")


def brute(a, b, t):
    return min(abs(x + y - t) for x in a for y in b)


A = [4, 10, 14, 21, 24]
B = [3, 15, 23, 25, 29]
T = 30
assert closest(A, B, T, A_LT, B_AND, trace=True)[:2] == (1, 9)
assert brute(A, B, T) == 1


def always_correct(ca, cb):
    """いろいろな昇順の配列と目標で，総当たりの結果と一致するか"""
    pool = [1, 4, 6, 9, 13]
    for na in range(1, 4):
        for nb in range(1, 4):
            for xs in itertools.combinations(pool, na):
                for ys in itertools.combinations(pool, nb):
                    for t in range(0, 30):
                        if safe(list(xs), list(ys), t, ca, cb)[0] != brute(xs, ys, t):
                            return False
    return True


CHOICES = {
    "ア": (A_GT, B_AND, 9, 1),
    "イ": (A_LT, B_OR, 9, 1),
    "ウ": (A_LT, B_AND, 8, 1),
    "エ": (A_LT, B_AND, 9, 1),
    "オ": (A_LT, B_AND, 9, 3),
}


def ok(ca, cb, c, d):
    r = safe(A, B, T, ca, cb)
    return always_correct(ca, cb) and r[1] == c and r[0] == d


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
# ア：和が大きいときに i を進めると，和が目標から離れていく（★は5回，戻り値は3）
assert not always_correct(A_GT, B_AND) and safe(A, B, T, A_GT, B_AND)[:2] == (3, 5)
# イ：or にすると，i が a の要素数を超えた後も★の行を実行し，範囲の外を読む
assert safe(A, B, T, A_LT, B_OR)[0] == "error"
# オ：3 は，最後に調べた組（24 と 3）の差
assert closest(A, B, T, A_LT, B_AND)[2] == 3
