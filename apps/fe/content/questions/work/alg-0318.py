"""
alg-0318（隣り合わないように選んだ数の和の最大を求める再帰と，呼出しの回数）のトレース表を作るプログラム。
空欄 a・b に正解（p + 2，p + 1）を入れて best(1) を動かし，p ＝ 8，7，…，1 のそれぞれについて，
best(p) の戻り値と，best(p) を1回呼び出したときに best が呼び出される回数（その呼出し自身を含む）を
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，ランダムな配列で「選び方の総当たり」と一致し，
かつ戻り値（c）と呼出しの回数（d）とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError

import itertools
import random

V = Array([3, 8, 7, 1, 6, 9])


def best(v, p, a, b, counter):
    """擬似言語の best を書き直したもの。a・b は，再帰呼出しの引数を p から幾つ進めるか"""
    counter[0] += 1
    if p > v.length:
        return 0
    take = v[p] + best(v, p + a, a, b, counter)
    skip = best(v, p + b, a, b, counter)
    if take > skip:
        return take
    return skip


def run(v, a, b):
    counter = [0]
    return best(v, 1, a, b, counter), counter[0]


assert run(V, 2, 1) == (19, 41)

# トレース表：p の大きい方から（戻り値が決まる順）
for p in range(V.length + 2, 0, -1):
    counter = [0]
    r = best(V, p, 2, 1, counter)
    value = str(V[p]) if p <= V.length else "−"
    print(json.dumps([str(p), value, str(r), str(counter[0])], ensure_ascii=False))


def brute(values):
    """隣り合わない選び方を総当たりして，和の最大を求める（確かめ用の別の方法）"""
    n = len(values)
    result = 0
    for mask in itertools.product([0, 1], repeat=n):
        if all(not (mask[t] and mask[t + 1]) for t in range(n - 1)):
            result = max(result, sum(x for x, m in zip(values, mask) if m))
    return result


assert brute(list(V)) == 19


def always_correct(a, b):
    rnd = random.Random(20261213)
    for _ in range(300):
        values = [rnd.randint(1, 20) for _ in range(rnd.randint(1, 8))]
        if run(Array(values), a, b)[0] != brute(values):
            return False
    return True


# 選択肢：（a の進める数，b の進める数，c，d）
CHOICES = {
    "ア": (1, 1, 34, 127),
    "イ": (2, 1, 18, 41),
    "ウ": (2, 1, 19, 41),
    "エ": (2, 1, 19, 20),
    "オ": (2, 2, 16, 15),
}


def ok(a, b, c, d):
    return always_correct(a, b) and run(V, a, b) == (c, d)


assert [key for key, v in CHOICES.items() if ok(*v)] == ["ウ"]
# ア・オの c・d は，その a・b で動かしたときの値にしてある
assert run(V, 1, 1) == (34, 127)
assert run(V, 2, 2) == (16, 15)
# イの 18 は，大きい数から順に（隣を避けて）選んだときの和 9 + 8 + 1
# エの 20 は，p が n 以下の呼出しだけを数えた回数
def inner_calls(p):
    return 0 if p > V.length else 1 + inner_calls(p + 2) + inner_calls(p + 1)


assert inner_calls(1) == 20
