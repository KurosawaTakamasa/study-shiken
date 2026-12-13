"""
alg-0282（時差のある都市の間の到着時刻：24時間の繰上がりと日付のずれ）のトレース表を作るプログラム。
手続 arrival(23, 45, 640, −8) を動かし，total と day の値が変わるたびに，
行った処理・total・day を，トレース表の1行として出力します。
あわせて，誤りの選択肢の値がよくある間違いから来ることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def arrival(dep_h, dep_m, flight, diff, trace=False):
    total = dep_h * 60 + dep_m + flight + diff * 60
    day = 0
    if trace:
        emit(["初めの計算", total, day])
    while total >= 1440:
        total = total - 1440
        day = day + 1
        if trace:
            emit(["1440 を引く", total, day])
    while total < 0:
        total = total + 1440
        day = day - 1
        if trace:
            emit(["1440 を足す", total, day])
    return (day, div(total, 60), mod(total, 60))


assert arrival(23, 45, 640, -8, trace=True) == (1, 2, 25)
# 問題文の例（前の日になる場合）
assert arrival(1, 30, 120, -5) == (-1, 22, 30)

CHOICES = {"ア": (0, 2, 25), "イ": (1, 1, 25), "ウ": (1, 2, 25), "エ": (1, 10, 25), "オ": (1, 18, 25)}
assert [k for k, v in CHOICES.items() if v == arrival(23, 45, 640, -8)] == ["ウ"]
# ア：時刻は正しいが，日付の繰上がりを数えなかった場合
# イ：分の繰上がり（45分＋40分＝85分）を時に足さなかった場合（23＋10−8＝25時 → 翌日の1時，分は 85−60＝25）
assert ((23 + 10 - 8) - 24, (45 + 40) - 60) == (1, 25)
# エ：時差を計算に入れなかった場合
assert arrival(23, 45, 640, 0) == CHOICES["エ"]
# オ：時差の符号を逆にした場合
assert arrival(23, 45, 640, 8) == CHOICES["オ"]
