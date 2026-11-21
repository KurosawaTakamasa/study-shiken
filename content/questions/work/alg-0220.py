"""
alg-0220（三種類の品物をちょうどの金額で買う組合せの数え上げ）のトレース表を作るプログラム。
空欄 a，b に正解（total ÷ p の商，rest mod r が 0 と等しい）を入れて countWays(600) を動かし，
cnt が増えるたびに i・j・rest・k（三つ目の品物の個数）・cnt を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，三重の繰返しで全ての個数を調べる方法と同じ結果になること，
誤りの選択肢の値がどの誤解から来るかを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod

P, Q, R = 120, 80, 50
TOTAL = 600

A = {
    "total ÷ p の商": lambda total, p: div(total, p),
    "total ÷ p の商 − 1": lambda total, p: div(total, p) - 1,
}
B = {
    "rest mod r が 0 と等しい": lambda rest, r: mod(rest, r) == 0,
    "rest ≧ 0": lambda rest, r: rest >= 0,
}


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def count_ways(total, a, b, p=P, q=Q, r=R, trace=False):
    cnt = 0
    for i in range(0, A[a](total, p) + 1):
        for j in range(0, div(total - p * i, q) + 1):
            rest = total - p * i - q * j
            if B[b](rest, r):
                cnt += 1
                if trace:
                    emit([i, j, rest, div(rest, r), cnt])
    return cnt


def brute(total, p=P, q=Q, r=R, at_least_one=False):
    """三重の繰返しで全ての個数を調べる（確かめ用の別の方法）"""
    lo = 1 if at_least_one else 0
    return sum(1 for i in range(lo, total // p + 1) for j in range(lo, total // q + 1)
               for k in range(lo, total // r + 1) if p * i + q * j + r * k == total)


OK_A, OK_B = "total ÷ p の商", "rest mod r が 0 と等しい"
CORRECT = count_ways(TOTAL, OK_A, OK_B, trace=True)
assert CORRECT == brute(TOTAL)

V_MINUS = count_ways(TOTAL, "total ÷ p の商 − 1", OK_B)
V_ALL = count_ways(TOTAL, OK_A, "rest ≧ 0")
V_ONE = brute(TOTAL, at_least_one=True)
V_BOTH = count_ways(TOTAL, "total ÷ p の商 − 1", "rest ≧ 0")
CHOICES = {
    "ア": ("total ÷ p の商 − 1", OK_B, V_MINUS),
    "イ": (OK_A, "rest ≧ 0", V_ALL),
    "ウ": (OK_A, OK_B, V_ONE),
    "エ": (OK_A, OK_B, CORRECT),
    "オ": ("total ÷ p の商 − 1", "rest ≧ 0", V_BOTH),
}
VALUES = {c: v[2] for c, v in CHOICES.items()}
assert VALUES == {"ア": 6, "イ": 27, "ウ": 2, "エ": 7, "オ": 26}
assert len(set(VALUES.values())) == 5

# 乱数で作った単価と金額で，別の方法と常に一致する a，b の組合せが正解だけであることを確かめる
random.seed(220)
TESTS = [(TOTAL, P, Q, R)] + [(random.randint(0, 60), random.randint(1, 9), random.randint(1, 9),
                               random.randint(1, 9)) for _ in range(300)]
good = {(a, b) for a in A for b in B
        if all(count_ways(t, a, b, p, q, r) == brute(t, p, q, r) for t, p, q, r in TESTS)}
assert good == {(OK_A, OK_B)}
assert [c for c, (a, b, v) in CHOICES.items() if (a, b) in good and v == CORRECT] == ["エ"]
