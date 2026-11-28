"""
alg-0107（データの正規化）のトレース表を作るプログラム。
関数 normalize の空欄 a に正解（(data[i] − mn) ÷ (mx − mn)）を入れ、normalize({20, 50, 80, 35}) として動かします。
（mn ＝ 20、mx ＝ 80）繰返しの1回ごとに i・data[i]・data[i] − mn・変換後の値・result を、
トレース表の1行として JSON の配列で出力します。実数は 0.5 や 1 のように、余分な 0 を付けずに書きます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def num(v):
    """実数を 0.25、1 のような短い書き方の文字列にする"""
    return f"{v:g}"


def fmt(arr):
    """配列を擬似言語の書き方 {1, 2, 3} の文字列にする"""
    return "{" + ", ".join(num(v) for v in arr) + "}"


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def normalize(data):
    mn = min(data)
    mx = max(data)
    result = Array()
    for i in range(1, data.length + 1):
        v = (data[i] - mn) / (mx - mn)  # 空欄 a（正解ア）。実数として計算する
        result.append(v)
        emit([i, data[i], data[i] - mn, f"{data[i] - mn} ÷ {mx - mn} ＝ {num(v)}", fmt(result)])
    return result


assert normalize(Array([20, 50, 80, 35])) == [0, 0.5, 1, 0.25]  # 空欄 b
