# alg-0167：二つの整列済み単方向リストの併合。空欄 a に各条件を入れて merge を実行し、
# (1) 昇順に並ぶか (2) 値が等しいとき p のリストの要素が先か（要素の同一性で確かめる）
# (3) 例の入力で while の繰返し回数 を調べる。
import random
from pseudo import report

class ListElement:
    def __init__(self, x, tag=None):
        self.val = x
        self.next = None   # 未定義
        self.tag = tag     # どちらのリストの何番目か（安定性の確認用。プログラムでは使わない）

def build(vals, name):
    head = None; prev = None
    for k, v in enumerate(vals):
        e = ListElement(v, (name, k))
        if prev is None: head = e
        else: prev.next = e
        prev = e
    return head

def to_list(e):
    out = []
    while e is not None:
        out.append(e); e = e.next
    return out

def merge(p, q, a):
    dummy = ListElement(0)
    t = dummy
    loops = 0
    while p is not None and q is not None:
        loops += 1
        if a(p, q):
            t.next = p; p = p.next
        else:
            t.next = q; q = q.next
        t = t.next
    t.next = p if p is not None else q
    return dummy.next, loops

A = {
    "≦": lambda p, q: p.val <= q.val,
    "<": lambda p, q: p.val < q.val,
    "≧": lambda p, q: p.val >= q.val,
}
OPTIONS = {"ア": ("≦", 6), "イ": ("<", 6), "ウ": ("≦", 8), "エ": ("≧", 6), "オ": ("<", 8)}

def correct_merge(pv, qv):
    # 正しい結果：(値, 0=p/1=q, 位置) で安定に並べたもの
    items = [(v, 0, k) for k, v in enumerate(pv)] + [(v, 1, k) for k, v in enumerate(qv)]
    return [("p" if s == 0 else "q", k) for v, s, k in sorted(items)]

random.seed(3)
CASES = [([1, 4, 6, 8, 20], [3, 5, 7]), ([1], [1]), ([2, 2], [2]), ([5], [1, 2, 3]), ([1, 2, 3], [9]), ([1, 3, 3, 5], [3, 3, 4])]
for _ in range(200):
    CASES.append((sorted(random.randint(0, 5) for _ in range(random.randint(1, 6))),
                  sorted(random.randint(0, 5) for _ in range(random.randint(1, 6)))))

correct, notes = [], {}
for mark, (ak, b) in OPTIONS.items():
    bad = None
    for pv, qv in CASES:
        head, _ = merge(build(pv, "p"), build(qv, "q"), A[ak])
        got = [e.tag for e in to_list(head)]
        if got != correct_merge(pv, qv):
            bad = (pv, qv, [e.val for e in to_list(head)], got); break
    _, loops = merge(build([1, 4, 6, 8, 20], "p"), build([3, 5, 7], "q"), A[ak])
    ok = bad is None and loops == b
    if ok: correct.append(mark)
    notes[mark] = (f"a={ak}：例での繰返し回数 {loops}（b={b}）。"
                   + ("全ケースで昇順かつ同じ値は p が先" if bad is None else f"p={bad[0]}, q={bad[1]} で並び {bad[2]}／要素の出どころ {bad[3]} が条件に合わない")
                   + ("" if loops == b else "。b が繰返し回数と違う"))
report(correct, notes)
