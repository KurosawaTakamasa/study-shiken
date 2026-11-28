"""
alg-0101（値ごとの出現回数の集計）のトレース表を作るプログラム。
手続 tally の空欄 a に正解（1）を入れ、
tally({"red", "blue", "red", "green", "blue", "red"}) として動かします。
繰返しの1回ごとに、i・words[i]・indexOf の結果 k・処理（登録／加算）・keys・counts を、
トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

keys = Array()  # 大域：要素数0の配列
counts = Array()


def fmt(arr):
    """配列を擬似言語の書き方 {1, 2, 3} の文字列にする"""
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def index_of(arr, w):
    """配列 arr に w があればその要素番号（1から）、なければ 0 を返す"""
    for k in range(1, arr.length + 1):
        if arr[k] == w:
            return k
    return 0


def tally(words):
    for i in range(1, words.length + 1):
        k = index_of(keys, words[i])
        if k == 0:
            keys.append(words[i])
            counts.append(1)  # 空欄 a（正解エ）
            action = "登録"
        else:
            counts[k] = counts[k] + 1
            action = "加算"
        emit([i, words[i], k, action, fmt(keys), fmt(counts)])


tally(Array(["red", "blue", "red", "green", "blue", "red"]))
assert counts == [3, 2, 1]  # 空欄 b
