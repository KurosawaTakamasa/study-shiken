"""
alg-0090（基数の変換・再帰）のトレース表を作るプログラム。
conv(45, 3) を動かし，呼び出された順に，x ≧ b かどうかと出力する値（x mod b），
その値が何番目に出力されるかを1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


calls = []  # 呼び出された順の [呼出し, x ≧ b か, 出力する値]
printed = []  # 実際に出力された順の値


def conv(x, b):
    idx = len(calls)
    calls.append([f"conv({x}, {b})", "", "", ""])
    if x >= b:
        calls[idx][1] = f"はい → conv({div(x, b)}, {b})"
        conv(div(x, b), b)
    else:
        calls[idx][1] = "いいえ"
    printed.append(mod(x, b))  # 再帰呼出しから戻ってから出力する
    calls[idx][2] = mod(x, b)
    calls[idx][3] = f"{len(printed)} 番目"


conv(45, 3)
for row in calls:
    out(row)
assert printed == [1, 2, 0, 0]
