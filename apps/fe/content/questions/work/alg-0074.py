"""
alg-0074（画像の90度回転）のトレース表を作るプログラム。
関数 rotate の空欄に正解（イ：r[j, n − i + 1]）を入れて，問題文の図の 3行3列の画像 {{1,2,3},{4,5,6},{7,8,9}} を回転し，
二重の繰返しの1回ごとに，i・j・m[i, j] の値と，その値を入れた r の位置を，トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def rotate(m):
    n = m.rows
    r = Array2D.of_size(n, n, 0)
    for i in range(1, n + 1):
        for j in range(1, n + 1):
            r[j, n - i + 1] = m[i, j]  # 空欄：r[j, n − i + 1]
            emit([i, j, m[i, j], f"r[{j}, {n - i + 1}]"])
    return r


result = rotate(Array2D([[1, 2, 3], [4, 5, 6], [7, 8, 9]]))
assert result == [[7, 4, 1], [8, 5, 2], [9, 6, 3]]
