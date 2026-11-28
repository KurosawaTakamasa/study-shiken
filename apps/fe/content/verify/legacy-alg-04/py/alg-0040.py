"""
alg-0040：幅優先探索の訪問順

■ 問題の要約
  無向グラフを graph ← {{2, 5}, {1, 3, 4}, {2, 6}, {2}, {1, 6}, {3, 5}} で表す
  （graph[v] は頂点 v と辺で結ばれた頂点の番号の昇順）。
  キュー（先に入れたものから取り出す待ち行列）を使う bfs(1) で，出力される頂点の順を選ぶ。

■ 確かめ方
  bfs を Python に書き直して実行し，出力の並びと各選択肢を比べる。
  図の辺（1-2, 2-3, 1-5, 2-4, 3-6, 5-6）と graph の中身が合っていることも確かめる。
  境界の入力として，頂点1つだけのグラフ，一直線のグラフでも動かす。
"""
from pseudo import Array, report


def bfs(graph, start):
    out = []
    visited = Array.of_length(graph.length, False)  # 論理型の配列: visited ← {graphの要素数個の false}
    queue = Array([start])                          # 整数型の配列: queue ← {start}
    visited[start] = True                           # visited[start] ← true
    while queue.length > 0:                         # while (queueの要素数 > 0)
        v = queue[1]                                #   v ← queue[1]
        queue = Array(list(queue)[1:])              #   queueの先頭の要素を削除する
        out.append(v)                               #   v を出力する
        for k in range(1, graph[v].length + 1):     #   for (k を 1 から graph[v]の要素数 まで 1 ずつ増やす)
            w = graph[v][k]                         #     w ← graph[v][k]
            if visited[w] == False:                 #     if (visited[w] が false と等しい)
                visited[w] = True                   #       visited[w] ← true
                queue.append(w)                     #       queueの末尾 に w を追加する
    return out


def make_graph(lists):
    """整数型配列の配列：外側も内側も1から数える Array にする"""
    return Array([Array(x) for x in lists])


ADJ = [[2, 5], [1, 3, 4], [2, 6], [2], [1, 6], [3, 5]]
# 図の SVG の線から読み取った辺（無向）
FIG_EDGES = {(1, 2), (2, 3), (1, 5), (2, 4), (3, 6), (5, 6)}
adj_edges = {tuple(sorted((v, w))) for v, ws in enumerate(ADJ, start=1) for w in ws}
print("図と graph の辺が一致:", adj_edges == FIG_EDGES)

out = bfs(make_graph(ADJ), 1)
print("出力", out)
print("頂点1つ", bfs(make_graph([[]]), 1), "一直線", bfs(make_graph([[2], [1, 3], [2]]), 1))

OPTIONS = {
    "ア": [1, 2, 3, 4, 5, 6],
    "イ": [1, 2, 3, 6, 5, 4],
    "ウ": [1, 5, 2, 6, 3, 4],
    "エ": [1, 2, 5, 3, 4, 6],
}
correct, notes = [], {}
for mark, seq in OPTIONS.items():
    ok = (seq == out)
    notes[mark] = f"{seq}：{'出力と一致' if ok else f'出力 {out} と違う'}"
    if ok:
        correct.append(mark)
report(correct, notes)
