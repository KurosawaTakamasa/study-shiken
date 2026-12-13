"""
alg-0304（行き先の配列で表した有向グラフで，各節に入ってくる辺の数を数え，どこからも指されていない節を求める）のトレース表を作るプログラム。
空欄 a・b に正解を入れて sources({4, 6, 4, 6, 0, 5, 3, 0}) を動かし，
1つ目の繰返しの1回ごとの i，next[i]，indeg をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，定義どおりに求めた結果と常に一致し，c の値とも合うことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(values):
    return "{" + ", ".join(str(v) for v in values) + "}"


A_NEXT = "indeg[next[i]] ← indeg[next[i]] + 1"
A_SELF = "indeg[i] ← indeg[i] + 1"
B_INDEG = "indeg[i] = 0"
B_NEXT = "next[i] = 0"


def sources(next_values, a, b, trace=False):
    """擬似言語の sources を書き直したもの"""
    nxt = Array(next_values)
    n = nxt.length
    indeg = Array.of_length(n, 0)
    result = Array([])
    for i in range(1, n + 1):
        if nxt[i] != 0:
            if a == A_NEXT:
                indeg[nxt[i]] = indeg[nxt[i]] + 1
            else:
                indeg[i] = indeg[i] + 1
        if trace:
            emit([i, nxt[i], fmt(indeg)])
    for i in range(1, n + 1):
        if (indeg[i] == 0) if b == B_INDEG else (nxt[i] == 0):
            result.append(i)
    return result.to_list()


def brute(next_values):
    """定義どおり：どの節の行き先にもなっていない節"""
    return [v for v in range(1, len(next_values) + 1) if v not in next_values]


NEXT = [4, 6, 4, 6, 0, 5, 3, 0]
OTHERS = [[2, 3, 0], [0, 1, 1, 0], [2, 1, 2, 0, 4], [3, 3, 4, 0, 0, 5]]

assert sources(NEXT, A_NEXT, B_INDEG, trace=True) == [1, 2, 7, 8] == brute(NEXT)


def always_correct(a, b):
    return all(sources(t, a, b) == brute(t) for t in [NEXT] + OTHERS)


CHOICES = {
    "ア": (A_NEXT, B_INDEG, [1, 2, 7, 8]),
    "イ": (A_NEXT, B_INDEG, [1, 2, 7]),
    "ウ": (A_NEXT, B_NEXT, [5, 8]),
    "エ": (A_SELF, B_INDEG, [1, 2, 7, 8]),
    "オ": (A_SELF, B_NEXT, [5, 8]),
}


def ok(a, b, c):
    return always_correct(a, b) and sources(NEXT, a, b) == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
# イ：行き先もない節 8 を，辺が1本もないので除いた
# ウ・オ：next[i] = 0 は「行き先がない節」（5 と 8）を選ぶ条件
assert sources(NEXT, A_NEXT, B_NEXT) == [5, 8]
# エ：indeg[i] を増やすと，出ていく辺の数（0 か 1）を数えることになり，行き先がない節 5 と 8 が返る
assert sources(NEXT, A_SELF, B_INDEG) == [5, 8]
assert sources(NEXT, A_SELF, B_NEXT) == [5, 8]
