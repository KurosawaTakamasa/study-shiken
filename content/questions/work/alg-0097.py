"""
alg-0097（最大値と2番目に大きい値）のトレース表を作るプログラム。
問題文には呼び出しの例がないため、解説のトレースと同じ data ＝ {3, 7, 9, 8} で、
手続 top2 の空欄に正解（エ：second ← first）を入れて動かします。
繰返しの1回ごとに、i・data[i]・判定・first・second を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def top2(data):
    if data[1] > data[2]:
        first, second = data[1], data[2]
    else:
        first, second = data[2], data[1]
    emit(["開始", "－", "－", first, second])
    for i in range(3, data.length + 1):
        if data[i] > first:
            judge = f"{data[i]} > {first}"
            second = first  # 空欄：正解エ（first を上書きする前に2番目へ移す）
            first = data[i]
        elif data[i] > second:
            judge = f"{data[i]} > {second}（second より大）"
            second = data[i]
        else:
            judge = "どちらでもない"
        emit([i, data[i], judge, first, second])
    return first, second


assert top2(Array([3, 7, 9, 8])) == (9, 8)
