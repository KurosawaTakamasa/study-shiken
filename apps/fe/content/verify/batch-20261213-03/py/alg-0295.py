# alg-0295：skip つきの単方向リスト
from pseudo import report

class Node:
    def __init__(self, v): self.val, self.next, self.skip = v, None, None

VALS = [2, 5, 9, 14, 18, 23, 27, 31, 36, 40]

def build_list():
    nodes = [Node(v) for v in VALS]
    for x, y in zip(nodes, nodes[1:]): x.next = y
    return nodes[0], nodes

def buildSkip(head, k, a):
    p = q = head; c = 0
    while q is not None:
        if c == k:
            p.skip = q
            p = q if a == "p←q" else p.next
            c = 0
        q = q.next; c += 1

def expected_skips(nodes, k):
    # 1, k+1, 2k+1 … 番目の skip に k 個先
    exp = {}
    for idx in range(0, len(nodes), k):
        exp[idx] = nodes[idx + k] if idx + k < len(nodes) else None
    return [exp.get(i) for i in range(len(nodes))]

def search(head, t):
    cur, cnt = head, 1
    while cur.skip is not None and cur.skip.val <= t:
        cur = cur.skip; cnt += 1
    while cur.next is not None and cur.next.val <= t:
        cur = cur.next; cnt += 1
    return cnt

OPTIONS = {"ア": ("p←q", (3, 4)), "イ": ("p←q", (4, 5)), "ウ": ("p←q", (5, 4)),
           "エ": ("p←p.next", (3, 4)), "オ": ("p←p.next", (5, 6))}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    spec_ok = True
    for k in range(1, 12):
        head, nodes = build_list()
        buildSkip(head, k, a)
        if [n.skip for n in nodes] != expected_skips(nodes, k): spec_ok = False
    head, nodes = build_list()
    buildSkip(head, 3, a)
    got = (search(head, 27), search(head, 33))
    ok = spec_ok and got == b
    notes[m] = f"a={a}：skip の設定が仕様どおり={spec_ok}、search(27),search(33)={got}、b={b}"
    if ok: correct.append(m)
report(correct, notes)
