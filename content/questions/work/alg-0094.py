"""
alg-0094（整列済み配列の重複の除去）のトレース表を作るプログラム。
正解イ（data[k] と比べる）を入れた dedup を，問題文の例 {2, 2, 3, 5, 5, 5} で動かし，
i ごとに data[i]，data[k]（比べる前），異なるか，k，先頭 k 要素を1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def head(data, k):
    """先頭 k 要素を {2, 3} の形にする"""
    return "{" + ", ".join(str(data[x]) for x in range(1, k + 1)) + "}"


def dedup(data):
    k = 1
    out(["開始", "－", "－", "－", k, head(data, k)])
    for i in range(2, data.length + 1):
        before = data[k]
        diff = data[i] != data[k]  # 空欄：最後に残した値 data[k] と比べる
        if diff:
            k = k + 1
            data[k] = data[i]
        out([i, data[i], before, "はい" if diff else "いいえ", k, head(data, k)])
    return k


d = Array([2, 2, 3, 5, 5, 5])
assert dedup(d) == 3 and head(d, 3) == "{2, 3, 5}"
