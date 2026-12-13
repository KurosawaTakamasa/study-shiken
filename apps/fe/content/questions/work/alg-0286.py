"""
alg-0286（二次元配列の中で，上下左右につながった同じ印の領域の大きさを数える再帰）のトレース表を作るプログラム。
空欄 a に正解（grid[r, c] ≠ 1）を入れて largest() を動かし，★の行で area を呼び出すたびの
「r・c・area の戻り値 s・その後の best」をトレース表の1行として出力します。
あわせて，次のことを assert で確かめます。
  ・a を grid[r, c] = 0 にすると，調べた印 2 の付いたマスをもう一度調べてしまい，再帰が終わらないこと
  ・斜めもつながっていると数えると（10，2），枝分かれした先のマスを1つ数え落とすと 5 になること
  ・解答群のうち，正解の「エ」だけが実行の結果と合うこと
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D

A_NE1 = "grid[r, c] ≠ 1"
A_EQ0 = "grid[r, c] = 0"
STOP = {A_NE1: lambda v: v != 1, A_EQ0: lambda v: v == 0}

GRID = [
    [1, 1, 0, 0, 1, 0],
    [0, 1, 0, 1, 1, 0],
    [0, 0, 1, 0, 1, 1],
    [1, 0, 0, 0, 0, 1],
    [1, 1, 0, 0, 0, 0],
]
R, C = 5, 6


class TooDeep(Exception):
    """再帰が終わらないことを見つけたときに使う例外"""


def largest(a, diagonal=False, trace=False):
    """擬似言語の largest と area を書き直したもの。（best，★の行の実行回数）を返す"""
    grid = Array2D([row[:] for row in GRID])

    def area(r, c, depth=0):
        if depth > 200:
            raise TooDeep()
        if r < 1 or r > R or c < 1 or c > C:
            return 0
        if STOP[a](grid[r, c]):
            return 0
        grid[r, c] = 2
        total = 1 + area(r - 1, c, depth + 1) + area(r + 1, c, depth + 1) + area(r, c - 1, depth + 1) + area(r, c + 1, depth + 1)
        if diagonal:  # 誤った読み方：斜めもつながっていると数える
            for dr, dc in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
                total += area(r + dr, c + dc, depth + 1)
        return total

    best = 0
    calls = 0
    for r in range(1, R + 1):
        for c in range(1, C + 1):
            if grid[r, c] == 1:
                s = area(r, c)
                calls += 1
                if s > best:
                    best = s
                if trace:
                    print(json.dumps([str(r), str(c), str(s), str(best)], ensure_ascii=False))
    return best, calls


assert largest(A_NE1, trace=True) == (6, 4)
# a を「= 0」にすると，印 2 のマスで止まらないので再帰が終わらない
try:
    largest(A_EQ0)
    assert False
except TooDeep:
    pass
# 斜めもつながっていると数えたときの値（オ）
assert largest(A_NE1, diagonal=True) == (10, 2)

CHOICES = {
    "ア": (A_EQ0, 6, 4),
    "イ": (A_EQ0, 10, 2),
    "ウ": (A_NE1, 5, 4),
    "エ": (A_NE1, 6, 4),
    "オ": (A_NE1, 10, 2),
}
ok = [k for k, (a, b, c) in CHOICES.items() if a == A_NE1 and largest(a) == (b, c)]
assert ok == ["エ"]
