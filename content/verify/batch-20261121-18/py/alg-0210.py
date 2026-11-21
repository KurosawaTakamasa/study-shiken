# alg-0210：インスタンスを使い回す Pool を書き直し、main の出力を求める（参照の共有を Python のオブジェクトで再現）
from pseudo import Array, report

class Tablet:
    def __init__(self, n):
        self.id, self.size = n, 1
    def reset(self):
        self.size = 1

class Pool:
    def __init__(self):
        self.free = Array([])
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

p = Pool()
a = p.borrow(); a.size = 4
b = p.borrow(); b.size = 2
p.giveBack(a); p.giveBack(b)
c = p.borrow(); c.size = c.size + 1   # c は b と同じインスタンス（id 2）
d = p.borrow(); d.size = d.size + 2   # d は a と同じインスタンス（id 1）→ a.size も 3
e = p.borrow()                        # free が空なので新しく生成（created 3）
out = (p.created, c.id, c.size, a.size)
print("出力", out)

OPTIONS = {"ア": (5, 3, 2, 1), "イ": (3, 2, 2, 3), "ウ": (3, 1, 2, 2), "エ": (3, 2, 3, 6), "オ": (3, 2, 2, 4)}
correct = [k for k, v in OPTIONS.items() if v == out]
notes = {k: f"{v} は出力 {out} と{'一致' if v == out else '不一致'}" for k, v in OPTIONS.items()}
report(correct, notes)
