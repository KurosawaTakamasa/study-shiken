"""
alg-0015（ハッシュ表・線形探査法）のトレース表を作るプログラム。
手続 test を動かし，add を1回呼ぶごとに，x，最初の i，調べた位置，格納後の table を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def show(arr):
    # 擬似言語の書き方に合わせ，−1 は全角のマイナス記号で表示する
    return "{" + ", ".join("−1" if v == -1 else str(v) for v in arr) + "}"


table = Array.of_length(7, -1)


def add(x):
    i = mod(x, table.length) + 1
    first = i
    visited = [i]
    while table[i] != -1:
        i = mod(i, table.length) + 1
        visited.append(i)
    table[i] = x
    out([x, first, " → ".join(str(v) for v in visited), show(table)])


for v in [15, 22, 8, 29, 6, 13]:
    add(v)
assert table.to_list() == [13, 15, 22, 8, 29, -1, 6]
