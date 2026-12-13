"""
alg-0294（複数の単語に共通する書き出しの部分のうち，最も長いものの長さ）のトレース表を作るプログラム。
空欄 a，b に正解（m，j − 1）を入れた関数 prefixLen を，w = {"station", "stay", "status"} で動かし，
for の繰返しの1回ごとに，i・w[i]・while を抜けたときの j・更新後の m を，トレース表の1行として出力します
（最初の行は，for に入る前の状態です）。
あわせて，解答群の4つの組合せのうち正解（イ）だけが，いろいろな単語の並びで正しいことを assert で確かめます。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def char_at(s, k):
    """s の k 文字目（k は 1 から）。範囲の外はエラーにする"""
    if k < 1 or k > len(s):
        raise IndexError(k)
    return s[k - 1]


def prefix_len(words, a="m", b="j − 1", trace=False):
    w = Array(words)
    m = len(w[1])
    if trace:
        emit(["開始", w[1], "", m])
    for i in range(2, w.length + 1):
        j = 1
        while j <= (m if a == "m" else len(w[1])) and j <= len(w[i]) and char_at(w[1], j) == char_at(w[i], j):
            j = j + 1
        m = j - 1 if b == "j − 1" else j
        if trace:
            emit([i, w[i], j, m])
    return m


def expected(words):
    """全ての単語で先頭から同じ文字が続く長さを，1文字ずつ確かめて求める（確かめ用）"""
    n = 0
    while all(len(x) > n for x in words) and len(set(x[n] for x in words)) == 1:
        n += 1
    return n


EX = ["station", "stay", "status"]
assert prefix_len(EX, trace=True) == 3 == expected(EX)

CHOICES = {
    "ア": ("m", "j"),
    "イ": ("m", "j − 1"),
    "ウ": ("length(w[1])", "j"),
    "エ": ("length(w[1])", "j − 1"),
}
POOL = ["station", "stay", "status", "state", "star", "st", "sun", "a"]


def ok(a, b):
    for n in (1, 2, 3):
        for ws in itertools.permutations(POOL, n):
            try:
                if prefix_len(list(ws), a, b) != expected(ws):
                    return False
            except Exception:
                return False
    return True


assert [k for k, (a, b) in CHOICES.items() if ok(a, b)] == ["イ"]
# 解説に書いた値
assert prefix_len(EX, "m", "j") == 5
assert prefix_len(EX, "length(w[1])", "j − 1") == 4
assert prefix_len(EX, "length(w[1])", "j") == 5
