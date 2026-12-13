"""
alg-0303（木の中で最も離れた二つの節の距離を，最も遠い節を2回求めて調べる）のトレース表を作るプログラム。
空欄 a・b に正解を入れて diameter(adj) を動かし，2回目の far（節 10 から最も遠い節を求める）で，
キューから節を取り出すごとの値をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての節の組を調べた結果（総当たり）と一致し，c・d の値とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def far(adj, s, dist, trace=False, last_tie=False):
    """擬似言語の far を書き直したもの。s から最も遠い節を返し，dist に s からの距離を入れる。
    last_tie=True は，同じ距離の節が複数あるときに後から取り出した節を選ぶ誤解（> を ≧ と読む）"""
    n = adj.length
    for v in range(1, n + 1):
        dist[v] = -1
    queue = Array([s])
    head = 1
    best = s
    dist[s] = 0
    while head <= queue.length:
        u = queue[head]
        head += 1
        if (dist[u] >= dist[best]) if last_tie else (dist[u] > dist[best]):
            best = u
        added = []
        for k in range(1, adj[u].length + 1):
            v = adj[u][k]
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                queue.append(v)
                added.append(v)
        if trace:
            emit([u, dist[u], best, "，".join(str(v) for v in added) if added else "なし"])
    return best


B_ONE = "1"
B_P = "p"
C_DIST = "dist[q]"
C_PLUS = "dist[q] + 1"


def diameter(adj_lists, a, b, trace=False, last_tie=False):
    """擬似言語の diameter を書き直したもの。(q, 戻り値) を返す"""
    adj = Array([Array(x) for x in adj_lists])
    dist = Array.of_length(adj.length, -1)
    p = far(adj, 1, dist, last_tie=last_tie)
    q = far(adj, 1 if a == B_ONE else p, dist, trace=trace, last_tie=last_tie)
    return q, dist[q] if b == C_DIST else dist[q] + 1


def brute(adj_lists):
    """全ての節から距離を求め，最も大きい距離を返す"""
    adj = Array([Array(x) for x in adj_lists])
    result = 0
    for s in range(1, adj.length + 1):
        dist = Array.of_length(adj.length, -1)
        t = far(adj, s, dist)
        result = max(result, dist[t])
    return result


# 図1の木（adj[v] は，節 v と枝でつながっている節の番号を小さい順に並べたもの）
ADJ = [[2, 3], [1, 4, 5], [1, 6], [2, 7, 8], [2, 9], [3], [4, 10], [4], [5, 11], [7], [9]]
OTHERS = [
    [[2], [1]],
    [[2], [1, 3], [2, 4], [3]],
    [[2, 3, 4], [1], [1], [1, 5], [4, 6], [5]],
    [[2], [1, 3, 4], [2, 5], [2, 6], [3], [4, 7], [6]],
]

assert diameter(ADJ, B_P, C_DIST, trace=True) == (6, 6)
assert brute(ADJ) == 6


def always_correct(a, b):
    return all(diameter(t, a, b)[1] == brute(t) for t in [ADJ] + OTHERS)


CHOICES = {
    "ア": (B_ONE, C_DIST, 10, 4),
    "イ": (B_P, C_DIST, 11, 6),
    "ウ": (B_P, C_DIST, 6, 6),
    "エ": (B_P, C_PLUS, 6, 7),
    "オ": (B_P, C_PLUS, 11, 7),
}


def ok(a, b, c, d):
    return always_correct(a, b) and diameter(ADJ, a, b) == (c, d)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ウ"]
# ア：2回目も節 1 から調べると，q は p と同じ 10 になり，節 1 からの最も遠い距離 4 が返る
assert diameter(ADJ, B_ONE, C_DIST) == (10, 4)
# イ・オ：同じ距離の節のうち，後から取り出した節を選ぶと 11 になる（p も 11 になり，q は 10）ので，
#         11 は「2回目の far で，距離 6 の節のうち後から取り出される方」として確かめる
dist = Array.of_length(len(ADJ), -1)
adj = Array([Array(x) for x in ADJ])
assert far(adj, 10, dist) == 6 and dist[6] == 6 and dist[11] == 6
assert far(adj, 10, dist, last_tie=True) == 11
# エ・オ：dist[q] + 1 は，通る節の数（枝の数より 1 多い）
assert diameter(ADJ, B_P, C_PLUS) == (6, 7)
