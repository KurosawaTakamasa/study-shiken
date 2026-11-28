"""
alg-0106（ビット列による集合の表現）のトレース表を作るプログラム。
関数 toList の空欄 a に正解（1 << (k − 1)）を入れ、toList(22 ∧ 13)（s ＝ 4）として動かします。
繰返しの1回ごとに k・1 << (k − 1)・s ∧ (1 << (k − 1))・result を、トレース表の1行として JSON の配列で出力します。
（擬似言語の ∧ は Python の &、<< は Python の << にあたります）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def fmt(arr):
    """配列を擬似言語の書き方 {1, 2, 3} の文字列にする"""
    return "{" + ", ".join(str(v) for v in arr) + "}"


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def to_list(s):
    result = Array()
    for k in range(1, 6):
        mask = 1 << (k - 1)  # 空欄 a（正解イ）
        if (s & mask) != 0:
            result.append(k)
        emit([k, mask, s & mask, fmt(result)])
    return result


assert to_list(22 & 13) == [3]  # 空欄 b
