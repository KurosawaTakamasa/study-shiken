"""
alg-0102（線形合同法による乱数列）のトレース表を作るプログラム。
x ← 7 から始めて、x ← (5 × x + 3) mod 16 を4回繰り返し、
1回ごとに i・計算の式・新しい x を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import mod


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


x = 7
out = []
for i in range(1, 5):
    before = x
    x = mod(5 * x + 3, 16)
    out.append(x)
    emit([i, f"(5 × {before} ＋ 3) mod 16 ＝ {5 * before + 3} mod 16", x])
assert out == [6, 1, 8, 11]  # 正解ア
