# alg-0109：単方向リストの末尾から k 番目。空欄 a（for の上限）と b（while の条件）に各選択肢を入れて実行する。
from pseudo import Array, report

class LE:
    def __init__(self, v): self.val, self.next = v, None

def build(values):
    head = None
    for i in range(values.length, 0, -1):
        e = LE(values[i]); e.next = head; head = e
    return head

def from_tail(head, k, a, b):
    front = back = head
    for i in range(1, a(k) + 1):
        if front is None:
            return None
        front = front.next
    while b(front):
        front = front.next   # front が None なら AttributeError（未定義の参照）
        back = back.next
    return back

OPTIONS = {
    "ア": (lambda k: k, lambda f: f.next is not None),
    "イ": (lambda k: k - 1, lambda f: f is not None),
    "ウ": (lambda k: k, lambda f: f is not None),
    "エ": (lambda k: k + 1, lambda f: f is not None),
}
def expected(vals, k):
    n = len(vals)
    return vals[n - k] if k <= n else None
CASES = [([3, 8, 5, 1, 9], 2)] + [([3, 8, 5, 1, 9], k) for k in range(1, 8)] + [([7], 1), ([7], 2), ([], 1), ([4, 6], 2)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = []
        for vals, k in CASES:
            r = from_tail(build(Array(vals)), k, a, b)
            got.append(None if r is None else r.val)
        exp = [expected(v, k) for v, k in CASES]
        ok = got == exp
        notes[mark] = f"結果 {got}（期待 {exp}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{type(e).__name__} {e}"
    if ok: correct.append(mark)
report(correct, notes)
