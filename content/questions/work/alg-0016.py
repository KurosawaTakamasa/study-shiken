"""
alg-0016（再帰関数の呼出し回数）のトレース表を作るプログラム。
fib(6) を動かし，関数 fib が呼び出された順に，呼出しの番号，n，その呼出しの戻り値を出力する。
（戻り値は呼出しが終わってから決まるので，いったん記録してから，呼び出された順に並べて出力する）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


calls = []  # [呼出しの番号, n, 戻り値]


def fib(n):
    rec = [len(calls) + 1, n, None]
    calls.append(rec)
    if n <= 2:
        rec[2] = 1
        return 1
    v = fib(n - 1) + fib(n - 2)
    rec[2] = v
    return v


assert fib(6) == 8 and len(calls) == 15
for row in calls:
    out(row)
