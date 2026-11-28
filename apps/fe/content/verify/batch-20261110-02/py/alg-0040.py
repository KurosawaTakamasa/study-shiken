# alg-0040：幅優先探索の訪問順。図（SVG）の辺：1-2, 2-3, 1-5, 2-4, 3-6, 5-6 で、graph と一致することも確認
from pseudo import Array, report

graph = Array([Array([2, 5]), Array([1, 3, 4]), Array([2, 6]), Array([2]), Array([1, 6]), Array([3, 5])])
edges_fig = {(1, 2), (2, 3), (1, 5), (2, 4), (3, 6), (5, 6)}
edges_prog = {tuple(sorted((v, graph[v][k]))) for v in range(1, 7) for k in range(1, graph[v].length + 1)}
assert edges_fig == edges_prog, (edges_fig, edges_prog)

def bfs(start):
    visited = Array.of_length(graph.length, False)
    queue = Array([start])
    out = []
    visited[start] = True
    while queue.length > 0:
        v = queue[1]; queue.remove_first()
        out.append(v)
        for k in range(1, graph[v].length + 1):
            w = graph[v][k]
            if visited[w] is False:
                visited[w] = True
                queue.append(w)
    return out

res = bfs(1)
OPTIONS = {"ア": [1, 2, 3, 4, 5, 6], "イ": [1, 2, 3, 6, 5, 4], "ウ": [1, 5, 2, 6, 3, 4], "エ": [1, 2, 5, 3, 4, 6]}
correct, notes = [], {}
for mark, seq in OPTIONS.items():
    notes[mark] = f"{seq}（実行結果 {res}）"
    if seq == res:
        correct.append(mark)
report(correct, notes)
