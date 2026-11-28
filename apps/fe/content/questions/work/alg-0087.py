"""
alg-0087（チェックディジットの計算）のトレース表を作るプログラム。
正解イ（a：(10 − (s mod 10)) mod 10）を入れた checkDigit を
checkDigit({4, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9}) で動かし，i ごとに s に足す値と s を1行ずつ出力する。
最後の行は return の式の値（戻り値）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def check_digit(d):
    s = 0
    for i in range(1, 13):
        if mod(i, 2) == 0:
            add = 3 * d[i]  # 偶数桁目は3倍して足す
            out([i, d[i], f"3 × {d[i]} ＝ {add}", s + add])
        else:
            add = d[i]
            out([i, d[i], add, s + add])
        s = s + add
    r = mod(10 - mod(s, 10), 10)  # 空欄a
    out(["return", "", f"(10 − ({s} mod 10)) mod 10", r])
    return r


assert check_digit(Array([4, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9])) == 4
