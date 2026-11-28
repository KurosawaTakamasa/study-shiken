# alg-0115：循環の検出。プログラムを実行して、最初に一致した要素の値と戻り値を求める。
from pseudo import Array, report

class LE:
    def __init__(self, v): self.val, self.next = v, None

def build_loop(vals, loop_to):
    nodes = [LE(vals[i]) for i in range(1, vals.length + 1)]
    for a, b in zip(nodes, nodes[1:]): a.next = b
    if loop_to is not None:
        nodes[-1].next = next(n for n in nodes if n.val == loop_to)
    return nodes[0] if nodes else None

def loop_length(head):
    slow = fast = head
    while fast is not None:
        if fast.next is None: return 0, None
        slow = slow.next; fast = fast.next.next
        if slow is fast:
            meet = slow.val
            n = 1; fast = fast.next
            while fast is not slow:
                fast = fast.next; n += 1
            return n, meet
    return 0, None

n, meet = loop_length(build_loop(Array([10,20,30,40,50,60,70,80]), 30))
# 境界：循環なし（偶数・奇数個）、自己ループ、全体が循環
extra = [loop_length(build_loop(Array([1,2,3,4]), None))[0], loop_length(build_loop(Array([1,2,3]), None))[0],
         loop_length(build_loop(Array([1]), 1))[0], loop_length(build_loop(Array([1,2,3]), 1))[0]]
print("meet", meet, "n", n, "extra", extra)
got = (meet, n)
OPTIONS = {"ア": (70, 7), "イ": (70, 6), "ウ": (60, 6), "エ": (30, 6), "オ": (70, 8)}
correct, notes = [], {}
for m, o in OPTIONS.items():
    ok = o == got
    notes[m] = f"選択肢 {o} / 実行結果 {got}"
    if ok: correct.append(m)
report(correct, notes)
