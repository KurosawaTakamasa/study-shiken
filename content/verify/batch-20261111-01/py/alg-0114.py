# alg-0114：多項式の加算。a・b に各選択肢を入れて、例と境界（全部打ち消し、片方空、負の係数の和）で実行する。
from pseudo import Array, report

class Term:
    def __init__(self, c, e): self.coef, self.exp, self.next = c, e, None

def build(terms):
    head = None
    for i in range(terms.length, 0, -1):
        c, e = terms[i]; t = Term(c, e); t.next = head; head = t
    return head

def tolist(h):
    r = []
    while h: r.append((h.coef, h.exp)); h = h.next
    return r

def add_poly(p, q, a, b):
    dummy = Term(0, 0); t = dummy
    while p is not None and q is not None:
        if p.exp > q.exp:
            t.next = Term(p.coef, p.exp); t = t.next; p = p.next
        elif a(p, q):
            t.next = Term(q.coef, q.exp); t = t.next; q = q.next
        else:
            c = p.coef + q.coef
            if b(c):
                t.next = Term(c, p.exp); t = t.next
            p = p.next; q = q.next
    while p is not None:
        t.next = Term(p.coef, p.exp); t = t.next; p = p.next
    while q is not None:
        t.next = Term(q.coef, q.exp); t = t.next; q = q.next
    return dummy.next

def ref(P, Q):
    d = {}
    for c, e in P + Q: d[e] = d.get(e, 0) + c
    return [(c, e) for e, c in sorted(d.items(), reverse=True) if c != 0]

OPTIONS = {
    "ア": (lambda p, q: p.exp < q.exp, lambda c: c > 0),
    "イ": (lambda p, q: p.exp <= q.exp, lambda c: c != 0),
    "ウ": (lambda p, q: p.exp < q.exp, lambda c: c == 0),
    "エ": (lambda p, q: p.exp < q.exp, lambda c: c != 0),
    "オ": (lambda p, q: p.exp > q.exp, lambda c: c != 0),
}
CASES = [([(3,4),(2,2),(-5,0)], [(-3,4),(1,3),(-6,2),(4,1),(1,0)]),
         ([(2,1)], [(-2,1)]), ([], [(1,2)]), ([(1,2)], []), ([], []),
         ([(-2,3),(1,0)], [(-1,3),(1,1)]), ([(5,2)], [(3,2)])]
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    try:
        got = [tolist(add_poly(build(Array(P)), build(Array(Q)), a, b)) for P, Q in CASES]
        e = [ref(P, Q) for P, Q in CASES]
        ok = got == e
        notes[m] = f"結果 {got}（期待 {e}）"
    except Exception as ex:
        ok, notes[m] = False, f"実行時エラー：{ex}"
    if ok: correct.append(m)
report(correct, notes)
