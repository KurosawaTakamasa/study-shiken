"""
alg-0319（2分木が2分探索木の条件を満たすかどうかを，下限と上限を渡す再帰で検査する）のトレース表を作るプログラム。
空欄 a・b に正解（lo, val[p] と val[p], hi）を入れて isBst(1, 0, 100) を動かし，
isBst が呼び出されるたびの p，val[p]，lo，hi と，その呼出しの戻り値をトレース表の1行として出力します（呼び出された順）。
あわせて，解答群のうち正解の組合せだけが，ランダムに作った多数の2分木で
「全ての節について，左の部分木の値は全て小さく，右の部分木の値は全て大きい」ことの総当たりの検査と一致し，
かつ呼出しの回数（c）とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, PseudoIndexError

import random

A_LO = "lo, val[p]"      # 正解の a
A_FIX = "0, val[p]"      # 親とだけ比べる
A_SWAP = "val[p], hi"    # 左右の取り違え
B_HI = "val[p], hi"      # 正解の b
B_FIX = "val[p], 100"
B_SWAP = "lo, val[p]"


def is_bst(val, left, right, p, lo, hi, a, b, rows, counter):
    """擬似言語の isBst を書き直したもの。rows には呼び出された順に1行ずつ入れ，戻り値は後から書き込む"""
    counter[0] += 1
    row = [str(p), str(val[p]) if p != 0 else "−", str(lo), str(hi), ""]
    rows.append(row)
    if p == 0:
        row[4] = "true"
        return True
    if val[p] <= lo or val[p] >= hi:
        row[4] = "false"
        return False
    la = {A_LO: (lo, val[p]), A_FIX: (0, val[p]), A_SWAP: (val[p], hi)}[a]
    rb = {B_HI: (val[p], hi), B_FIX: (val[p], 100), B_SWAP: (lo, val[p])}[b]
    if not is_bst(val, left, right, left[p], la[0], la[1], a, b, rows, counter):
        row[4] = "false"
        return False
    r = is_bst(val, left, right, right[p], rb[0], rb[1], a, b, rows, counter)
    row[4] = "true" if r else "false"
    return r


# 図1の木（節1が根。節8の値 45 は，親の 60 より小さいが，根の 50 より小さいので条件を満たさない）
VAL = Array([50, 30, 70, 20, 40, 60, 80, 45])
LEFT = Array([2, 4, 6, 0, 0, 8, 0, 0])
RIGHT = Array([3, 5, 7, 0, 0, 0, 0, 0])


def run(a, b, trace=False):
    rows = []
    counter = [0]
    r = is_bst(VAL, LEFT, RIGHT, 1, 0, 100, a, b, rows, counter)
    if trace:
        for row in rows:
            print(json.dumps(row, ensure_ascii=False))
    return r, counter[0]


assert run(A_LO, B_HI, trace=True) == (False, 11)


def values_under(val, left, right, p):
    if p == 0:
        return []
    return [val[p]] + values_under(val, left, right, left[p]) + values_under(val, left, right, right[p])


def brute(val, left, right, n):
    """全ての節について，左の部分木の全ての値が小さく，右の部分木の全ての値が大きいかを調べる（確かめ用の別の方法）"""
    for p in range(1, n + 1):
        if any(x >= val[p] for x in values_under(val, left, right, left[p])):
            return False
        if any(x <= val[p] for x in values_under(val, left, right, right[p])):
            return False
    return True


assert brute(VAL, LEFT, RIGHT, 8) is False


def random_tree(rnd):
    n = rnd.randint(1, 7)
    left = Array.of_length(n, 0)
    right = Array.of_length(n, 0)
    for v in range(2, n + 1):
        while True:
            parent = rnd.randint(1, v - 1)
            side = left if rnd.random() < 0.5 else right
            if side[parent] == 0:
                side[parent] = v
                break
    if rnd.random() < 0.5:
        # 半分は，正しい2分探索木にしてから，たまに1か所だけ値を変える（条件を満たす木も多く試すため）
        order = []

        def inorder(p):
            if p != 0:
                inorder(left[p])
                order.append(p)
                inorder(right[p])

        inorder(1)
        vals = sorted(rnd.sample(range(1, 100), n))
        val = Array.of_length(n, 0)
        for p, x in zip(order, vals):
            val[p] = x
        if rnd.random() < 0.5:
            q = rnd.randint(1, n)
            x = rnd.randint(1, 99)
            if x not in list(val):
                val[q] = x
    else:
        val = Array(rnd.sample(range(1, 100), n))
    return val, left, right, n


def always_correct(a, b):
    rnd = random.Random(20261213)
    for _ in range(3000):
        val, left, right, n = random_tree(rnd)
        if is_bst(val, left, right, 1, 0, 100, a, b, [], [0]) != brute(val, left, right, n):
            return False
    return True


CHOICES = {
    "ア": (A_FIX, B_FIX, 17),
    "イ": (A_LO, B_HI, 11),
    "ウ": (A_LO, B_HI, 15),
    "エ": (A_LO, B_HI, 17),
    "オ": (A_SWAP, B_SWAP, 2),
}


def ok(a, b, c):
    return always_correct(a, b) and run(a, b)[1] == c


assert [key for key, v in CHOICES.items() if ok(*v)] == ["イ"]
# ア：親とだけ比べる書き方では，図1の木を見逃して true を返し，全ての節と「子がない所」の 8 + 9 ＝ 17 回呼び出す
assert run(A_FIX, B_FIX) == (True, 17)
# オ：左右を取り違えると，節2（値 30）で false になり，2回で終わる
assert run(A_SWAP, B_SWAP) == (False, 2)
