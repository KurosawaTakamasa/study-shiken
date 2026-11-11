"""
alg-0021（駐車料金の計算）のトレース表を作るプログラム。
正解ウ（(minutes − 30 + 29) ÷ 30 の商）を入れた fee を，問題文の例（30，31，60，61 分）と，
上限の1,200円がかかる例（250 分）で動かし，minutes，minutes − 30，単位数，f，戻り値を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fee(minutes):
    if minutes <= 30:
        out([minutes, "-", "-", "-", 0])
        return 0
    units = div(minutes - 30 + 29, 30)
    f = units * 200
    f0 = f
    if f > 1200:
        f = 1200
    out([minutes, minutes - 30, units, f0, f])
    return f


assert [fee(m) for m in [30, 31, 60, 61, 250]] == [0, 200, 200, 400, 1200]
