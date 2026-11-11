"""
alg-0077（剰余を使った曜日の計算）のトレース表を作るプログラム。
関数 weekday の空欄に正解（エ：(d + 4) mod 7 + 1）を入れて，d ＝ 0〜9 で呼び出し，
(d + 4) mod 7・要素番号・返す曜日を，トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, mod


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def weekday(d):
    names = Array(["日", "月", "火", "水", "木", "金", "土"])
    idx = mod(d + 4, 7) + 1  # 空欄：(d + 4) mod 7 + 1
    emit([d, mod(d + 4, 7), idx, names[idx]])
    return names[idx]


results = [weekday(d) for d in range(0, 10)]
assert results[0] == "木" and results[3] == "日"
