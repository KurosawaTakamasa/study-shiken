# alg-0142：上位の承認者へ回していく承認経路
from pseudo import Array, report

class Approver:
    def __init__(self, m, up):
        self.limit, self.boss, self.absent, self.count = m, up, False, 0

def approve(first, amount):
    p = first
    while p is not None:
        if p.absent == False and amount <= p.limit:
            p.count += 1
            break
        p = p.boss

def main(absent_from=5):
    d = Approver(100, None); c = Approver(30, d); b = Approver(10, c); e = Approver(50, d)
    frm = Array([b, b, e, b, b, b, e])
    amt = Array([10, 25, 40, 60, 25, 120, 70])
    for i in range(1, frm.length + 1):
        if i == absent_from:
            c.absent = True
        approve(frm[i], amt[i])
    return [b.count, c.count, d.count, e.count]

got = main(); alt = main(absent_from=99)
OPTIONS = {"ア": [0, 2, 3, 1], "イ": [1, 1, 2, 1], "ウ": [1, 1, 3, 1], "エ": [1, 1, 4, 1], "オ": [1, 2, 2, 1]}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == got
    notes[m] = f"{v}：{'一致' if ok else '不一致'}（実行結果 {got}。c の不在を無視すると {alt}）"
    if ok: correct.append(m)
report(correct, notes)
