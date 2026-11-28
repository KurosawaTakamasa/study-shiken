# alg-0113：プログラムをそのまま実行し、false の回数と最後のリストの並びを求めて解答群と比べる。
from pseudo import Array, report

class Node:
    def __init__(self, x): self.page, self.prev, self.next = x, None, None

G = {"head": None, "tail": None, "count": 0, "CAP": 3}
def access(x):
    p = G["head"]
    while p is not None:
        if p.page == x: break
        p = p.next
    if p is not None:
        if p is not G["head"]:
            p.prev.next = p.next
            if p is G["tail"]:
                G["tail"] = p.prev
            else:
                p.next.prev = p.prev
            p.prev = None
            p.next = G["head"]
            G["head"].prev = p
            G["head"] = p
        return True
    p = Node(x)
    p.next = G["head"]
    if G["head"] is None: G["tail"] = p
    else: G["head"].prev = p
    G["head"] = p
    G["count"] += 1
    if G["count"] > G["CAP"]:
        G["tail"] = G["tail"].prev
        G["tail"].next = None
        G["count"] -= 1
    return False

seq = Array([4, 7, 4, 2, 9, 4, 7, 9])
res = [access(seq[i]) for i in range(1, seq.length + 1)]
nf = res.count(False)
order, p = [], G["head"]
while p: order.append(p.page); p = p.next
# 逆方向（tail から prev）も一致するかを確認
back, p = [], G["tail"]
while p: back.append(p.page); p = p.prev
print("results", res, "order", order, "back", back)
got = (nf, order)
OPTIONS = {"ア": (3, [9, 7, 4]), "イ": (6, [7, 4, 9]), "ウ": (5, [4, 7, 9]), "エ": (6, [9, 7, 4]), "オ": (5, [9, 7, 4])}
correct, notes = [], {}
for m, o in OPTIONS.items():
    ok = o == got
    notes[m] = f"選択肢 {o} / 実行結果 {got}"
    if ok: correct.append(m)
report(correct, notes)
