"""
alg-0070：幅優先探索による最短距離
  8駅・9路線（1-2，1-4，2-3，3-6，4-5，5-6，5-7，6-8，7-8）で，駅1から各駅への最小区間数 dist を求める。
  空欄 a（新しく訪れた駅 w の距離）と，戻り値の dist[8] の値 b の組合せを選ぶ。

確かめ方：
  各選択肢の a で distances を実行し，dist[8] がその選択肢の b と一致するか，
  dist 全体が「本当の最短区間数」（路線の一覧から別に求めた値）と一致するかを調べる。
  別のグラフ（一直線につながる5駅，駅1だけ）でも試す。
  graph[v] は配列の配列なので，Array の中に Array を入れて表す（要素番号は1から）。
"""
from pseudo import Array, report


def distances(graph, a):
    n = graph.length
    dist = Array([-1] * n)                  # 整数型の配列: dist ← {8個の −1}
    queue = Array([1])                      # 整数型の配列: queue ← {1}
    dist[1] = 0                             # dist[1] ← 0
    while queue.length > 0:                 # while (queueの要素数 > 0)
        v = queue[1]                        #   v ← queue[1]
        queue = Array(queue.to_list()[1:])  #   queueの先頭の要素を削除する
        for k in range(1, graph[v].length + 1):  # for (k を 1 から graph[v]の要素数 まで 1 ずつ増やす)
            w = graph[v][k]                 #     w ← graph[v][k]
            if dist[w] == -1:               #     if (dist[w] が −1 と等しい)
                dist[w] = a(dist, v, w)     #       dist[w] ← {{a}}
                queue.append(w)             #       queueの末尾 に w を追加する
    return dist                             # return dist


def make_graph(n, edges):
    adj = [sorted({b for a, b in edges if a == v} | {a for a, b in edges if b == v}) for v in range(1, n + 1)]
    return Array([Array(x) for x in adj])


def truth(n, edges):
    # 別の方法（距離を少しずつ縮めるベルマン・フォード風）で最短区間数を求める
    INF = 10 ** 9
    d = [INF] * (n + 1)
    d[1] = 0
    for _ in range(n):
        for a, b in edges:
            d[b] = min(d[b], d[a] + 1)
            d[a] = min(d[a], d[b] + 1)
    return [x if x < INF else -1 for x in d[1:]]


EDGES = [(1, 2), (1, 4), (2, 3), (3, 6), (4, 5), (5, 6), (5, 7), (6, 8), (7, 8)]
G = make_graph(8, EDGES)
# 問題文の graph と一致するか確認
assert [g.to_list() for g in G] == [[2, 4], [1, 3], [2, 6], [1, 5], [4, 6, 7], [3, 5, 8], [5, 8], [6, 7]]
print("本当の最短区間数:", truth(8, EDGES))

OTHER = [(5, [(1, 2), (2, 3), (3, 4), (4, 5)]), (1, [])]

OPTIONS = {
    "ア": (lambda dist, v, w: dist[v] + 1, 4),
    "イ": (lambda dist, v, w: dist[v] + 1, 5),
    "ウ": (lambda dist, v, w: dist[w] + 1, 4),
    "エ": (lambda dist, v, w: v + 1, 4),
}

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        d = distances(G, a)
        others = [(distances(make_graph(n, e), a).to_list(), truth(n, e)) for n, e in OTHER]
        ok = d[8] == b and d.to_list() == truth(8, EDGES) and all(x == y for x, y in others)
        notes[mark] = f"dist={d}，dist[8]={d[8]}（b={b}）。ほかのグラフ (結果,正しい値)={others}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, ok, notes[mark])

report(correct, notes)
