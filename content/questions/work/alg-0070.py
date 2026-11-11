"""
alg-0070（幅優先探索による最短距離 distances）のトレース表を作るプログラム。
正解のア（a は dist[v] + 1）を入れて distances() を動かし，queue から駅 v を取り出すごとに，
v，dist[v]，新たに距離が決まった駅，処理後の queue を1行ずつ JSON の配列で出力する。dist[8] ＝ 4 も確かめる。
"""
import json

from pseudo import Array

graph = Array([Array(g) for g in [[2, 4], [1, 3], [2, 6], [1, 5], [4, 6, 7], [3, 5, 8], [5, 8], [6, 7]]])


def distances(rows):
    dist = Array([-1] * 8)
    queue = Array([1])
    dist[1] = 0
    while queue.length > 0:
        v = queue[1]
        queue.remove_first()
        found = []
        for k in range(1, graph[v].length + 1):
            w = graph[v][k]
            if dist[w] == -1:
                dist[w] = dist[v] + 1  # a
                queue.append(w)
                found.append(f"{w} → {dist[w]}")
        rows.append([str(v), str(dist[v]), "，".join(found) if found else "なし",
                     "{" + ", ".join(str(q) for q in queue) + "}"])
    return dist


rows = []
d = distances(rows)
assert d[8] == 4
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
