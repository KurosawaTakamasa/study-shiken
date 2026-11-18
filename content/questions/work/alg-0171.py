"""
alg-0171（引込み線をスタックとして使った車両の並べ替え：出したい順序にできるかの判定）のトレース表を作るプログラム。
空欄 a に正解（out[k]）を入れて canArrange({3, 2, 4, 1}) を動かし，車両 j を引込み線に入れたあとの
st（while を抜けた時点）と k を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての並べ方を調べた結果と一致することを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(st):
    return "{" + ", ".join(str(v) for v in st) + "}"


A = {
    "out[k]": lambda out, j, k: out[k],
    "out[j]": lambda out, j, k: out[j],
    "k": lambda out, j, k: k,
}


def can_arrange(values, a, trace=False):
    out = Array(values)
    n = out.length
    st = Array([])
    k = 1
    for j in range(1, n + 1):
        st.append(j)
        while st.length > 0 and st[st.length] == A[a](out, j, k):
            st.remove_last()
            k += 1
        if trace:
            emit([j, fmt(st), k])
    return st.length == 0


assert can_arrange([3, 2, 4, 1], "out[k]", trace=True) is True


def reachable(n):
    """入れる・出すの全ての操作の順序を調べて，出せる並び方の集合を作る（確かめ用の別の方法）"""
    res = set()

    def go(nxt, st, out):
        if len(out) == n:
            res.add(tuple(out))
            return
        if nxt <= n:
            go(nxt + 1, st + [nxt], out)
        if st:
            go(nxt, st[:-1], out + [st[-1]])

    go(1, [], [])
    return res


def safe(values, a):
    try:
        return can_arrange(values, a)
    except PseudoIndexError:
        return "error"


QUESTION = {"(1)": [3, 2, 4, 1], "(2)": [3, 1, 2, 4], "(3)": [2, 4, 1, 3], "(4)": [1, 4, 3, 2]}
CORRECT_B = [name for name, v in QUESTION.items() if can_arrange(v, "out[k]")]
assert CORRECT_B == ["(1)", "(4)"]

CHOICES = {
    "ア": ("out[k]", "(1)，(4)"),
    "イ": ("out[k]", "(1)，(3)，(4)"),
    "ウ": ("out[j]", "(1)，(4)"),
    "エ": ("out[j]", "なし"),
    "オ": ("k", "(1)，(4)"),
    "カ": ("k", "(1)，(2)，(3)，(4)"),
}


def ok(a, b):
    for n in range(1, 7):
        good = reachable(n)
        for p in itertools.permutations(range(1, n + 1)):
            if safe(list(p), a) != (p in good):
                return False
    return b == "，".join(CORRECT_B)


assert [c for c, v in CHOICES.items() if ok(*v)] == ["ア"]
# 誤りの選択肢の b が，その a で動かしたときの結果であることを確かめる（エ・カ）
def chosen(a):
    names = [nm for nm, v in QUESTION.items() if safe(v, a) is True]
    return "，".join(names) if names else "なし"


assert chosen("out[j]") == CHOICES["エ"][1]
assert chosen("k") == CHOICES["カ"][1]
