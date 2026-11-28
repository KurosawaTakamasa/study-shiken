"""
alg-0065（べき乗の計算 power）のトレース表を作るプログラム。
正解のイ（a は 1，b は n）を入れて power(2, 3) を動かし，
繰返しの前と，i ごとの r の値を1行ずつ JSON の配列で出力する。
"""
import json


def power(x, n, rows):
    r = 1  # a：掛け算の単位元 1
    rows.append(["繰返しの前", str(r)])
    for i in range(1, n + 1):  # b：1 から n まで
        r = r * x
        rows.append([str(i), str(r)])
    return r


rows = []
assert power(2, 3, rows) == 8
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
