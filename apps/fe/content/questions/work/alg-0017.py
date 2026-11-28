"""
alg-0017（素数の判定）のトレース表を作るプログラム。
正解ウ（a：i × i ≦ n，b：false）を入れた isPrime を，解説の例の n ＝ 9 と n ＝ 13 で動かし，
while の条件を調べるたびに n，i，条件の結果，n mod i，結果を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def is_prime(n):
    i = 2
    while True:
        cond = i * i <= n  # a
        if not cond:
            out([n, i, "false", "-", "true を返す"])  # return not false
            return True
        r = mod(n, i)
        if r == 0:
            out([n, i, "true", r, "false を返す"])  # b
            return False
        out([n, i, "true", r, ""])
        i += 1


assert is_prime(9) is False
assert is_prime(13) is True
