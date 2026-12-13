"""
alg-0320（隣接行列で表した無向グラフの，つながっているまとまりの個数）のトレース表を作るプログラム。
空欄 a・b に正解（(adj[v, w] = 1) and (not visited[w])，visited[w] ← true）を入れて countGroups を動かし，
外側の繰返しで count を増やすたびに，始めの頂点 s，その回に stack から取り出した頂点の順，増やした後の count を
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，ランダムに作った多数のグラフで
「辺でつながる頂点を同じまとまりにまとめる別の方法」の結果と一致し，かつ戻り値（c）とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, PseudoIndexError

import random

A_BOTH = "(adj[v, w] = 1) and (not visited[w])"
A_ADJ = "adj[v, w] = 1"
A_NOT = "not visited[w]"
B_W = "visited[w] ← true"
B_V = "visited[v] ← true"


class Endless(Exception):
    """繰返しが終わらないことを表す"""


def count_groups(n, adj, a, b, trace=False):
    """擬似言語の countGroups を書き直したもの"""
    visited = Array.of_length(n, False)
    stack = []
    count = 0
    steps = 0
    for s in range(1, n + 1):
        if not visited[s]:
            count += 1
            visited[s] = True
            stack.append(s)
            popped = []
            while len(stack) > 0:
                steps += 1
                if steps > 10000:
                    raise Endless()
                v = stack.pop()
                popped.append(v)
                for w in range(1, n + 1):
                    if a == A_BOTH:
                        cond = adj[v, w] == 1 and not visited[w]
                    elif a == A_ADJ:
                        cond = adj[v, w] == 1
                    else:
                        cond = not visited[w]
                    if cond:
                        if b == B_W:
                            visited[w] = True
                        else:
                            visited[v] = True
                        stack.append(w)
            if trace:
                row = [str(s), "，".join(str(x) for x in popped), str(count)]
                print(json.dumps(row, ensure_ascii=False))
    return count


def make_adj(n, edges):
    adj = Array2D.of_size(n, n, 0)
    for x, y in edges:
        adj[x, y] = 1
        adj[y, x] = 1
    return adj


# 表1のグラフ（頂点 1〜8。まとまりは {1, 4, 6}，{2, 5, 8}，{3}，{7}）
EDGES = [(1, 4), (1, 6), (4, 6), (2, 5), (5, 8)]
ADJ = make_adj(8, EDGES)
assert count_groups(8, ADJ, A_BOTH, B_W, trace=True) == 4
def brute(n, edges):
    """まとまりの番号を付け替えていく別の方法で，まとまりの個数を数える"""
    label = list(range(n + 1))
    for x, y in edges:
        lx, ly = label[x], label[y]
        if lx != ly:
            label = [lx if t == ly else t for t in label]
    return len(set(label[1:]))


assert brute(8, EDGES) == 4


def always_correct(a, b):
    rnd = random.Random(20261213)
    for _ in range(500):
        n = rnd.randint(1, 8)
        edges = [(x, y) for x in range(1, n + 1) for y in range(x + 1, n + 1) if rnd.random() < 0.25]
        try:
            if count_groups(n, make_adj(n, edges), a, b) != brute(n, edges):
                return False
        except Endless:
            return False
    return True


def safe(a, b):
    try:
        return count_groups(8, ADJ, a, b)
    except Endless:
        return "終わらない"


CHOICES = {
    "ア": (A_BOTH, B_W, 4),
    "イ": (A_BOTH, B_V, 6),
    "ウ": (A_ADJ, B_W, 4),
    "エ": (A_NOT, B_W, 1),
}


def ok(a, b, c):
    return always_correct(a, b) and safe(a, b) == c


assert [key for key, v in CHOICES.items() if ok(*v)] == ["ア"]
# イ・エの c は，その a・b で動かしたときの戻り値にしてある
assert safe(A_BOTH, B_V) == 6
assert safe(A_NOT, B_W) == 1
# ウ：訪問済みかどうかを調べないと，辺の両端の頂点を互いに積み続けて，繰返しが終わらない
assert safe(A_ADJ, B_W) == "終わらない"
