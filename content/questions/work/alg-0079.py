"""
alg-0079（符号を交互に変えた和）のトレース表を作るプログラム。
関数 alt を alt({5, 3, 8, 2, 6}) として動かし（正解はウ：14），
繰返しの1回ごとに，i・data[i]・そのときの sign・加算する値・加算後の s を，トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def num(v):
    """負の数を，問題文と同じ全角のマイナス記号（−）で表した文字列にする"""
    return f"−{-v}" if v < 0 else str(v)


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([num(v) if isinstance(v, int) else v for v in row], ensure_ascii=False))


def alt(data):
    s = 0
    sign = 1
    for i in range(1, data.length + 1):
        s = s + sign * data[i]
        emit([i, data[i], sign, sign * data[i], s])  # sign は，加算に使った（反転する前の）値
        sign = -sign
    return s


assert alt(Array([5, 3, 8, 2, 6])) == 14
