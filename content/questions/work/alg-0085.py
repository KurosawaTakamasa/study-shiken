"""
alg-0085（中央値の計算）のトレース表を作るプログラム。
正解ウ（a：n ÷ 2 の商 + 1，b：n ÷ 2 の商）を入れた median を，
問題文の例 {1, 3, 8} と {1, 3, 8, 10} で動かし，参照する要素番号と戻り値を1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def median(data):
    n = data.length
    if mod(n, 2) == 1:
        a = div(n, 2) + 1  # 空欄a：真ん中の要素番号
        out([data, n, mod(n, 2), a, data[a]])
        return data[a]
    b = div(n, 2)  # 空欄b：真ん中の二つのうち前のほう
    v = (data[b] + data[div(n, 2) + 1]) / 2  # 実数として計算する
    out([data, n, mod(n, 2), f"{b} と {div(n, 2) + 1}", f"{v:g}"])
    return v


assert median(Array([1, 3, 8])) == 3
assert median(Array([1, 3, 8, 10])) == 5.5
