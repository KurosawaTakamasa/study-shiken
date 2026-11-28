"""
alg-0078（3又は5の倍数の和）のトレース表を作るプログラム。
関数 sum35 の空欄 a に正解（ウ：or）を入れて sum35(20) を動かし，
繰返しの1回ごとに，i・i mod 3・i mod 5・加算したか・s を，トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import mod


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def sum35(n):
    s = 0
    for i in range(1, n + 1):
        added = (mod(i, 3) == 0) or (mod(i, 5) == 0)  # 空欄 a：or
        if added:
            s = s + i
        emit([i, mod(i, 3), mod(i, 5), "する" if added else "しない", s])
    return s


assert sum35(20) == 98  # 空欄 b
