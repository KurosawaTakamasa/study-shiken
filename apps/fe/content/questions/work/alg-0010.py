"""
alg-0010（10進数から2進数への変換）のトレース表を作るプログラム。
関数 toBinary の空欄に正解（str(n mod 2) + s）を入れて toBinary(6) を動かし、
繰返しの1回ごとに、その回の初めの n・n mod 2・更新後の s・更新後の n を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def toBinary(n):
    s = ""
    times = 0
    while n > 0:
        times += 1
        before = n
        s = str(mod(n, 2)) + s  # 正解イ
        n = div(n, 2)
        emit([f"{times}回目", before, mod(before, 2), f'"{s}"', n])
    return s


assert toBinary(6) == "110"
