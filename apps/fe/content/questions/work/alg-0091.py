"""
alg-0091（組合せの数を求める再帰関数）のトレース表を作るプログラム。
comb(5, 2) を動かし，comb が呼び出された順に，回数・呼出し・戻り値を1行ずつ出力する
（呼出しの深さは「呼出し」の列の先頭の「・」の数で表す）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


rows_ = []  # 呼び出された順の [回, 呼出し, 戻り値]


def comb(n, r, depth=0):
    idx = len(rows_)
    rows_.append([idx + 1, "・" * depth + f"comb({n}, {r})", ""])
    if r == 0 or r == n:
        v = 1
    else:
        v = comb(n - 1, r - 1, depth + 1) + comb(n - 1, r, depth + 1)
    rows_[idx][2] = v
    return v


assert comb(5, 2) == 10
for row in rows_:
    out(row)
assert len(rows_) == 19
