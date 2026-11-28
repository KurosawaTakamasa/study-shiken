# alg-0111：fill(5) を 10→13→30 に実行し、結果のリストと if〜endif の実行回数を数えて、解答群と比べる。
from pseudo import Array, div, report

class LE:
    def __init__(self, v): self.val, self.next = v, None

def build(vals):
    head = None
    for i in range(vals.length, 0, -1):
        e = LE(vals[i]); e.next = head; head = e
    return head

def fill(head, d):
    p, cnt = head, 0
    while p.next is not None:
        cnt += 1  # while の繰返しの中の処理（if から endif まで）を1回実行
        if p.next.val - p.val > d:
            e = LE(div(p.val + p.next.val, 2))
            e.next = p.next; p.next = e
        else:
            p = p.next
    return head, cnt

def tolist(h):
    r = []
    while h: r.append(h.val); h = h.next
    return r

h, cnt = fill(build(Array([10, 13, 30])), 5)
got = (tolist(h), cnt)
# 境界の確認：差がちょうど d のとき挿入しない、2要素のみ
h2, c2 = fill(build(Array([1, 6])), 5)
h3, c3 = fill(build(Array([1, 7])), 5)
print("got", got, "border", tolist(h2), c2, tolist(h3), c3)

OPTIONS = {
    "ア": ([10, 13, 21, 25, 30], 4),
    "イ": ([10, 13, 17, 21, 25, 30], 8),
    "ウ": ([10, 13, 17, 21, 25, 30], 5),
    "エ": ([10, 13, 21, 30], 2),
    "オ": ([10, 13, 17, 21, 25, 27, 30], 10),
}
correct, notes = [], {}
for mark, opt in OPTIONS.items():
    ok = opt == got
    notes[mark] = f"選択肢 {opt} / 実行結果 {got} → {'一致' if ok else '不一致'}"
    if ok: correct.append(mark)
report(correct, notes)
