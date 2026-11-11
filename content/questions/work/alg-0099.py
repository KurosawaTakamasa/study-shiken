"""
alg-0099（窓口の待ち時間の計算）のトレース表を作るプログラム。
関数 totalWait の空欄 a に正解（max(arrive[i], finish)）を入れ、
arrive ＝ {0, 2, 3, 9, 10}、service ＝ {4, 3, 2, 1, 5} で動かします。
繰返しの1回ごとに、i・arrive[i]・start・その客の待ち時間・wait・finish を、
トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def total_wait(arrive, service):
    finish = 0
    wait = 0
    for i in range(1, arrive.length + 1):
        start = max(arrive[i], finish)  # 空欄 a（正解イ）
        wait = wait + (start - arrive[i])
        finish = start + service[i]
        emit([i, arrive[i], start, start - arrive[i], wait, finish])
    return wait


assert total_wait(Array([0, 2, 3, 9, 10]), Array([4, 3, 2, 1, 5])) == 6  # 空欄 b は 6
