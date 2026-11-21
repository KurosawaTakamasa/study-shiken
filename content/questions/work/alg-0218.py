"""
alg-0218（的の中心からの距離で得点を決める：距離の2乗と半径の2乗を比べる）のトレース表を作るプログラム。
空欄 a，b に正解（d ≦ r[k] × r[k]，k を 1 から 3 まで 1 ずつ増やす）を入れて，問題文の5本の矢について score を呼び出し，
1本ごとに x・y・dx・dy・d・得点・それまでの合計を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，平方根を使って距離を求める方法と同じ結果になり，
記述中の合計とも一致することを assert で確かめます（print はしません）。
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

CX, CY = 5, 5
R = Array([3, 5, 8])
PT = Array([10, 5, 1])
SHOTS = [(8, 5), (8, 9), (7, 7), (11, 0), (12, 11)]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "d ≦ r[k] × r[k]": lambda d, dx, dy, k: d <= R[k] * R[k],
    "d < r[k] × r[k]": lambda d, dx, dy, k: d < R[k] * R[k],
    "d ≦ r[k]": lambda d, dx, dy, k: d <= R[k],
    "abs(dx) + abs(dy) ≦ r[k]": lambda d, dx, dy, k: abs(dx) + abs(dy) <= R[k],
}
B = {
    "k を 1 から 3 まで 1 ずつ増やす": [1, 2, 3],
    "k を 3 から 1 まで 1 ずつ減らす": [3, 2, 1],
}


def score(x, y, a, b):
    dx = x - CX
    dy = y - CY
    d = dx * dx + dy * dy
    for k in B[b]:
        if A[a](d, dx, dy, k):
            return PT[k]
    return 0


def expected(x, y):
    """平方根で中心からの距離を求めて区画を決める（確かめ用の別の方法）。円周上は内側の区画"""
    dist = math.hypot(x - CX, y - CY)
    for k in range(1, 4):
        if dist <= R[k] + 1e-9:
            return PT[k]
    return 0


def total(a, b, trace=False):
    s = 0
    for x, y in SHOTS:
        p = score(x, y, a, b)
        s += p
        if trace:
            dx, dy = x - CX, y - CY
            emit([f"({x}, {y})", dx, dy, dx * dx + dy * dy, p, s])
    return s


OK_A, OK_B = "d ≦ r[k] × r[k]", "k を 1 から 3 まで 1 ずつ増やす"
CORRECT = total(OK_A, OK_B, trace=True)
assert CORRECT == 26

CHOICES = {
    "ア": ("d < r[k] × r[k]", OK_B, 17),
    "イ": (OK_A, OK_B, 26),
    "ウ": ("d ≦ r[k]", OK_B, 1),
    "エ": ("abs(dx) + abs(dy) ≦ r[k]", OK_B, 16),
    "オ": (OK_A, "k を 3 から 1 まで 1 ずつ減らす", 4),
    "カ": (OK_A, OK_B, 17),
}
# 各選択肢の合計は，その選択肢の a，b を入れたプログラムの合計（カだけは円周上の点を外側に数えた計算の誤り）
for c, (a, b, t) in CHOICES.items():
    if c != "カ":
        assert total(a, b) == t, (c, total(a, b))

# 正しく区画を決められる a，b の組合せは一つだけ（格子点を広く調べる）
GRID = [(x, y) for x in range(-6, 17) for y in range(-6, 17)]
good = {(a, b) for a in A for b in B if all(score(x, y, a, b) == expected(x, y) for x, y in GRID)}
assert good == {(OK_A, OK_B)}
assert [c for c, (a, b, t) in CHOICES.items() if (a, b) in good and t == CORRECT] == ["イ"]
