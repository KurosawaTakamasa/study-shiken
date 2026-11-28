"""
alg-0006（整数の各桁の反転）のトレース表を作るプログラム。
関数 rev を rev(1230) として動かし、繰返しの1回ごとに、n mod 10・r の計算・更新後の n を、
トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def rev(n):
    r = 0
    emit(["開始", "－", r, n])
    times = 0
    while n > 0:
        times += 1
        digit = mod(n, 10)
        new_r = r * 10 + digit
        emit_row = [f"{times}回目", digit, f"{r} × 10 + {digit} ＝ {new_r}"]
        r = new_r
        n = div(n, 10)
        emit(emit_row + [n])
    return r


assert rev(1230) == 321  # 正解イ
