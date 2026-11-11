"""
alg-0067（二分探索による挿入位置 lowerBound）のトレース表を作るプログラム。
正解のウ（a は mid + 1，b は mid）を入れて，data ＝ {2, 4, 4, 7}，x ＝ 5 で動かし，
繰返しごとの lo，hi，mid，data[mid]，判定，更新を1行ずつ JSON の配列で出力する。
"""
import json

from pseudo import Array, div


def lower_bound(data, x, rows):
    lo = 1
    hi = data.length + 1
    while lo < hi:
        mid = div(lo + hi, 2)
        if data[mid] < x:
            rows.append([str(lo), str(hi), str(mid), str(data[mid]), f"{data[mid]} < {x}", f"lo ← {mid + 1}"])
            lo = mid + 1
        else:
            rows.append([str(lo), str(hi), str(mid), str(data[mid]), f"{data[mid]} ≧ {x}", f"hi ← {mid}"])
            hi = mid
    rows.append([str(lo), str(hi), "", "", "lo ＝ hi で終了", f"{lo} を返す"])
    return lo


rows = []
assert lower_bound(Array([2, 4, 4, 7]), 5, rows) == 4
# 問題文のほかの例も確かめる（表には載せない）
assert lower_bound(Array([2, 4, 4, 7]), 4, []) == 2
assert lower_bound(Array([2, 4, 4, 7]), 9, []) == 5
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
