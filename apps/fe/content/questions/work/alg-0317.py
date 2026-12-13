"""
alg-0317（二つの整列済みの配列を合わせたときの k 番目に小さい値を，併合せずに，
それぞれの先頭から k÷2 個ずつ捨てて求める）のトレース表を作るプログラム。
空欄 a・b に正解（x[i + dx] ≦ y[j + dy]，d）を入れて kth(x, y, 11) を動かし，★の行（比較）を実行するたびの
i，j，k，h，dx，dy，比べた二つの値，捨てた側をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，ランダムに作った多数の配列と k で
「二つの配列を合わせて整列したときの k 番目」と一致し，かつ戻り値（c）とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError

import random

A_OK = "x[i + dx] ≦ y[j + dy]"
A_NO = "x[dx] ≦ y[dy]"   # 捨てた個数 i・j を足し忘れた
B_D = "d"
B_H = "h"


class Endless(Exception):
    """繰返しが終わらないことを表す"""


def kth(x, y, k, a, b, trace=False):
    """擬似言語の kth を書き直したもの"""
    i = 0
    j = 0
    nx = x.length
    ny = y.length
    steps = 0
    while True:
        steps += 1
        if steps > 100:
            raise Endless()
        if i == nx:
            return y[j + k]
        if j == ny:
            return x[i + k]
        if k == 1:
            return min(x[i + 1], y[j + 1])
        h = k // 2
        dx = min(h, nx - i)
        dy = min(h, ny - j)
        row = [str(i), str(j), str(k), str(h), str(dx), str(dy), str(x[i + dx]), str(y[j + dy])]
        if (x[i + dx] <= y[j + dy]) if a == A_OK else (x[dx] <= y[dy]):  # ★
            i = i + dx
            d = dx
            row.append("x の " + str(dx) + " 個")
        else:
            j = j + dy
            d = dy
            row.append("y の " + str(dy) + " 個")
        if trace:
            print(json.dumps(row, ensure_ascii=False))
        k = k - (d if b == B_D else h)


X = Array([15, 26])
Y = Array([2, 5, 9, 13, 17, 20, 24, 28, 31, 35])
assert kth(X, Y, 11, A_OK, B_D, trace=True) == 31
assert sorted(list(X) + list(Y))[11 - 1] == 31


def always_correct(a, b):
    rnd = random.Random(20261213)
    for _ in range(3000):
        nx = rnd.randint(1, 6)
        ny = rnd.randint(1, 10)
        vals = rnd.sample(range(1, 60), nx + ny)
        xs = sorted(vals[:nx])
        ys = sorted(vals[nx:])
        k = rnd.randint(1, nx + ny)
        try:
            if kth(Array(xs), Array(ys), k, a, b) != sorted(vals)[k - 1]:
                return False
        except (PseudoIndexError, Endless):
            return False
    return True


CHOICES = {
    "ア": (A_NO, B_H, 15),
    "イ": (A_NO, B_D, 15),
    "ウ": (A_OK, B_H, 28),
    "エ": (A_OK, B_D, 28),
    "オ": (A_OK, B_D, 31),
}


def ok(a, b, c):
    return always_correct(a, b) and kth(X, Y, 11, a, b) == c


assert [key for key, v in CHOICES.items() if ok(*v)] == ["オ"]
# 誤りの a・b の選択肢（ア・イ・ウ）の c は，その a・b で動かしたときの戻り値にしてある
for key in ("ア", "イ", "ウ"):
    assert kth(X, Y, 11, CHOICES[key][0], CHOICES[key][1]) == CHOICES[key][2]
# エの 28 は，合わせて整列したときの 10 番目（1個数え違えた値）
assert sorted(list(X) + list(Y))[10 - 1] == 28
