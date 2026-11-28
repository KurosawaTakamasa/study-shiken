"""
alg-0022（ユークリッドの互除法）のトレース表を作るプログラム。
gcd(126, 48) を動かし，while の繰返しの1回ごとに，繰返しの回数，処理前の a と b，r，処理後の a と b を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def gcd(a, b):
    k = 0
    while b != 0:
        k += 1
        a0, b0 = a, b
        r = mod(a, b)
        a = b
        b = r
        out([f"{k}回目", a0, b0, r, a, b])
    return a, k


assert gcd(126, 48) == (6, 5)
