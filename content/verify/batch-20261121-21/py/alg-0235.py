# alg-0235：キューで表した手札のカードゲーム
from collections import deque
from pseudo import report

class Queue:
    def __init__(self): self._d = deque()
    def enqueue(self, v): self._d.append(v)
    def dequeue(self):
        if not self._d: raise IndexError("空のキューから取り出した")
        return self._d.popleft()
    def size(self): return len(self._d)

def add(w, x, y): w.enqueue(x); w.enqueue(y)

def play(p, q, limit, a_swap, b_le):
    n = 0
    while p.size() > 0 and q.size() > 0 and n < limit:
        cp = p.dequeue(); cq = q.dequeue(); n += 1
        if cp > cq:
            add(p, cp, cq)
        elif (cp <= cq) if b_le else (cp < cq):
            if a_swap: add(q, cq, cp)
            else: add(q, cp, cq)
    return n

def mk(vals):
    q = Queue()
    for v in vals: q.enqueue(v)
    return q

def ref(pv, qv, limit):  # 規則(1)〜(4)をそのまま書いた模範
    p, q, n = deque(pv), deque(qv), 0
    while p and q and n < limit:
        a, b = p.popleft(), q.popleft(); n += 1
        if a > b: p += [a, b]
        elif b > a: q += [b, a]
    return n, list(q)

OPTIONS = {
    "ア": (False, False, 10, [2, 4, 3, 6, 4, 7]),
    "イ": (True, True, 8, [7, 1, 3, 2, 6, 5, 4, 4]),
    "ウ": (True, False, 8, [6, 1, 4, 3, 2, 4, 5, 7]),
    "エ": (True, False, 8, [7, 1, 3, 2, 6, 5]),
    "オ": (True, False, 9, [1, 3, 2, 6, 5, 4, 7, 4]),
}
EXTRA = [([3, 3], [3, 1], 10), ([1, 2], [2, 1], 10), ([5], [5], 3)]
correct, notes = [], {}
for mark, (a_swap, b_le, c, d) in OPTIONS.items():
    p, q = mk([5, 3, 4, 1]), mk([2, 4, 6, 7])
    n = play(p, q, 10, a_swap, b_le)
    qlist = list(q._d)
    extra_ok = True
    for pv, qv, lim in EXTRA:
        pp, qq = mk(pv), mk(qv)
        nn = play(pp, qq, lim, a_swap, b_le)
        if (nn, list(qq._d)) != ref(pv, qv, lim): extra_ok = False
    ok = (n, qlist) == ref([5, 3, 4, 1], [2, 4, 6, 7], 10) and n == c and qlist == d and extra_ok
    notes[mark] = f"戻り値 {n}，q {qlist}（記述 c={c}, d={d}），引き分けなどの追加の例が規則どおり={extra_ok}"
    if ok: correct.append(mark)
report(correct, notes)
