# alg-0051：双方向リストからの要素の削除。先頭・中間・末尾・唯一の要素の削除で試す
from pseudo import report

class E:
    def __init__(self, val):
        self.val, self.prev, self.next = val, None, None

def build(vals):
    els = [E(v) for v in vals]
    for x, y in zip(els, els[1:]):
        x.next, y.prev = y, x
    return els

def stmt(kind):
    # 各選択肢の代入文。未定義（None）のメンバを参照したら AttributeError（実行時エラー）
    def f(e):
        if kind == "next.prev=prev": e.next.prev = e.prev
        elif kind == "prev.next=next": e.prev.next = e.next
        elif kind == "prev=next": e.prev = e.next
        elif kind == "next=prev": e.next = e.prev
        elif kind == "prev.next=prev": e.prev.next = e.prev
        elif kind == "next.prev=next": e.next.prev = e.next
    return f

def run(vals, idx, a, b):
    els = build(vals)
    g = {"head": els[0], "tail": els[-1]}
    e = els[idx]
    if e.prev is None: g["head"] = e.next
    else: a(e)
    if e.next is None: g["tail"] = e.prev
    else: b(e)
    fw, x = [], g["head"]
    while x is not None and len(fw) < 10:
        fw.append(x.val); x = x.next
    bw, x = [], g["tail"]
    while x is not None and len(bw) < 10:
        bw.append(x.val); x = x.prev
    return fw, bw

OPTIONS = {
    "ア": ("next.prev=prev", "prev.next=next"),
    "イ": ("prev=next", "next=prev"),
    "ウ": ("prev.next=next", "next.prev=prev"),
    "エ": ("prev.next=prev", "next.prev=next"),
}
CASES = [([1, 2, 3, 4], i) for i in range(4)] + [([1], 0), ([1, 2], 0), ([1, 2], 1)]
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    ok, msgs = True, []
    for vals, i in CASES:
        exp = vals[:i] + vals[i + 1:]
        try:
            fw, bw = run(vals, i, stmt(a), stmt(b))
            good = fw == exp and bw == exp[::-1]
            if not good: msgs.append(f"{vals}の{i+1}番目削除→前から{fw},後ろから{bw}")
        except AttributeError as ex:
            good = False; msgs.append(f"{vals}の{i+1}番目削除→実行時エラー")
        ok = ok and good
    notes[m] = "全ケース正しい" if ok else "; ".join(msgs[:3])
    if ok:
        correct.append(m)
report(correct, notes)
