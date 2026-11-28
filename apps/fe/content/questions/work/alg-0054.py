"""
alg-0054（行列の積）のトレース表を作るプログラム。
multiply を、正解（エ：a ＝ B[k, j]）を入れて A ＝ {{1, 2}, {3, 4}}，B ＝ {{5, 6}, {7, 8}} で動かし、
一番内側の for を1回まわるたびの i・j・k・A[i, k]・B[k, j]・s を、トレース表の1行ずつ JSON の配列で出力する。
（C[2, 1] は 43）
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D

A = Array2D([[1, 2], [3, 4]])
B = Array2D([[5, 6], [7, 8]])
n, p, m = A.rows, A.cols, B.cols
C = Array2D.of_size(n, m, 0)
for i in range(1, n + 1):
    for j in range(1, m + 1):
        s = 0
        for k in range(1, p + 1):
            s = s + A[i, k] * B[k, j]  # 正解：a ＝ B[k, j]
            done = f"C[{i}, {j}] ← {s}" if k == p else ""
            print(json.dumps([str(i), str(j), str(k), str(A[i, k]), str(B[k, j]), str(s), done], ensure_ascii=False))
        C[i, j] = s
print("C", C)
