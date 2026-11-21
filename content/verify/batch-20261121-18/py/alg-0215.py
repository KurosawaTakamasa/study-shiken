# alg-0215：環状の単方向リストへの insert の空欄 a に各選択肢を入れ、挿入後も「昇順の環」の性質が保たれるかを、
# 多数の入力（全ての開始位置・全ての x）で確かめる。b は例を実行したあとの並びと比べる
import itertools
from pseudo import report

class ListElement:
    def __init__(self, x):
        self.val, self.next = x, None

def build(vals):
    es = [ListElement(v) for v in vals]
    for k in range(len(es)):
        es[k].next = es[(k + 1) % len(es)]
    return es

def insert(start, x, cond_a):
    p = start
    e = ListElement(x)
    found = False
    steps = 0
    while True:                      # do 〜 while
        if p.val <= x and x <= p.next.val:
            found = True
        elif cond_a(p, x):
            found = True
        else:
            p = p.next
        steps += 1
        if steps > 1000:
            raise RuntimeError("終わらない")
        if not (found == False and p is not start):
            break
    e.next = p.next
    p.next = e

def is_sorted_ring(node, n):
    """環を1周して、値が下がる場所（降下）が1か所以下なら昇順の環"""
    vals, q = [], node
    for _ in range(n):
        vals.append(q.val); q = q.next
    if q is not node:
        return False
    desc = sum(1 for k in range(n) if vals[k] > vals[(k + 1) % n])
    return desc <= 1

A = {
    "ア": lambda p, x: p.val > p.next.val and x >= p.val,
    "イ": lambda p, x: x >= p.val or x <= p.next.val,
    "ウ": lambda p, x: p.val > p.next.val and (x >= p.val or x <= p.next.val),
}
A["エ"] = A["オ"] = A["ウ"]

def check_a(cond):
    bad = []
    for n in range(1, 5):
        for base in itertools.combinations_with_replacement([1, 3, 5, 7], n):
            for rot in range(n):
                vals = list(base[rot:]) + list(base[:rot])
                for s in range(n):
                    for x in [0, 1, 2, 3, 4, 5, 6, 7, 8]:
                        es = build(vals)
                        try:
                            insert(es[s], x, cond)
                        except Exception as ex:
                            bad.append((vals, s, x, str(ex))); continue
                        if not is_sorted_ring(es[0], n + 1):
                            bad.append((vals, s, x))
    return bad

def example(cond):
    es = build([5, 8, 12, 15, 2])
    insert(es[1], 1, cond)
    out, q = [], es[0]
    for _ in range(6):
        out.append(q.val); q = q.next
    return out

OPTIONS = {
    "ア": [5, 8, 1, 12, 15, 2], "イ": [5, 8, 1, 12, 15, 2], "ウ": [5, 8, 12, 15, 2, 1],
    "エ": [5, 8, 12, 15, 1, 2], "オ": [5, 8, 12, 15, 1, 1],
}
correct, notes = [], {}
for mark, b in OPTIONS.items():
    bad = check_a(A[mark])
    ex = example(A[mark])
    ok = not bad and ex == b
    notes[mark] = f"a：性質が崩れる入力 {len(bad)} 件（例 {bad[:1]}）、例の並び {ex}、選択肢の b={b}"
    if ok:
        correct.append(mark)
report(correct, notes)
