"""
alg-0135（一方通行の通路でたどり着ける部屋：ワーシャルのアルゴリズム）のトレース表を作るプログラム。
手続 closure の空欄 a に正解（r[i, k] and r[k, j]）を入れて動かし、
最も外側の繰返し（k）の1回ごとに、新しく true になった (i, j) の組と、その時点で true の要素の個数を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（イ）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


N = 5
EDGES = [(1, 2), (2, 3), (3, 1), (4, 3), (4, 5), (5, 4)]


def initial():
    r = Array2D.of_size(N, N, False)
    for a, b in EDGES:
        r[a, b] = True
    return r


def count_true(r):
    return sum(1 for i in range(1, N + 1) for j in range(1, N + 1) if r[i, j])


def closure(r, cond, trace=False):
    """cond(r, i, j, k) が空欄 a の条件"""
    n = r.rows
    if trace:
        emit(["開始", "－", count_true(r)])
    for k in range(1, n + 1):
        added = []
        for i in range(1, n + 1):
            for j in range(1, n + 1):
                if cond(r, i, j, k):
                    if not r[i, j]:
                        added.append(f"({i}, {j})")
                    r[i, j] = True
        if trace:
            emit([k, "、".join(added) or "なし", count_true(r)])


AND = lambda r, i, j, k: r[i, k] and r[k, j]
OR = lambda r, i, j, k: r[i, k] or r[k, j]

r = initial()
closure(r, AND, trace=True)
assert count_true(r) == 19


def reach_bfs():
    """別の方法（各部屋から通路を1本以上たどって行ける部屋を探す）で、true になるべき組を求める"""
    res = set()
    for s in range(1, N + 1):
        frontier = [b for a, b in EDGES if a == s]
        seen = set()
        while frontier:
            x = frontier.pop()
            if x in seen:
                continue
            seen.add(x)
            frontier += [b for a, b in EDGES if a == x]
        res |= {(s, t) for t in seen}
    return res


TRUTH = reach_bfs()
assert len(TRUTH) == 19

OPTIONS = {
    "ア": ("and", 14),
    "イ": ("and", 19),
    "ウ": ("and", 13),
    "エ": ("or", 25),
    "オ": ("or", 19),
}
CONDS = {"and": AND, "or": OR}
ok = []
for k, (c, b) in OPTIONS.items():
    rr = initial()
    closure(rr, CONDS[c])
    got = {(i, j) for i in range(1, N + 1) for j in range(1, N + 1) if rr[i, j]}
    if got == TRUTH and count_true(rr) == b:
        ok.append(k)
assert ok == ["イ"], ok
# 誤りの a（or）では全25個が true になる（選択肢エの b）
rr = initial()
closure(rr, OR)
assert count_true(rr) == 25
# 選択肢アの 14 は、i ＝ j の要素（5個とも true）を数えなかった場合
assert sum(1 for (i, j) in TRUTH if i != j) == 14
# 選択肢ウの 13 は、通路を2本までしかたどらなかった場合
two = {(a, b) for a, b in EDGES} | {(a, d) for a, b in EDGES for c, d in EDGES if b == c}
assert len(two) == 13, len(two)
