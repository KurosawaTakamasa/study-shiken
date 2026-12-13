"""
alg-0309（配列の要素を k 個分だけ回して並べ替える。3回の逆順の操作）のトレース表を作るプログラム。
空欄 a，b に正解（n − k，n − k + 1）を入れた手続 rotate を，data が {1, 2, 3, 4, 5, 6, 7}，k が 3 で動かし，
reverse を1回呼び出すたびに，配列 data の中身を，トレース表の1行として出力します（最初の行は呼び出す前）。
あわせて，いろいろな要素数 n と k（1 ≦ k < n）で，正解の組合せだけが
「末尾の k 個を先頭に回した並び」になることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def braces(data):
    return "{" + ", ".join(str(data[i]) for i in range(1, data.length + 1)) + "}"


def reverse(data, frm, to):
    i = frm
    j = to
    while i < j:
        tmp = data[i]
        data[i] = data[j]
        data[j] = tmp
        i = i + 1
        j = j - 1


# 空欄 a，b の式（n と k から値を求める関数）
EXPR = {
    "k": lambda n, k: k,
    "k + 1": lambda n, k: k + 1,
    "n − k": lambda n, k: n - k,
    "n − k + 1": lambda n, k: n - k + 1,
    "n − k + 2": lambda n, k: n - k + 2,
}


def rotate(values, k, a="n − k", b="n − k + 1", trace=False):
    data = Array(list(values))
    n = data.length
    if trace:
        emit(["開始", braces(data)])
    steps = [(1, EXPR[a](n, k)), (EXPR[b](n, k), n), (1, n)]
    for frm, to in steps:
        reverse(data, frm, to)
        if trace:
            emit([f"reverse(data, {frm}, {to})", braces(data)])
    return [data[i] for i in range(1, n + 1)]


def safe(values, k, a, b):
    try:
        return rotate(values, k, a, b)
    except PseudoIndexError:
        return "エラー"


def spec(values, k):
    """末尾の k 個を，順序を保ったまま先頭に回した並び"""
    n = len(values)
    return values[n - k:] + values[:n - k]


assert rotate([1, 2, 3, 4, 5, 6, 7], 3, trace=True) == [5, 6, 7, 1, 2, 3, 4]

CHOICES = {
    "ア": ("k", "k + 1"),
    "イ": ("k", "n − k + 1"),
    "ウ": ("n − k", "n − k"),
    "エ": ("n − k", "k + 1"),
    "オ": ("n − k", "n − k + 1"),
    "カ": ("n − k + 1", "n − k + 2"),
}
CASES = [(list(range(1, n + 1)), k) for n in range(2, 11) for k in range(1, n)]
ok = [key for key, (a, b) in CHOICES.items() if all(safe(v, k, a, b) == spec(v, k) for v, k in CASES)]
assert ok == ["オ"], ok

# 問題文の例（{1, …, 7}，k = 3）での，誤りの選択肢の結果（解説に書く値）
EX = [1, 2, 3, 4, 5, 6, 7]
assert safe(EX, 3, *CHOICES["ア"]) == [4, 5, 6, 7, 1, 2, 3]   # 先頭の 3 個が末尾に回る（逆向き）
assert safe(EX, 3, *CHOICES["イ"]) == [5, 6, 7, 4, 1, 2, 3]
assert safe(EX, 3, *CHOICES["ウ"]) == [1, 5, 6, 7, 2, 3, 4]   # 4 番目の要素を2回の逆順で使ってしまう
assert safe(EX, 3, *CHOICES["エ"]) == [1, 5, 6, 7, 2, 3, 4]   # この例では k + 1 と n − k がどちらも 4
assert safe(EX, 3, *CHOICES["カ"]) == [6, 7, 1, 2, 3, 4, 5]   # 末尾の 2 個しか先頭に回らない
# エは，n が k のちょうど 2 倍のときだけ正しい結果になる（n − k と k が等しいため）
assert safe([1, 2, 3, 4, 5, 6], 3, *CHOICES["エ"]) == spec([1, 2, 3, 4, 5, 6], 3)
