"""
alg-0092（最も近い点の探索）のトレース表を作るプログラム。
正解エ（a：abs(px[i] − qx) + abs(py[i] − qy)）を入れた nearest を nearest(3, 4) で動かし，
最初の点（i ＝ 1）と，繰返しの i ごとに，距離 d と best・bestD を1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


px = Array([1, 4, 2, 6])
py = Array([1, 2, 5, 6])
label = Array(["A", "B", "C", "D"])


def nearest(qx, qy):
    best = 1
    best_d = abs(px[1] - qx) + abs(py[1] - qy)
    out(["1（初期値）", label[1], best_d, "", best, best_d])
    for i in range(2, px.length + 1):
        d = abs(px[i] - qx) + abs(py[i] - qy)  # 空欄a
        smaller = d < best_d
        if smaller:
            best = i
            best_d = d
        out([i, label[i], d, "はい" if smaller else "いいえ", best, best_d])
    return label[best]


assert nearest(3, 4) == "C"
