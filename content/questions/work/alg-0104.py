"""
alg-0104（得点の順位付け）のトレース表を作るプログラム。
関数 ranking の空欄 a に正解（score[j] > score[i]）を入れ、ranking({70, 85, 70, 90, 60}) として動かします。
内側の繰返しを1回ずつ載せると25行になるため、外側の i ごとに、
条件を満たした j の一覧と、その i の繰返しが終わったときの rank[i] を、トレース表の1行として JSON の配列で出力します。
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


def ranking(score):
    n = score.length
    rank = Array([1] * n)
    for i in range(1, n + 1):
        hits = []
        for j in range(1, n + 1):
            if score[j] > score[i]:  # 空欄 a（正解イ）
                rank[i] = rank[i] + 1
                hits.append(f"{j}（{score[j]}）")
        emit([i, score[i], "、".join(hits) if hits else "なし", rank[i]])
    return rank


assert ranking(Array([70, 85, 70, 90, 60])) == [3, 2, 3, 1, 5]  # 空欄 b
