"""
alg-0063（前日より気温が上がった日数 countUp）のトレース表を作るプログラム。
正解のウ（a は「2 から tの要素数」）を入れて countUp({20, 22, 22, 19, 23, 25, 26}) を動かし，
i ごとの t[i − 1]，t[i]，判定，cnt を1行ずつ JSON の配列で出力する。
"""
import json

from pseudo import Array


def count_up(t, rows):
    cnt = 0
    for i in range(2, t.length + 1):  # i を 2 から tの要素数 まで
        up = t[i] > t[i - 1]
        if up:
            cnt = cnt + 1
        rows.append([str(i), str(t[i - 1]), str(t[i]), "○" if up else "", str(cnt)])
    return cnt


rows = []
assert count_up(Array([20, 22, 22, 19, 23, 25, 26]), rows) == 4
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
