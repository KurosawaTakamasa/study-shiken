"""
alg-0229（高さの異なる壁の間にたまる水の量：左側の最大と右側の最大を先に求める）のトレース表を作るプログラム。
空欄 a，b に正解（i を n − 1 から 1 まで 1 ずつ減らす　と　min(leftMax[i], rightMax[i]) − h[i]）を入れて
trapWater({2, 0, 4, 1, 0, 3, 1, 2}) を動かし，最後の繰返しで位置 i を1つ調べるたびに，
i・h[i]・leftMax[i]・rightMax[i]・その位置の水の量・total を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての位置を一つずつ調べる別の方法の結果と一致し，
誤りの選択肢が，それぞれのよくある間違いから出てくる値であることを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_DOWN = "i を n − 1 から 1 まで 1 ずつ減らす"
A_UP = "i を 1 から n − 1 まで 1 ずつ増やす"
B_MIN = "min(leftMax[i], rightMax[i]) − h[i]"
B_MAX = "max(leftMax[i], rightMax[i]) − h[i]"


def trap_water(values, a, b, trace=False):
    """問題のプログラムを，空欄 a，b を差し替えられるようにして動かす"""
    h = Array(values)
    n = h.length
    left_max = Array.of_length(n, 0)
    right_max = Array.of_length(n, 0)
    left_max[1] = h[1]
    for i in range(2, n + 1):
        left_max[i] = max(left_max[i - 1], h[i])
    right_max[n] = h[n]
    order = range(n - 1, 0, -1) if a == A_DOWN else range(1, n)
    for i in order:
        right_max[i] = max(right_max[i + 1], h[i])
    total = 0
    for i in range(1, n + 1):
        if b == B_MIN:
            w = min(left_max[i], right_max[i]) - h[i]
        else:
            w = max(left_max[i], right_max[i]) - h[i]
        total = total + w
        if trace:
            emit([i, h[i], left_max[i], right_max[i], w, total])
    return total


def brute(values):
    """確かめ用の別の方法：位置ごとに，左右それぞれの最も高い壁をその場で探して水の量を足す"""
    n = len(values)
    total = 0
    for i in range(n):
        level = min(max(values[: i + 1]), max(values[i:]))
        total += level - values[i]
    return total


def neighbor_only(values):
    """誤り：両隣の壁だけと比べる（低い方の隣の高さまでたまると考える）"""
    return sum(max(0, min(values[i - 1], values[i + 1]) - values[i]) for i in range(1, len(values) - 1))


def with_ends(values):
    """誤り：両端の位置にも，もう一方の側で最も高い壁の高さまで水がたまると考える"""
    n = len(values)
    return brute(values) + max(0, max(values[1:]) - values[0]) + max(0, max(values[:-1]) - values[-1])


H = [2, 0, 4, 1, 0, 3, 1, 2]
CORRECT = trap_water(H, A_DOWN, B_MIN, trace=True)
assert CORRECT == 8 == brute(H)

CHOICES = {
    "ア": (A_DOWN, B_MAX, 19),
    "イ": (A_DOWN, B_MIN, 4),
    "ウ": (A_DOWN, B_MIN, 8),
    "エ": (A_DOWN, B_MIN, 12),
    "オ": (A_UP, B_MIN, 8),
}
# 誤りの選択肢の値が，それぞれの間違いから出てくることを確かめる
assert neighbor_only(H) == CHOICES["イ"][2]
assert trap_water(H, A_DOWN, B_MAX) == CHOICES["ア"][2]
assert trap_water(H, A_UP, B_MIN) == 1  # オ の a では右側の最大が正しく求まらず，戻り値は 8 にならない
assert with_ends(H) == CHOICES["エ"][2]


def program_ok(a, b):
    """いろいろな高さの並びで，プログラムが確かめ用の方法と同じ値を返すか"""
    rnd = random.Random(229)
    cases = [list(t) for n in range(1, 6) for t in itertools.product(range(4), repeat=n)]
    cases += [[rnd.randint(0, 9) for _ in range(rnd.randint(1, 12))] for _ in range(300)]
    try:
        return all(trap_water(c, a, b) == brute(c) for c in cases)
    except PseudoIndexError:
        return False


ok = [k for k, (a, b, c) in CHOICES.items() if program_ok(a, b) and trap_water(H, a, b) == c]
assert ok == ["ウ"], ok
