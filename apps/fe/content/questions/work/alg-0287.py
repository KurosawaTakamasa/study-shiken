"""
alg-0287（親の番号の配列で表した木で，二つの節に最も近い共通の祖先を求める）のトレース表を作るプログラム。
空欄 a に正解（u ≠ v）を入れて lca(3, 4) を動かし，深さを求めた直後と，u・v を親へ進めるたびの
「時点・u・v・du・dv」をトレース表の1行として出力します。
あわせて，全ての節の組について，正解の条件だけが「祖先をたどって求めた答え」と一致すること，
解答群のうち正解の「ウ」だけが実行の結果（戻り値 6，u ← parent[u] の実行 3回）と合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

A_UV = "u ≠ v"
A_PP = "parent[u] ≠ parent[v]"

PARENT = Array([8, 12, 1, 10, 2, 12, 5, 6, 8, 6, 5, 0])
N = 12


def depth(v):
    d = 0
    while PARENT[v] != 0:
        v = PARENT[v]
        d += 1
    return d


def lca(u, v, a, trace=False):
    """擬似言語の lca を書き直したもの。（戻り値，u ← parent[u] の実行回数，v ← parent[v] の実行回数）を返す"""
    def out(label):
        if trace:
            print(json.dumps([label, str(u), str(v), str(du), str(dv)], ensure_ascii=False))

    du = depth(u)
    dv = depth(v)
    moves_u = 0
    moves_v = 0
    out("深さを求めた直後")
    while du > dv:
        u = PARENT[u]
        du -= 1
        moves_u += 1
        out("深さをそろえる")
    while dv > du:
        v = PARENT[v]
        dv -= 1
        moves_v += 1
        out("深さをそろえる")
    while (u != v) if a == A_UV else (PARENT[u] != PARENT[v]):
        u = PARENT[u]
        v = PARENT[v]
        moves_u += 1
        moves_v += 1
        out("一緒に上る")
    return u, moves_u, moves_v


def ancestors(v):
    """v 自身を含む祖先を，v に近い順に並べる（確かめ用の別の方法）"""
    result = [v]
    while PARENT[v] != 0:
        v = PARENT[v]
        result.append(v)
    return result


def brute(u, v):
    anc_v = set(ancestors(v))
    return next(x for x in ancestors(u) if x in anc_v)


assert lca(3, 4, A_UV, trace=True) == (6, 3, 2)
assert brute(3, 4) == 6
# 正解の条件は，全ての組で正しい
for u in range(1, N + 1):
    for v in range(1, N + 1):
        assert lca(u, v, A_UV)[0] == brute(u, v)
# parent[u] ≠ parent[v] では，共通の祖先の1つ手前（u の側の子）で止まる
assert lca(3, 4, A_PP) == (8, 2, 1)
assert PARENT[6] == 12  # オ：共通の祖先を通り過ぎて，さらに1つ上（根）まで進んだときの値

CHOICES = {
    "ア": (A_PP, 6, 3),
    "イ": (A_PP, 8, 2),
    "ウ": (A_UV, 6, 3),
    "エ": (A_UV, 6, 5),
    "オ": (A_UV, 12, 4),
}
ok = []
for k, (a, b, c) in CHOICES.items():
    all_ok = all(lca(u, v, a)[0] == brute(u, v) for u in range(1, N + 1) for v in range(1, N + 1))
    if all_ok and lca(3, 4, a)[:2] == (b, c):
        ok.append(k)
assert ok == ["ウ"]
