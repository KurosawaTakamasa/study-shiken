"""
alg-0073（素因数分解）のトレース表を作るプログラム。
手続 factor を factor(360) として動かし（空欄はなく，正解はア：出力 2, 2, 2, 3, 3, 5，p ← p + 1 は3回），
while の繰返しの1回ごとに，n・p・割り切れるか・行った処理を，トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def factor(n):
    p = 2
    out = []      # 出力した値（確かめ用）
    count = 0     # p ← p + 1 を実行した回数（確かめ用）
    k = 0         # 繰返しの何回目か
    while n > 1:
        k += 1
        if mod(n, p) == 0:
            out.append(p)
            emit([k, n, p, "はい", f"{p} を出力，n ← {div(n, p)}"])
            n = div(n, p)
        else:
            count += 1
            emit([k, n, p, "いいえ", f"p ← {p + 1}（{count}回目）"])
            p = p + 1
    return out, count


out, count = factor(360)
assert out == [2, 2, 2, 3, 3, 5] and count == 3
