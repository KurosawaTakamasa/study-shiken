# alg-0210：Tablet と Pool を書き直して main を実行し、出力を選択肢と比べる
from pseudo import Array, report


class Tablet:
    def __init__(self, n):
        self.id, self.size = n, 1

    def reset(self):
        self.size = 1


class Pool:
    def __init__(self):
        self.free = Array([])  # 要素数0の配列
        self.created = 0

    def borrow(self):
        if self.free.length > 0:
            x = self.free[self.free.length]
            self.free.remove_last()
            return x
        self.created += 1
        return Tablet(self.created)

    def giveBack(self, x):
        x.reset()
        self.free.append(x)


def main():
    p = Pool()
    a = p.borrow(); a.size = 4
    b = p.borrow(); b.size = 2
    p.giveBack(a); p.giveBack(b)
    c = p.borrow(); c.size = c.size + 1
    d = p.borrow(); d.size = d.size + 2
    e = p.borrow()
    return (p.created, c.id, c.size, a.size)


out = main()
OPTIONS = {"ア": (5, 3, 2, 1), "イ": (3, 2, 2, 3), "ウ": (3, 1, 2, 2), "エ": (3, 2, 3, 6), "オ": (3, 2, 2, 4)}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = out == exp
    notes[mark] = f"出力 {out} / 選択肢 {exp}" + ("（一致）" if ok else "（不一致）")
    if ok:
        correct.append(mark)
report(correct, notes)
