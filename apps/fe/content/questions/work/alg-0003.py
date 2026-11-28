"""
alg-0003（再帰関数のトレース）のトレース表を作るプログラム。
関数 g を g(13) として動かし、呼び出された順に、n・n mod 2・次の呼出し・その呼出しの戻り値を、
トレース表の1行として JSON の配列で出力します。
戻り値は、深い呼出しから順に決まるので、いったん行を集めてから、最後にまとめて出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod

rows = []  # 呼び出された順の行（戻り値はあとで埋める）


def g(n):
    row = [len(rows) + 1, f"g({n})", n, "－", "なし", None]
    rows.append(row)
    if n == 0:
        row[5] = 0
        return 0
    row[3] = mod(n, 2)
    row[4] = f"g({div(n, 2)})"
    value = mod(n, 2) + g(div(n, 2))
    row[5] = value
    return value


result = g(13)
assert result == 3 and len(rows) == 5  # 正解イ：戻り値 3、呼出し 5 回
for row in rows:
    print(json.dumps([str(v) for v in row], ensure_ascii=False))
