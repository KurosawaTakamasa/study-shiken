# alg-0040（幅優先探索の訪問順）のトレース表を作る確かめのプログラム。
# bfs(1) を動かし、queue から頂点 v を1つ取り出して処理するごとに、
# v・新しく追加した頂点・処理後の queue・それまでの出力を1行の JSON の配列で print する。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

graph = Array([Array([2, 5]), Array([1, 3, 4]), Array([2, 6]), Array([2]), Array([1, 6]), Array([3, 5])])


def fmt(a) -> str:
    return "{" + ", ".join(str(v) for v in a) + "}"


def bfs(start: int) -> list[int]:
    out = []
    visited = Array.of_length(graph.length, False)
    queue = Array([start])
    visited[start] = True
    while queue.length > 0:
        v = queue[1]
        queue.remove_first()
        out.append(v)  # v を出力する
        added = []
        for k in range(1, graph[v].length + 1):
            w = graph[v][k]
            if visited[w] == False:
                visited[w] = True
                queue.append(w)
                added.append(w)
        print(json.dumps([str(v), ", ".join(map(str, added)) or "なし", fmt(queue), ", ".join(map(str, out))], ensure_ascii=False))
    return out


assert bfs(1) == [1, 2, 5, 3, 4, 6]  # 正解エ
