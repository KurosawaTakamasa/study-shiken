"""
alg-0108（最長共通部分列：動的計画法）のトレース表を作るプログラム。
関数 lcs の空欄 a に正解（L[i − 1, j − 1] + 1）を入れ、lcs("ABCBD", "BDCAB") として動かします。
配列 L は問題文のとおり行番号・列番号が 0 から始まるので、Array2D を base=0 で作ります。
すべての繰返しが終わったときの L の各行（i ＝ 0〜5）を、トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D


def lcs(x, y):
    m, n = len(x), len(y)
    L = Array2D.of_size(m + 1, n + 1, fill=0, base=0)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if x[i - 1] == y[j - 1]:  # i 文字目どうし（Python の文字列は0からなので1を引く）
                L[i, j] = L[i - 1, j - 1] + 1  # 空欄 a（正解イ）
            else:
                L[i, j] = max(L[i - 1, j], L[i, j - 1])
    for i in range(0, m + 1):
        label = "0" if i == 0 else f"{i}（{x[i - 1]}）"
        print(json.dumps([label] + [str(L[i, j]) for j in range(0, n + 1)], ensure_ascii=False))
    return L[m, n]


assert lcs("ABCBD", "BDCAB") == 3  # 空欄 b
