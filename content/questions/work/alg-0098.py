"""
alg-0098（硬貨の枚数の計算）のトレース表を作るプログラム。
関数 coinCount を coinCount(1260) として動かし、繰返しの1回ごとに、
k・coins[k]・商（その硬貨の枚数）・cnt・更新後の amount を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div, mod


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def coin_count(amount):
    coins = Array([500, 100, 50, 10])
    cnt = 0
    emit(["開始", "－", "－", cnt, amount])
    for k in range(1, coins.length + 1):
        q = div(amount, coins[k])  # amount ÷ coins[k] の商
        cnt = cnt + q
        amount = mod(amount, coins[k])
        emit([k, coins[k], q, cnt, amount])
    return cnt


assert coin_count(1260) == 6  # 正解イ
