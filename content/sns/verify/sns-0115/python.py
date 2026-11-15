# sns-0115（道順が辺でつながっているかの確認）の検証。
# 関数 check の空欄に選択肢の式を1つずつ入れて動かし、
# 「隣り合う頂点の間に辺がない最初の位置を返す（なければ 0）」という動きになるかを、
# 複数の入力（境界の値を含む）で確かめる。要素番号は1から始まるので、Python では 1 を引いて使う。
import json


def G(g, r, c):
    # g[r, c]（1 始まり）。範囲の外なら IndexError を起こして「誤り」とする
    if r < 1 or c < 1:
        raise IndexError
    return g[r - 1][c - 1]


def P(p, i):
    if i < 1:
        raise IndexError
    return p[i - 1]


conds = {
    "ア": lambda g, p, i: G(g, i, i + 1) == 0,
    "イ": lambda g, p, i: G(g, P(p, i), P(p, i)) == 0,
    "ウ": lambda g, p, i: G(g, P(p, i), P(p, i + 1)) == 0,
    "エ": lambda g, p, i: G(g, P(p, i), P(p, i + 1)) == 1,
}
texts = {
    "ア": "g[i, i + 1] = 0",
    "イ": "g[p[i], p[i]] = 0",
    "ウ": "g[p[i], p[i + 1]] = 0",
    "エ": "g[p[i], p[i + 1]] = 1",
}


def check(g, p, cond):
    n = len(p)                     # 整数型: i, n ← pの要素数
    for i in range(1, n - 1 + 1):  # i を 1 から n − 1 まで
        if cond(g, p, i):
            return i
    return 0


def expected(g, p):
    # 問題文が求める動き：隣り合う頂点の間に辺がない最初の位置（なければ 0）
    for i in range(len(p) - 1):
        if g[p[i] - 1][p[i + 1] - 1] == 0:
            return i + 1
    return 0


# 無向グラフ 1-2, 2-3, 3-4, 1-4, 2-5
g1 = [[0] * 5 for _ in range(5)]
for u, v in [(1, 2), (2, 3), (3, 4), (1, 4), (2, 5)]:
    g1[u - 1][v - 1] = g1[v - 1][u - 1] = 1
# 自己ループ付きのグラフ（イとの区別用）
g2 = [[1, 1, 0], [1, 1, 0], [0, 0, 1]]

tests = [
    (g1, [1, 2, 3, 4]),        # すべて辺あり → 0
    (g1, [1, 3, 4]),           # 1-3 に辺なし → 1
    (g1, [4, 3, 2, 5, 1]),     # 5-1 に辺なし → 4
    (g1, [2]),                 # 頂点1つ → 0
    (g1, [5, 2, 1, 4, 3, 1]),  # 3-1 に辺なし → 5
    (g1, [3, 2, 1, 2, 5]),     # すべて辺あり → 0
    (g2, [1, 2, 3]),           # 2-3 に辺なし → 2
    (g2, [3, 1]),              # 3-1 に辺なし → 1
]

options = []
for c in ["ア", "イ", "ウ", "エ"]:
    ok = True
    for g, p in tests:
        try:
            if check(g, p, conds[c]) != expected(g, p):
                ok = False
        except IndexError:
            ok = False
    options.append({"choice": c, "text": texts[c], "matches": ok})

hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0115",
    "language": "python",
    "computed": texts[hits[0]] if len(hits) == 1 else "",
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "" if len(hits) == 1 else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
