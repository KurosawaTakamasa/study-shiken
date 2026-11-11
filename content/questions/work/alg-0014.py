"""
alg-0014（二重ループの実行回数）のトレース表を作るプログラム。
問題のプログラムをそのまま動かし，内側の繰返しの1回ごとに i，j，i × j，cnt（処理後）を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


n = 5
cnt = 0
for i in range(1, n + 1):
    for j in range(i, n + 1):
        even = mod(i * j, 2) == 0
        if even:
            cnt += 1
        out([i, j, i * j, "はい" if even else "いいえ", cnt])
assert cnt == 9
