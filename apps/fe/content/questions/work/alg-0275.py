"""
alg-0275（税込み価格の端数処理：品目ごとに切り捨てる場合と，合計してから切り捨てる場合の差）のトレース表を作るプログラム。
手続 taxDiff を prices ＝ {198, 298, 95, 150}，rate ＝ 8 で動かし，for の繰返しの1回ごとに，
i・prices[i]・その品目の税込み価格（切捨て）・byItem・total を，トレース表の1行として出力します。
あわせて，誤りの選択肢の値がよくある間違いから来ることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def tax_diff(prices_list, rate, trace=False):
    prices = Array(prices_list)
    by_item = 0
    total = 0
    for i in range(1, prices.length + 1):
        by_item = by_item + div(prices[i] * (100 + rate), 100)
        total = total + prices[i]
        if trace:
            emit([i, prices[i], div(prices[i] * (100 + rate), 100), by_item, total])
    by_total = div(total * (100 + rate), 100)
    return by_item, by_total - by_item


P = [198, 298, 95, 150]
assert tax_diff(P, 8, trace=True) == (798, 2)

CHOICES = {"ア": (798, 2), "イ": (798, 3), "ウ": (800, -2), "エ": (801, -1)}
# イ：端数の出る品目の数（3品目）を差と考えた場合
assert sum(1 for p in P if p * 108 % 100 != 0) == 3
# ウ：二つの求め方を取り違えた場合（1番目に合計してからの値，2番目に逆向きの差）
by_total = sum(P) * 108 // 100
assert (by_total, 798 - by_total) == CHOICES["ウ"]
# エ：品目ごとに四捨五入した場合
rounded = sum((p * 108 + 50) // 100 for p in P)
assert (rounded, by_total - rounded) == CHOICES["エ"]
assert [k for k, v in CHOICES.items() if v == tax_diff(P, 8)] == ["ア"]
