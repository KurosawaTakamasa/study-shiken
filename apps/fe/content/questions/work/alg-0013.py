"""
alg-0013（最後に現れる位置の探索）のトレース表を作るプログラム。
正解ウ（a：dataの要素数 から 1 まで 1 ずつ減らす，b：i）を入れた findLast を
findLast({4, 2, 7, 2, 5}, 2) で動かし，調べた i ごとの値を1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def find_last(data, x):
    # a：末尾から先頭へ向かって調べる
    for i in range(data.length, 0, -1):
        if data[i] == x:
            out([i, data[i], f"はい（{i} を返す）"])
            return i  # b：要素番号 i を返す
        out([i, data[i], "いいえ"])
    return 0


assert find_last(Array([4, 2, 7, 2, 5]), 2) == 4
