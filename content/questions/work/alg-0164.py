"""
alg-0164（スタックを使ったヒストグラムの中の最大の長方形）のトレース表を作るプログラム。
空欄 a，b に正解（i − 1，i − st[stの要素数] − 1）を入れて maxArea({2, 4, 3, 5, 1}) を動かし，
スタックから要素番号を取り出すたびに，i・top・h[top]・width・面積・best・取り出した後のスタックを，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての区間を調べる方法と同じ結果になることを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

EXAMPLE = [2, 4, 3, 5, 1]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(st):
    return "{" + ", ".join(str(v) for v in st) + "}"


A = {
    "i − 1": lambda i, n, st, top: i - 1,
    "i": lambda i, n, st, top: i,
    "n": lambda i, n, st, top: n,
}
B = {
    "i − st[stの要素数] − 1": lambda i, st, top: i - st[st.length] - 1,
    "i − st[stの要素数]": lambda i, st, top: i - st[st.length],
    "i − top": lambda i, st, top: i - top,
}


def max_area(hs, a, b, trace=False):
    h = Array(hs)
    n = h.length
    st = Array([])
    best = 0
    for i in range(1, n + 2):
        cur = h[i] if i <= n else 0
        while st.length > 0 and h[st[st.length]] >= cur:
            top = st[st.length]
            st.remove_last()
            if st.length == 0:
                width = A[a](i, n, st, top)
            else:
                width = B[b](i, st, top)
            best = max(best, h[top] * width)
            if trace:
                emit([i, top, h[top], width, h[top] * width, best, fmt(st)])
        st.append(i)
    return best


assert max_area(EXAMPLE, "i − 1", "i − st[stの要素数] − 1", trace=True) == 9


def brute(hs):
    """全ての区間について，最も低い棒の高さ × 区間の幅 を調べる（確かめ用の別の方法）"""
    return max(min(hs[l:r + 1]) * (r - l + 1) for l in range(len(hs)) for r in range(l, len(hs)))


CHOICES = {
    "ア": ("i − 1", "i − st[stの要素数] − 1"),
    "イ": ("i", "i − st[stの要素数]"),
    "ウ": ("i − 1", "i − top"),
    "エ": ("n", "i − st[stの要素数] − 1"),
    "オ": ("i − 1", "i − st[stの要素数]"),
    "カ": ("i", "i − top"),
}

rng = random.Random(164)
CASES = [EXAMPLE, [3, 1], [1, 3, 2], [2, 2, 2], [5]] + [
    [rng.randint(1, 6) for _ in range(rng.randint(1, 8))] for _ in range(300)
]


def ok(a, b):
    return all(max_area(c, a, b) == brute(c) for c in CASES)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
