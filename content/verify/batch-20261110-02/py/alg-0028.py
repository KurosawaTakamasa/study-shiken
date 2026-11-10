# alg-0028：2分木の高さ。空欄 a（式）と b（図1で height の呼出し回数）
from pseudo import report

class Node:
    def __init__(self, left=None, right=None):
        self.left, self.right = left, right

def make_tree():
    G = Node(); F = Node(G, None); C = Node(None, F)
    D = Node(); E = Node(); B = Node(D, E)
    return Node(B, C)

def make_height(kind):
    cnt = {"n": 0}
    def height(n):
        cnt["n"] += 1
        if n is None:
            return 0
        if kind == "max":
            return max(height(n.left), height(n.right)) + 1
        return height(n.left) + height(n.right) + 1
    return height, cnt

OPTIONS = {"ア": ("max", 15), "イ": ("max", 7), "ウ": ("sum", 15), "エ": ("sum", 7)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    h, cnt = make_height(a)
    r = h(make_tree())
    h2, _ = make_height(a)
    r_single = h2(Node())      # 境界：節1個の木の高さは1
    r_empty = h2(None)         # 境界：空の木は0
    ok = r == 4 and r_single == 1 and r_empty == 0 and cnt["n"] == b
    notes[mark] = f"a={a}: height(A)={r}（4になるべき）, 呼出し回数={cnt['n']}, b={b}"
    if ok:
        correct.append(mark)
report(correct, notes)
