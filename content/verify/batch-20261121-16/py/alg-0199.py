# alg-0199：単方向リストの末尾の k 個を先頭に移す。空欄 a〜c に各選択肢を入れ，
# 「末尾を外して先頭に置く」を k 回行う参照実装と，いろいろな要素数・k で比べ，rotate(1..5, 7) の並びが d と一致するかを調べる。
from pseudo import mod, report

class ListElement:
    def __init__(self, val):
        self.val, self.next = val, None

def build(vals):
    head = None
    for v in reversed(vals):
        e = ListElement(v); e.next = head; head = e
    return head

def to_list(head, limit=50):
    out = []
    while head is not None and len(out) < limit:
        out.append(head.val); head = head.next
    return out if head is None else out + ["…環のまま"]

def rotate(head, k, a, bc):
    tail = head
    p = head
    env = {"p": None, "newHead": None}
    length = 1
    while tail.next is not None:
        tail = tail.next
        length += 1
    tail.next = head
    for i in range(1, a(length, k) + 1):
        p = p.next
    env["p"] = p
    for step in bc:
        step(env)
    return env["newHead"]

def set_new(env): env["newHead"] = env["p"].next
def cut(env): env["p"].next = None

def reference(vals, k):
    v = list(vals)
    for _ in range(k):
        v = [v[-1]] + v[:-1]
    return v

OPTIONS = {
    "ア": (lambda n, k: n - mod(k, n), [set_new, cut], [5, 1, 2, 3, 4]),
    "イ": (lambda n, k: n - mod(k, n) - 1, [set_new, cut], [4, 5, 1, 2, 3]),
    "ウ": (lambda n, k: n - mod(k, n) - 1, [cut, set_new], [4, 5, 1, 2, 3]),
    "エ": (lambda n, k: n - k - 1, [set_new, cut], [2, 3, 4, 5, 1]),
    "オ": (lambda n, k: mod(k, n) - 1, [set_new, cut], [3, 4, 5, 1, 2]),
}
correct, notes = [], {}
for m, (a, bc, d) in OPTIONS.items():
    bad = []
    for n in range(1, 7):
        for k in range(0, 15):
            vals = list(range(1, n + 1))
            try:
                got = to_list(rotate(build(vals), k, a, bc))
            except Exception as e:
                got = f"エラー {type(e).__name__}"
            if got != reference(vals, k):
                bad.append((n, k, got))
    try:
        ex = to_list(rotate(build([1, 2, 3, 4, 5]), 7, a, bc))
    except Exception as e:
        ex = f"エラー {type(e).__name__}"
    ok = not bad and ex == d
    notes[m] = f"参照と違う (要素数,k) {[(x[0], x[1]) for x in bad[:4]]}（{len(bad)}個）, rotate(例,7)={ex}, d={d}"
    if ok:
        correct.append(m)
report(correct, notes)
