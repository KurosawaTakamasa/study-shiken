"""
alg-0211（スイッチを押すたびに反転する論理型の変数）のトレース表を作るプログラム。
関数 lightTime を，押した時刻 {3, 7, 10, 18, 25}，終了の時刻 30 で動かし，繰返しの1回ごとに，
i・press[i]・加えた時間・total・反転した後の on を，トレース表の1行として出力します。
最後に，繰返しの後の処理（点灯したままなら終了の時刻までを加える）も1行として出力します。
あわせて，誤りの選択肢が，よくある誤り（偶数・奇数の取り違え，消灯していた時間の合計，
最後に点灯したままの時間を加えない）をしたときの結果であり，正解とは一致しないことを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def tf(b):
    return "true" if b else "false"


def light_time(values, end, start_on=False, count_off=False, add_last=True, trace=False):
    """
    start_on=True は「最初は点灯している」と取り違えたとき（偶数・奇数の取り違え），
    count_off=True は消灯していた時間を合計したとき，
    add_last=False は最後に点灯したままの時間を加えなかったときの動き。
    """
    press = Array(values)
    on = start_on
    total = 0
    prev = 0
    for i in range(1, press.length + 1):
        added = 0
        if on != count_off:
            added = press[i] - prev
            total = total + added
        on = not on
        prev = press[i]
        if trace:
            emit([i, press[i], added, total, tf(on)])
    if add_last and (on != count_off):
        total = total + (end - prev)
        if trace:
            emit(["繰返しの後", "−", end - prev, total, tf(on)])
    elif trace:
        emit(["繰返しの後", "−", 0, total, tf(on)])
    return f"{tf(on)}，{total}"


PRESS, END = [3, 7, 10, 18, 25], 30
CORRECT = light_time(PRESS, END, trace=True)
assert CORRECT == "true，17", CORRECT

CHOICES = {
    "ア": "false，13",
    "イ": "false，17",
    "ウ": "true，17",
    "エ": "true，12",
    "オ": "true，13",
}
assert light_time(PRESS, END, start_on=True) == CHOICES["ア"], light_time(PRESS, END, start_on=True)
assert light_time(PRESS, END, add_last=False) == CHOICES["エ"]  # 最後の点灯中の時間を加えない
assert light_time(PRESS, END, count_off=True) == CHOICES["オ"], light_time(PRESS, END, count_off=True)
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ウ"]
assert len(set(CHOICES.values())) == len(CHOICES)
