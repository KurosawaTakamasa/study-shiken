"""
alg-0064（正方行列の右上から左下への対角線上の和 antiDiagSum）のトレース表を作るプログラム。
正解のア（a は m[i, n − i + 1]）を入れて，m ＝ {{1, 2, 0}, {4, 5, 6}, {3, 8, 9}} で動かし，
i ごとの列番号 n − i + 1，その成分，s を1行ずつ JSON の配列で出力する。
"""
import json

from pseudo import Array2D


def anti_diag_sum(m, rows):
    n = m.rows
    s = 0
    for i in range(1, n + 1):
        col = n - i + 1
        s = s + m[i, col]
        rows.append([str(i), str(col), str(m[i, col]), str(s)])
    return s


rows = []
assert anti_diag_sum(Array2D([[1, 2, 0], [4, 5, 6], [3, 8, 9]]), rows) == 8
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
