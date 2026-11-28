"""
alg-0093（和が指定した値になる組の探索）のトレース表を作るプログラム。
findPair({3, 8, 1, 6, 4}, 9) を動かし，和を比較するたびに cnt，i，j，和，target と等しいかを1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


cnt = 0


def find_pair(data, target):
    global cnt
    n = data.length
    for i in range(1, n):
        for j in range(i + 1, n + 1):
            cnt = cnt + 1
            s = data[i] + data[j]
            if s == target:
                out([cnt, i, j, f"{data[i]} ＋ {data[j]} ＝ {s}", "はい → 出力して終了"])
                return f"{i},{j}"
            out([cnt, i, j, f"{data[i]} ＋ {data[j]} ＝ {s}", "いいえ"])


assert find_pair(Array([3, 8, 1, 6, 4]), 9) == "1,4" and cnt == 3
