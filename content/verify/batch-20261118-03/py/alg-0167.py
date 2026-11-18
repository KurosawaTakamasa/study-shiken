# alg-0167 の検証：ListElement と merge を書き直し，空欄 a の各候補で
# (1) 結果が昇順で，値が等しい要素は p のリストの要素が先に並ぶか（要素の出どころを記録して確かめる）
# (2) 問題文の例で while の繰返しが何回実行されるか を調べる。
import random
from pseudo import report

class ListElement:
    def __init__(self, x, origin=None):
        self.val = x
        self.next = None      # None を「未定義」とみなす
        self.origin = origin  # 検証用：どちらのリストの何番目の要素か

def build(vals, tag):
    head = None
    for k, v in reversed(list(enumerate(vals))):
        e = ListElement(v, (tag, k)); e.next = head; head = e
    return head

def merge(p, q, a_cond):
    dummy = ListElement(0); t = dummy; loops = 0
    while p is not None and q is not None:
        loops += 1
        if a_cond(p, q):
            t.next = p; p = p.next
        else:
            t.next = q; q = q.next
        t = t.next
    t.next = p if p is not None else q
    return dummy.next, loops

def to_list(h):
    out = []
    while h is not None:
        out.append((h.val, h.origin)); h = h.next
    return out

def expected(pv, qv):
    # 安定な併合の正解：値の昇順，同じ値は p（タグ0）を先，同じリスト内は元の順
    items = [(v, (0, k)) for k, v in enumerate(pv)] + [(v, (1, k)) for k, v in enumerate(qv)]
    return sorted(items, key=lambda x: (x[0], x[1][0], x[1][1]))

A = {"<": lambda p, q: p.val < q.val, "≦": lambda p, q: p.val <= q.val, "≧": lambda p, q: p.val >= q.val}
OPTIONS = {"ア": ("<", 6), "イ": ("<", 8), "ウ": ("≦", 6), "エ": ("≦", 8), "オ": ("≧", 6)}
random.seed(3)
cases = [([1, 4, 6, 8, 20], [3, 5, 7]), ([2, 2], [2]), ([1], [1, 1, 1])]
cases += [(sorted(random.choices(range(5), k=random.randint(1, 6))), sorted(random.choices(range(5), k=random.randint(1, 6)))) for _ in range(500)]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = None
    for pv, qv in cases:
        res, _ = merge(build(pv, 0), build(qv, 1), A[a])
        if to_list(res) != expected(pv, qv):
            bad = (pv, qv, [v for v, _ in to_list(res)], [o[0] for _, o in to_list(res)]); break
    _, loops = merge(build([1, 4, 6, 8, 20], 0), build([3, 5, 7], 1), A[a])
    notes[mark] = f"例の while の回数 {loops}（選択肢の b は {b}）／" + (
        "全ケースで安定な昇順の併合になる" if bad is None else f"p={bad[0]}, q={bad[1]} で 値{bad[2]}・出どころ{bad[3]}（0=p,1=q）となり条件に反する")
    if bad is None and loops == b:
        correct.append(mark)
report(correct, notes)
