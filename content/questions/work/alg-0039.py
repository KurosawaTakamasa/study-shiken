# alg-0039（隣接行列と出次数）のトレース表を作る確かめのプログラム。
# 解説の3頂点のグラフ（隣接行列）を例にして、空欄に正解ウ（a：i、b：adj[i, j]）を入れて outDegrees を動かし、
# 内側の繰返しの1回ごとに i・j・adj[i, j]・deg を1行の JSON の配列で print する。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D

adj = Array2D([[0, 1, 1], [0, 0, 1], [1, 0, 0]])


def fmt(a: Array) -> str:
    return "{" + ", ".join(str(v) for v in a) + "}"


def outDegrees(adj: Array2D) -> Array:
    n = adj.rows
    deg = Array.of_length(n, 0)
    for i in range(1, n + 1):
        for j in range(1, n + 1):
            deg[i] = deg[i] + adj[i, j]  # 空欄 a ＝ i、b ＝ adj[i, j]
            print(json.dumps([str(i), str(j), str(adj[i, j]), fmt(deg)], ensure_ascii=False))
    return deg


assert outDegrees(adj) == [2, 1, 1]
