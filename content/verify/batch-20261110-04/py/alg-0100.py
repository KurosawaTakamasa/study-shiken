# alg-0100：Union-Find。union を順に呼び，parent と countGroups() を各選択肢と比べる。
from pseudo import Array, report

parent = Array([1, 2, 3, 4, 5, 6, 7])
def find(x):
    while parent[x] != x:
        x = parent[x]
    return x
def union(a, b):
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[ra] = rb
def countGroups():
    return sum(1 for k in range(1, parent.length + 1) if parent[k] == k)

union(1, 2); union(3, 4); union(2, 4); union(5, 6)
P, G = parent.to_list(), countGroups()
OPTIONS = {"ア": ([2, 2, 4, 4, 6, 6, 7], 3), "イ": ([2, 4, 4, 4, 6, 6, 7], 3),
           "ウ": ([2, 4, 4, 4, 6, 6, 7], 4), "エ": ([4, 4, 4, 4, 6, 6, 7], 3)}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    ok = (a, b) == (P, G)
    notes[m] = f"実行結果 parent={P}，countGroups()={G}。a {'一致' if a == P else '不一致'}，b {'一致' if b == G else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
