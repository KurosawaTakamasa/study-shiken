# sec-0054：図1の区画の構成をグラフにし、作業区画までの経路上の区画（＋作業区画）を最小限の権限として求める
from collections import deque
from pseudo import report

# 図1：入口→区画1、区画1→区画2・区画4、区画2→区画3。各区画の扉はその区画の権限で開く
EDGES = {"入口": [1], 1: [2, 4], 2: [3], 3: [], 4: []}

def needed(target):
    """入口から target まで通る区画（扉を開ける必要がある区画）の集合。経路は一つに決まる"""
    prev, q = {"入口": None}, deque(["入口"])
    while q:
        u = q.popleft()
        for v in EDGES[u]:
            if v not in prev:
                prev[v] = u; q.append(v)
    path, v = set(), target
    while v != "入口":
        path.add(v); v = prev[v]
    return path

def reachable(perms, target):
    """権限 perms で入口から target に入れるか（扉は権限がある区画にしか開かない）"""
    seen, q = {"入口"}, deque(["入口"])
    while q:
        u = q.popleft()
        for v in EDGES[u]:
            if v in perms and v not in seen:
                seen.add(v); q.append(v)
    return target in seen

X, Y = needed(3), needed(4)
print("X", X, "Y", Y)
OPTIONS = {
    "ア": ({3}, {4}), "イ": ({2, 3}, {1, 4}), "ウ": ({1, 2, 3}, {1, 4}),
    "エ": ({1, 2, 3}, {1, 2, 4}), "オ": ({1, 2, 3, 4}, {1, 2, 3, 4}),
}
correct, notes = [], {}
for mark, (px, py) in OPTIONS.items():
    can = reachable(px, 3) and reachable(py, 4)
    minimal = px == X and py == Y
    notes[mark] = f"X={sorted(px)} Y={sorted(py)}：作業区画に入れる={can}、余分な権限なし={minimal}"
    if can and minimal:
        correct.append(mark)
report(correct, notes)
