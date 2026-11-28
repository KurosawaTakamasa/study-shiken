"""
alg-0084（分散の計算）のトレース表を作るプログラム。
関数 variance の空欄 a に正解（エ：mean × mean）を入れて variance({2, 4, 4, 4, 5, 5, 7, 9}) を動かし，
繰返しの1回ごとに，i・data[i]・s・sq を，トレース表の1行として JSON の配列で出力します。
繰返しのあとの mean と戻り値は，表の見出し（caption）に書くので，ここでは assert で確かめるだけにします。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def variance(data):
    n = data.length
    s = 0
    sq = 0
    for i in range(1, n + 1):
        s = s + data[i]
        sq = sq + data[i] * data[i]
        emit([i, data[i], s, sq])
    mean = s / n  # 実数として計算する
    assert (s, sq, mean) == (40, 232, 5)
    return sq / n - mean * mean  # 空欄 a：mean × mean


assert variance(Array([2, 4, 4, 4, 5, 5, 7, 9])) == 4  # 空欄 b
