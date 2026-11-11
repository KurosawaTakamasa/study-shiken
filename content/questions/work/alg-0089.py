"""
alg-0089（疎行列の圧縮）のトレース表を作るプログラム。
問題文の3行4列の行列 m で手続 compress を動かし，m[i, j] が0でない成分を見つけたときだけ，
i，j，値と，追加した後の cols・vals を1行ずつ出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


rows = Array([])
cols = Array([])
vals = Array([])


def compress(m):
    for i in range(1, m.rows + 1):  # 外側の繰返しが行
        for j in range(1, m.cols + 1):  # 内側の繰返しが列（左から右へ）
            if m[i, j] != 0:
                rows.append(i)
                cols.append(j)
                vals.append(m[i, j])
                out([i, j, m[i, j], cols, vals])


compress(Array2D([[0, 5, 0, 0], [0, 0, 0, 3], [7, 0, 2, 0]]))
assert cols == [2, 4, 1, 3] and vals == [5, 3, 7, 2]
