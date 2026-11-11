"""
alg-0105（べき乗の高速な計算：再帰）のトレース表を作るプログラム。
関数 pw を pw(2, 13) として動かし、呼出しごとに、何回目の呼出しか・n・次の呼出し・戻り値の計算を、
トレース表の1行として JSON の配列で出力します（呼び出された順に並べるため、行をためておいて最後に出力します）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod

rows = []  # 呼出しの順に並べたトレース表の行


def pw(x, n):
    idx = len(rows)
    rows.append(None)  # 先に自分の行の場所を取っておき、戻り値が決まってから埋める
    if n == 0:
        rows[idx] = [f"{idx + 1}回目", n, "なし", "1"]
        return 1
    h = pw(x, div(n, 2))
    if mod(n, 2) == 0:
        r = h * h
        rows[idx] = [f"{idx + 1}回目", n, f"pw({x}, {div(n, 2)})", f"{h} × {h} ＝ {r}"]
        return r
    r = h * h * x
    rows[idx] = [f"{idx + 1}回目", n, f"pw({x}, {div(n, 2)})", f"{h} × {h} × {x} ＝ {r}"]
    return r


result = pw(2, 13)
for row in rows:
    print(json.dumps([str(v) for v in row], ensure_ascii=False))
assert result == 8192 and len(rows) == 5  # 正解ウ
