"""
alg-0009（うるう年の判定）のトレース表を作るプログラム。
関数 isLeap の空欄に正解（a：y mod 400 が 0 と等しい、b：y mod 100 が 0 と等しい）を入れ、
問題文の例の 2000年・1900年・2024年・2023年 で呼び出して、どの条件まで判定したかと戻り値を、
トレース表の1行として JSON の配列で出力します（判定しなかった条件は「－」）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import mod


def isLeap(y):
    """戻り値と、3つの条件それぞれの判定（成立・不成立・判定しなかった＝－）を返す"""
    marks = ["－", "－", "－"]
    conds = [mod(y, 400) == 0, mod(y, 100) == 0, mod(y, 4) == 0]  # a, b, 4 の判定
    answers = [True, False, True]
    for k in range(3):
        marks[k] = "成立" if conds[k] else "不成立"
        if conds[k]:
            return answers[k], marks
    return False, marks


expected = {2000: True, 1900: False, 2024: True, 2023: False}
for y, want in expected.items():
    value, marks = isLeap(y)
    assert value == want
    print(json.dumps([str(y)] + marks + ["true" if value else "false"], ensure_ascii=False))
