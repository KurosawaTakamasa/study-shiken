"""
alg-0204（異常な値が続けて3回出たら止める監視）のトレース表を作るプログラム。
手続 monitor を問題文の引数で動かし，測定値を1件調べるたびに，i・temp[i]・run・stopped・stops・lastPos を
トレース表の1行として出力します。
あわせて，誤りの選択肢が次の誤解から出てくる値であること，正解の選択肢だけが正しい動きと一致することを
assert で確かめます（print はしません）。
  - 連続でなく累計で数える（基準以下でも run を 0 に戻さない）
  - 再開のときに run を 0 に戻さない
  - 停止中の値も数える（停止中かどうかを見ない）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def show(v):
    """負の数は，問題文と同じ全角のマイナス（−）で表す"""
    return str(v).replace("-", "−")


def monitor(temp, limit, mode="ok", trace=False):
    run, stops, last_pos = 0, 0, 0
    stopped = False
    for i in range(1, temp.length + 1):
        if mode == "count_stopped":
            # 誤解：停止中かどうかを見ずに，基準を超えた値を数え続ける（3回続くたびに停止を1回と数える）
            if temp[i] > limit:
                run += 1
                if run == 3:
                    stops += 1
                    last_pos = i
                    run = 0
            else:
                run = 0
            continue
        if stopped:
            if temp[i] == -1:
                stopped = False
                if mode != "noreset":
                    run = 0
        elif temp[i] > limit:
            run += 1
            if run == 3:
                stopped = True
                stops += 1
                last_pos = i
        else:
            if mode != "total":
                run = 0
        if trace:
            emit([i, show(temp[i]), run, str(stopped).lower(), stops, last_pos])
    return f"{stops}，{last_pos}"


def data():
    return Array([85, 79, 82, 83, 84, 86, 87, 88, -1, 81, 82, 83, -1, 84, 75, 85, 86])


CORRECT = monitor(data(), 80, trace=True)
CHOICES = ["1，5", "2，12", "3，12", "3，17"]  # ア〜エ
assert CORRECT == CHOICES[1]
assert monitor(data(), 80, "noreset") == CHOICES[0]
assert monitor(data(), 80, "count_stopped") == CHOICES[2]
assert monitor(data(), 80, "total") == CHOICES[3]
assert len(set(CHOICES)) == 4
assert [i for i, v in enumerate(CHOICES) if v == CORRECT] == [1]
