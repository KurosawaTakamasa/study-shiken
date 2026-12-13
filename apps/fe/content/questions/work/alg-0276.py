"""
alg-0276（数字の並びから k 個の数字を取り除いて最も小さい数を作る：スタック）のトレース表を作るプログラム。
空欄 a に正解（st[stの要素数] > d[i]）を入れて，d ＝ {4, 2, 2, 7, 3, 5, 3, 6}，k ＝ 3 で関数 removeDigits を動かし，
for の繰返しの1回ごとに，i・d[i]・その回に取り除いた数字・rest・st を，トレース表の1行として出力します。
あわせて，全ての取り除き方を調べた結果と一致するのが正解の a だけであること，
解答群のうち正解（オ）だけが条件を満たすことを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "st[stの要素数] < d[i]": lambda top, x: top < x,
    "st[stの要素数] ≧ d[i]": lambda top, x: top >= x,
    "st[stの要素数] > d[i]": lambda top, x: top > x,
}


def fmt(st):
    return "{" + ", ".join(str(v) for v in st) + "}"


def remove_digits(d_list, k, a, trace=False):
    d = Array(d_list)
    st = Array([])
    rest = k
    for i in range(1, d.length + 1):
        removed = []
        while st.length > 0 and rest > 0 and A[a](st[st.length], d[i]):
            removed.append(st.remove_last())
            rest = rest - 1
        st.append(d[i])
        if trace:
            emit([i, d[i], "，".join(map(str, removed)) if removed else "なし", rest, fmt(st)])
    while rest > 0:
        st.remove_last()
        rest = rest - 1
    return st.to_list()


def expected(d, k):
    """見本：k 個の取り除き方を全て調べて，最も小さい数になる並びを選ぶ（桁数が同じなので，並びの比較でよい）"""
    return min(list(c) for c in itertools.combinations(d, len(d) - k))


D, K = [4, 2, 2, 7, 3, 5, 3, 6], 3
CA = "st[stの要素数] > d[i]"
assert remove_digits(D, K, CA, trace=True) == [2, 2, 3, 3, 6] == expected(D, K)
# 問題文の例
assert remove_digits([5, 2, 9, 1], 2, CA) == [2, 1]
assert remove_digits([1, 2, 3, 4], 2, CA) == [1, 2]

rnd = random.Random(276)
TESTS = [(D, K)]
for _ in range(3000):
    n = rnd.randint(1, 8)
    TESTS.append(([rnd.randint(1, 9) for _ in range(n)], rnd.randint(0, n - 1)))


def ok(a):
    return all(remove_digits(d, k, a) == expected(d, k) for d, k in TESTS)


def s(xs):
    return "，".join(map(str, xs))


CHOICES = {
    "ア": ("st[stの要素数] < d[i]", "2，2，3，3，6"),
    "イ": ("st[stの要素数] < d[i]", "2，3，5，3，6"),
    "ウ": ("st[stの要素数] ≧ d[i]", "2，2，3，3，6"),
    "エ": ("st[stの要素数] ≧ d[i]", "2，3，5，3，6"),
    "オ": ("st[stの要素数] > d[i]", "2，2，3，3，6"),
    "カ": ("st[stの要素数] > d[i]", "2，3，5，3，6"),
}
assert [k for k, (a, c) in CHOICES.items() if ok(a) and s(expected(D, K)) == c] == ["オ"]
# 誤りの a を入れたプログラムの戻り値（choiceNotes の根拠）
assert s(remove_digits(D, K, "st[stの要素数] ≧ d[i]")) == "2，3，5，3，6"
assert s(remove_digits(D, K, "st[stの要素数] < d[i]")) == "7，3，5，3，6"
