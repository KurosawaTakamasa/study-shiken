# alg-0116：桁のリストの加算。a・b に各選択肢を入れて、例と境界（0+0、繰上りで桁が増える、長さ違い）で実行する。
from pseudo import Array, div, mod, report

class LE:
    def __init__(self, v): self.val, self.next = v, None

def build(num):
    ds = Array([int(c) for c in str(num)])
    head = None
    for i in range(ds.length, 0, -1):
        e = LE(ds[i]); e.next = head; head = e
    return head

def tolist(h, limit=50):
    r = []
    while h is not None:
        r.append(h.val); h = h.next
        if len(r) > limit: raise RuntimeError("循環して終わらない")
    return r

def reverse(head):
    r = None; p = head
    while p is not None:
        nx = p.next; p.next = r; r = p; p = nx
    return r

def add_num(x, y, a, b):
    st = {"p": reverse(x), "q": reverse(y), "r": None, "carry": 0, "e": None}
    while a(st):
        s = st["carry"]
        if st["p"] is not None: s += st["p"].val; st["p"] = st["p"].next
        if st["q"] is not None: s += st["q"].val; st["q"] = st["q"].next
        st["e"] = LE(mod(s, 10))
        st["e"].next = b(st)
        st["r"] = st["e"]
        st["carry"] = div(s, 10)
    return st["r"]

A_AND = lambda s: s["p"] is not None and s["q"] is not None
A_OR = lambda s: s["p"] is not None or s["q"] is not None
A_OR3 = lambda s: s["p"] is not None or s["q"] is not None or s["carry"] > 0
OPTIONS = {
    "ア": (A_AND, lambda s: s["r"]),
    "イ": (A_OR, lambda s: s["r"]),
    "ウ": (A_OR3, lambda s: s["r"]),
    "エ": (A_OR3, lambda s: s["e"]),
    "オ": (A_OR3, lambda s: None),
}
CASES = [(987, 45), (0, 0), (5, 5), (999, 1), (1, 999), (12, 30), (0, 7)]
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    try:
        got = [tolist(add_num(build(x), build(y), a, b)) for x, y in CASES]
        e = [[int(c) for c in str(x + y)] for x, y in CASES]
        ok = got == e
        notes[m] = f"結果 {got}（期待 {e}）"
    except Exception as ex:
        ok, notes[m] = False, f"実行時エラー：{ex}"
    if ok: correct.append(m)
report(correct, notes)
