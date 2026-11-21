# alg-0233：振替のまとめ実行と、失敗時の逆順の取り消し
from pseudo import Array, report

class Account:
    def __init__(self, b): self.balance = b
    def withdraw(self, m):
        if self.balance >= m:
            self.balance -= m
            return True
        return False
    def deposit(self, m): self.balance += m

class Transfer:
    def __init__(self, s, d, m): self.src, self.dst, self.amt = s, d, m

def move(f, t, m):
    if f.withdraw(m):
        t.deposit(m)
        return True
    return False

def make_batch(order, swap):
    def batch(ts):
        done = Array([])
        for i in range(1, ts.length + 1):
            if move(ts[i].src, ts[i].dst, ts[i].amt):
                done.append(ts[i])
            else:
                ks = range(done.length, 0, -1) if order == "down" else range(1, done.length + 1)
                for k in ks:
                    if swap:   # b = done[k].dst, done[k].src
                        move(done[k].dst, done[k].src, done[k].amt)
                    else:      # b = done[k].src, done[k].dst
                        move(done[k].src, done[k].dst, done[k].amt)
                return False
        return True
    return batch

def main(batch):
    x, y, z = Account(800), Account(200), Account(100)
    batch(Array([Transfer(x, y, 300), Transfer(y, z, 400), Transfer(y, x, 150)]))
    batch(Array([Transfer(y, z, 150), Transfer(x, y, 250)]))
    return (x.balance, y.balance, z.balance)

# 逆順でないと困る場合（境界）：先の取り消しの入金がないと後の取り消しの出金ができない例
def order_case(batch):
    a, b, c = Account(100), Account(0), Account(0)
    r = batch(Array([Transfer(a, b, 100), Transfer(b, c, 100), Transfer(a, c, 1)]))
    return (r, a.balance, b.balance, c.balance)

OPTIONS = {
    "ア": ("down", True, (550, 300, 250)),
    "イ": ("down", True, (400, 450, 250)),
    "ウ": ("down", True, (500, 100, 500)),
    "エ": ("up", True, (250, 600, 250)),
    "オ": ("down", False, (200, 100, 800)),
}
correct, notes = [], {}
for mark, (order, swap, c) in OPTIONS.items():
    try:
        b = make_batch(order, swap)
        got = main(b)
        oc = order_case(b)
        # 説明どおりの取り消し：全部元に戻る (False,100,0,0)
        ok = got == c and oc == (False, 100, 0, 0)
        notes[mark] = f"main の出力 {got}（選択肢の c は {c}）、逆順が必要な例 {oc}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
