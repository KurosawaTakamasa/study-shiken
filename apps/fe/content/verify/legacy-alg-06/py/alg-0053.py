"""
alg-0053：深さ優先探索（DFS）の訪問順
  無向グラフ（辺 1-2,1-3,2-4,3-4,3-5,4-6,5-6）を隣接リスト graph で表し，
  再帰の手続 dfs(1) を呼んだときの出力順を求める。
確かめ方：
  擬似言語の dfs をそのまま Python の再帰に書き直して実行し，出力の並びを
  解答群の4つの並びと比べる。また，辺の一覧から graph を作り直して，
  プログラム中の graph の初期値が問題文の辺と一致していることも確かめる。
"""
from pseudo import Array, report

EDGES = [(1, 2), (1, 3), (2, 4), (3, 4), (3, 5), (4, 6), (5, 6)]   # 問題文の7本の辺

# 大域: 整数型配列の配列: graph ← {{2, 3}, {1, 4}, {1, 4, 5}, {2, 3, 6}, {3, 6}, {4, 5}}
GRAPH_IN_PROGRAM = [[2, 3], [1, 4], [1, 4, 5], [2, 3, 6], [3, 6], [4, 5]]


def make_graph(rows):
    """「配列の配列」を，外側も内側も1から数える Array で作る"""
    return Array([Array(r) for r in rows])


def run_dfs(rows, start):
    """dfs(start) を呼んだときの出力の並びを返す"""
    graph = make_graph(rows)
    visited = Array.of_length(graph.length, False)   # 大域: 論理型の配列: visited ← {6個の false}
    out = []

    def dfs(v):                                     # ○dfs(整数型: v)
        visited[v] = True                           # visited[v] ← true
        out.append(v)                               # v を出力する
        for k in range(1, graph[v].length + 1):     # for (k を 1 から graph[v]の要素数 まで 1 ずつ増やす)
            if visited[graph[v][k]] == False:       # if (visited[graph[v][k]] が false と等しい)
                dfs(graph[v][k])                    # dfs(graph[v][k])
        # endif / endfor
    dfs(start)
    return out


# 辺の一覧から昇順の隣接リストを作り，プログラムの初期値と一致するか確かめる
built = [sorted([b for a, b in EDGES if a == v] + [a for a, b in EDGES if b == v]) for v in range(1, 7)]
assert built == GRAPH_IN_PROGRAM, (built, GRAPH_IN_PROGRAM)

result = run_dfs(GRAPH_IN_PROGRAM, 1)
print("dfs(1) の出力：", result)

# 境界：頂点1つ（辺なし）のグラフ
print("頂点1つ：", run_dfs([[]], 1))

OPTIONS = {
    "ア": [1, 3, 5, 6, 4, 2],
    "イ": [1, 2, 3, 4, 5, 6],
    "ウ": [1, 2, 4, 6, 5, 3],
    "エ": [1, 2, 4, 3, 5, 6],
}
correct, notes = [], {}
for mark, seq in OPTIONS.items():
    ok = seq == result
    notes[mark] = f"選択肢 {seq} / 実行結果 {result} → {'一致' if ok else '不一致'}"
    if mark == "ア" and not ok:
        notes[mark] += "（隣接頂点を降順に見たときの順。昇順で見るので誤り）"
    if mark == "イ" and not ok:
        notes[mark] += "（幅優先探索に近い番号順。DFS の順ではない）"
    if ok:
        correct.append(mark)
report(correct, notes)
