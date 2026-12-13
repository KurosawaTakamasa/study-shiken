"""
alg-0280（完全数の判定：約数の和を，平方根まで調べて求める）のトレース表を作るプログラム。
空欄 a に正解（i ≠ n ÷ i の商）を入れて，n ＝ 36 で関数 divSum を動かし，while の繰返しの1回ごとに，
i・n mod i・sum に加えた数・sum を，トレース表の1行として出力します。
あわせて，解答群のうち正解（イ）だけが「a が仕様どおりで，b が divSum(36) の戻り値と一致する」ことを
assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "i ≠ n ÷ i の商": lambda n, i: i != div(n, i),
    "i ≠ n mod i": lambda n, i: i != mod(n, i),
}


def div_sum(n, a, trace=False):
    s = 1
    i = 2
    while i * i <= n:
        added = []
        if mod(n, i) == 0:
            s = s + i
            added.append(i)
            if A[a](n, i):
                s = s + div(n, i)
                added.append(div(n, i))
        if trace:
            emit([i, mod(n, i), "，".join(map(str, added)) if added else "なし", s])
        i = i + 1
    return s


def is_perfect(n, a):
    return div_sum(n, a) == n


def expected(n):
    return sum(d for d in range(1, n) if n % d == 0)


CA = "i ≠ n ÷ i の商"
assert div_sum(36, CA, trace=True) == 55 == expected(36)


def ok(a):
    return all(div_sum(n, a) == expected(n) for n in range(2, 2000))


assert [n for n in range(2, 10000) if is_perfect(n, CA)] == [6, 28, 496, 8128]
AS = list(A)
CHOICES = {
    "ア": (AS[0], 49), "イ": (AS[0], 55), "ウ": (AS[0], 61),
    "エ": (AS[1], 49), "オ": (AS[1], 55), "カ": (AS[1], 61),
}
assert [k for k, (a, b) in CHOICES.items() if ok(a) and expected(36) == b] == ["イ"]
# 49：6 を1回も足さなかった場合，61：6 を2回足した場合（a を i ≠ n mod i にしたプログラムの戻り値でもある）
assert 55 - 6 == 49 and div_sum(36, AS[1]) == 61
assert div_sum(4, AS[1]) == 5 and expected(4) == 3
