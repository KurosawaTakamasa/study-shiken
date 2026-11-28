"""
alg-0248（合計を比率で分け，切り捨てた端数を余りの大きい順に1ずつ配る）のトレース表を作るプログラム。
空欄 a，b に正解（(total × ratio[i]) mod rsum，total − given）を入れて，
関数 allot を allot(100, {1, 3, 6, 6}) として動かし，
はじめの for の繰返しごと（商と余りを求める）と，後の for の繰返しごと（1ずつ配る）に，
トレース表の1行として出力します。
あわせて，いろいろな入力で割当ての合計が total に等しく，余りの大きい順に配られていること，
誤りの選択肢の値がよくある間違いから来ることを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_EXPR = {
    "(total × ratio[i]) mod rsum": lambda total, r, rsum: mod(total * r, rsum),
    "ratio[i] mod rsum": lambda total, r, rsum: mod(r, rsum),
}
B_EXPR = {
    "total − given": lambda total, given, rsum: total - given,
    "total mod rsum": lambda total, given, rsum: mod(total, rsum),
}


def allot(total, ratio_values, a="(total × ratio[i]) mod rsum", b="total − given", trace=False):
    ratio = Array(ratio_values)
    n = ratio.length
    rsum = 0
    for i in range(1, n + 1):
        rsum = rsum + ratio[i]
    share = Array([0] * n)
    rem = Array([0] * n)
    given = 0
    for i in range(1, n + 1):
        share[i] = div(total * ratio[i], rsum)
        rem[i] = A_EXPR[a](total, ratio[i], rsum)
        given = given + share[i]
        if trace:
            emit(["商と余り", f"i = {i}", share[i], rem[i], given, "{" + ", ".join(str(v) for v in share) + "}"])
    for k in range(1, B_EXPR[b](total, given, rsum) + 1):
        m = 1
        for i in range(2, n + 1):
            if rem[i] > rem[m]:
                m = i
        chosen = rem[m]  # トレース表には，−1 にする前の余りを出す
        share[m] = share[m] + 1
        rem[m] = -1
        if trace:
            emit(["1ずつ配る", f"k = {k}，m = {m}", share[m], chosen, given, "{" + ", ".join(str(v) for v in share) + "}"])
    return share.to_list()


def expected(total, ratio):
    """最大剰余方式（余りが同じなら要素番号の小さい方を先）による正しい割当て（確かめ用）"""
    rsum = sum(ratio)
    sh = [total * r // rsum for r in ratio]
    order = sorted(range(len(ratio)), key=lambda i: (-(total * ratio[i] % rsum), i))
    for i in order[: total - sum(sh)]:
        sh[i] += 1
    return sh


CORRECT = allot(100, [1, 3, 6, 6], trace=True)
assert CORRECT == [6, 19, 38, 37]
for total in [7, 50, 100, 1000, 9999]:
    for ratio in itertools.product(range(1, 6), repeat=3):
        got = allot(total, list(ratio))
        assert got == expected(total, list(ratio)) and sum(got) == total

CHOICES = {
    "ア": ("(total × ratio[i]) mod rsum", "total − given", [8, 18, 37, 37]),
    "イ": ("(total × ratio[i]) mod rsum", "total − given", [6, 19, 38, 38]),
    "ウ": ("ratio[i] mod rsum", "total − given", [6, 18, 38, 38]),
    "エ": ("(total × ratio[i]) mod rsum", "total − given", [6, 19, 38, 37]),
    "オ": ("(total × ratio[i]) mod rsum", "total mod rsum", [6, 19, 38, 37]),
}
# ア：切り捨てた端数（2）を全て先頭の人に足した結果
first = [100 * r // 16 for r in [1, 3, 6, 6]]
first[0] += 100 - sum(first)
assert first == CHOICES["ア"][2]
# イ：四捨五入した結果（合計が 101 になり，total と合わない）
rounded = [(2 * 100 * r + 16) // 32 for r in [1, 3, 6, 6]]
assert rounded == CHOICES["イ"][2] and sum(rounded) == 101
# ウ：余りの代わりに比率の大きい順に配った結果
assert allot(100, [1, 3, 6, 6], a="ratio[i] mod rsum") == CHOICES["ウ"][2]
# オ：配る回数を total mod rsum（4）にすると，配りすぎて合計が total を超える
over = allot(100, [1, 3, 6, 6], b="total mod rsum")
assert sum(over) == 102 and over != CORRECT
# 正しく動き，c も一致するのはエだけ
good = [
    k
    for k, (a, b, c) in CHOICES.items()
    if all(allot(t, list(r), a, b) == expected(t, list(r)) for t in [100, 1000] for r in itertools.product(range(1, 5), repeat=3))
    and c == CORRECT
]
assert good == ["エ"], good
