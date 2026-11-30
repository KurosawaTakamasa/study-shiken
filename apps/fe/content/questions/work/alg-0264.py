"""
alg-0264（パスカルの三角形の段を，一つの配列を後ろから書き換えて順に求める（二項係数））のトレース表を作るプログラム。
空欄 a，b に正解（j を i から 2 まで 1 ずつ減らす，c[j] + c[j − 1]）を入れて，
関数 pascalRow を pascalRow(5) として動かし，外側の for の繰返しの1回ごとに，
i と，その回を終えた後の配列 c の中身（c[1]〜c[6]）を，トレース表の1行として出力します
（最初の行は，外側の for に入る前の状態です）。
あわせて，いろいろな n で二項係数と一致すること，正解の組合せが一つだけであること，
誤りの選択肢で求めた値を assert で確かめます（print はしません）。
"""
import json
import os
import sys
from math import comb

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_UP = "j を 2 から i まで 1 ずつ増やす"
A_DOWN = "j を i から 2 まで 1 ずつ減らす"
B_PREV = "c[j] + c[j − 1]"
B_NEXT = "c[j] + c[j + 1]"


def pascal_row(n, a=A_DOWN, b=B_PREV, trace=False):
    c = Array([0] * (n + 1))
    c[1] = 1
    if trace:
        emit(["開始"] + [c[k] for k in range(1, n + 2)])
    for i in range(2, n + 2):
        js = range(2, i + 1) if a == A_UP else range(i, 1, -1)
        for j in js:
            c[j] = c[j] + c[j - 1] if b == B_PREV else c[j] + c[j + 1]
        if trace:
            emit([i] + [c[k] for k in range(1, n + 2)])
    return [c[k] for k in range(1, n + 2)]


def safe(n, a, b):
    """配列の範囲の外を使ったら "エラー" を返す"""
    try:
        return pascal_row(n, a, b)
    except PseudoIndexError:
        return "エラー"


assert pascal_row(5, trace=True) == [1, 5, 10, 10, 5, 1]
for n in range(0, 12):
    assert pascal_row(n) == [comb(n, k) for k in range(n + 1)], n

CHOICES = {
    "ア": (A_UP, B_PREV),
    "イ": (A_UP, B_NEXT),
    "ウ": (A_DOWN, B_PREV),
    "エ": (A_DOWN, B_NEXT),
}
ok = [k for k, (a, b) in CHOICES.items() if all(safe(n, a, b) == [comb(n, m) for m in range(n + 1)] for n in range(1, 8))]
assert ok == ["ウ"], ok

# ア：前から書き換えると，同じ回の中で書き換えた後の c[j − 1] を使ってしまう（pascalRow(5) は {1, 5, 14, 28, 42, 42}）
assert safe(5, A_UP, B_PREV) == [1, 5, 14, 28, 42, 42]
assert safe(2, A_UP, B_PREV) == [1, 2, 2]
# イ・エ：c[j + 1] は，j が i のときに n + 1 段目の外側（要素番号 n + 2）を読んで範囲の外になる
assert safe(5, A_UP, B_NEXT) == "エラー"
assert safe(5, A_DOWN, B_NEXT) == "エラー"
# n が 0 でなければ，イ・エは必ず範囲の外を読む（最後の回で j が n + 1 のときの c[n + 2]）
assert all(safe(n, a, B_NEXT) == "エラー" for n in range(1, 8) for a in (A_UP, A_DOWN))
