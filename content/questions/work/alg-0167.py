"""
alg-0167（二つの整列済み単方向リストの併合）のトレース表を作るプログラム。
空欄 a に正解（p.val ≦ q.val）を入れて，p が 1 → 4 → 6 → 8 → 20，q が 3 → 5 → 7 のリストを併合し，
while の繰返しの1回ごとに，比べた p.val・q.val・つないだ要素の値・それまでにできたリストを，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import itertools
import json
import random


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, val, tag=None):
        self.val = val
        self.tag = tag  # 同じ値の要素を見分けるための印（p 側か q 側か）
        self.next = None


def make(vals, tag):
    head = None
    for v in reversed(vals):
        e = ListElement(v, tag)
        e.next = head
        head = e
    return head


def to_list(e):
    out = []
    while e is not None:
        out.append(e)
        e = e.next
    return out


CONDS = {
    "p.val ≦ q.val": lambda p, q: p.val <= q.val,
    "p.val < q.val": lambda p, q: p.val < q.val,
    "p.val ≧ q.val": lambda p, q: p.val >= q.val,
}


def merge(p, q, a, trace=False):
    dummy = ListElement(0)
    t = dummy
    count = 0
    while p is not None and q is not None:
        count += 1
        pv, qv = p.val, q.val
        if CONDS[a](p, q):
            t.next = p
            p = p.next
        else:
            t.next = q
            q = q.next
        t = t.next
        if trace:
            emit([count, pv, qv, t.val, " → ".join(str(e.val) for e in to_list(dummy.next)[: count])])
    if p is not None:
        t.next = p
    else:
        t.next = q
    return dummy.next, count


_, cnt = merge(make([1, 4, 6, 8, 20], "p"), make([3, 5, 7], "q"), "p.val ≦ q.val", trace=True)
assert cnt == 6


def expected(pv, qv):
    """値の昇順。同じ値は p 側を先に（確かめ用：安定な整列）"""
    items = [(v, 0, k) for k, v in enumerate(pv)] + [(v, 1, k) for k, v in enumerate(qv)]
    return [(v, "p" if s == 0 else "q") for v, s, k in sorted(items)]


CHOICES = {
    "ア": ("p.val ≦ q.val", 6),
    "イ": ("p.val < q.val", 6),
    "ウ": ("p.val ≦ q.val", 8),
    "エ": ("p.val ≧ q.val", 6),
    "オ": ("p.val < q.val", 8),
}
rng = random.Random(167)
CASES = [([1, 4, 6, 8, 20], [3, 5, 7]), ([2, 5], [2, 3]), ([1], [1]), ([], [4])] + [
    (sorted(rng.randint(0, 5) for _ in range(rng.randint(1, 6))), sorted(rng.randint(0, 5) for _ in range(rng.randint(1, 6))))
    for _ in range(300)
]


def ok(a, b):
    for pv, qv in CASES:
        head, _ = merge(make(pv, "p"), make(qv, "q"), a)
        if [(e.val, e.tag) for e in to_list(head)] != expected(pv, qv):
            return False
    _, c = merge(make([1, 4, 6, 8, 20], "p"), make([3, 5, 7], "q"), a)
    return c == b


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
