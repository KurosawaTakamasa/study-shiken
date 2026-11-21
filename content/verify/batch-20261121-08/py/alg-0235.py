# alg-0235：キューのカードゲーム
from collections import deque
from pseudo import report

class Queue:
    def __init__(self): self.d = deque()
    def enqueue(self, v): self.d.append(v)
    def dequeue(self): return self.d.popleft()
    def size(self): return len(self.d)

def add(w, x, y):
    w.enqueue(x); w.enqueue(y)

def play(p, q, limit, cond, args):
    n = 0
    while p.size() > 0 and q.size() > 0 and n < limit:
        a = p.dequeue(); b = q.dequeue(); n += 1
        if a > b:
            add(p, a, b)
        elif cond(a, b):
            add(q, *args(a, b))
    return n

def mk(vals):
    q = Queue()
    for v in vals: q.enqueue(v)
    return q

# 規則どおりの模範（自分で書いた素直な実装）
def model(pv, qv, limit):
    p, q = deque(pv), deque(qv); n = 0
    while p and q and n < limit:
        a, b = p.popleft(), q.popleft(); n += 1
        if a > b: p.extend([a, b])
        elif b > a: q.extend([b, a])
    return n, list(q)

OPTIONS = {
    "ア": (lambda a, b: a < b, lambda a, b: (a, b), 10, [2, 4, 3, 6, 4, 7]),
    "イ": (lambda a, b: a <= b, lambda a, b: (b, a), 8, [7, 1, 3, 2, 6, 5, 4, 4]),
    "ウ": (lambda a, b: a < b, lambda a, b: (b, a), 8, [7, 1, 3, 2, 6, 5]),
    "エ": (lambda a, b: a < b, lambda a, b: (b, a), 9, [1, 3, 2, 6, 5, 4, 7, 4]),
    "オ": (lambda a, b: a < b, lambda a, b: (b, a), 8, [6, 1, 4, 3, 2, 4, 5, 7]),
}
EXTRA = [([5, 3, 4, 1], [2, 4, 6, 7], 10), ([3, 3], [3, 1], 10), ([1, 2, 3], [3, 2, 1], 20), ([4], [4], 5)]
correct, notes = [], {}
for mark, (cond, args, c, d) in OPTIONS.items():
    try:
        p, q = mk([5, 3, 4, 1]), mk([2, 4, 6, 7])
        n = play(p, q, 10, cond, args)
        got = (n, list(q.d))
        extra_ok = True
        for pv, qv, lim in EXTRA:
            p2, q2 = mk(pv), mk(qv)
            r = play(p2, q2, lim, cond, args)
            if (r, list(q2.d)) != model(pv, qv, lim): extra_ok = False
        ok = got == (c, d) and extra_ok
        notes[mark] = f"戻り値と q {got}（c,d は {(c, d)}）、規則どおりの模範実装との一致 {extra_ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
print("模範実装:", model([5, 3, 4, 1], [2, 4, 6, 7], 10))
report(correct, notes)
