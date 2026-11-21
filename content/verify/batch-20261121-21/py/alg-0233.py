# alg-0233：複数の振替と，失敗時の逆順の取り消し
from pseudo import Array, report

class Account:
    def __init__(self, b): self.balance = b
    def withdraw(self, m):
        if self.balance >= m:
            self.balance -= m; return True
        return False
    def deposit(self, m): self.balance += m

class Transfer:
    def __init__(self, s, d, m): self.src, self.dst, self.amt = s, d, m

def move(f, t, m):
    if f.withdraw(m):
        t.deposit(m); return True
    return False

def batch(ts, a_desc, b_swap):
    done = Array([])
    for i in range(1, ts.length + 1):
        if move(ts[i].src, ts[i].dst, ts[i].amt):
            done.append(ts[i])
        else:
            ks = range(done.length, 0, -1) if a_desc else range(1, done.length + 1)
            for k in ks:
                if b_swap:   # b = done[k].dst, done[k].src（取り消し）
                    move(done[k].dst, done[k].src, done[k].amt)
                else:        # b = done[k].src, done[k].dst（もう一度実行）
                    move(done[k].src, done[k].dst, done[k].amt)
            return False
    return True

def main(a_desc, b_swap):
    x, y, z = Account(800), Account(200), Account(100)
    r1 = batch(Array([Transfer(x, y, 300), Transfer(y, z, 400), Transfer(y, x, 150)]), a_desc, b_swap)
    r2 = batch(Array([Transfer(y, z, 150), Transfer(x, y, 250)]), a_desc, b_swap)
    return (x.balance, y.balance, z.balance), (r1, r2)

# 取り消しの順序が効いてくる境界の例：残高不足で途中の取り消しが失敗しうるケース
def order_case(a_desc, b_swap):
    # x→y 100，y→z 150（yは50+100=150なので成功），z→x 999 で失敗
    # 正しい逆順の取り消し：z→y 150，y→x 100 で元に戻る
    # 順方向だと y→x 100 を先にやる：yは0なので失敗 → 元に戻らない
    x, y, z = Account(100), Account(50), Account(0)
    batch(Array([Transfer(x, y, 100), Transfer(y, z, 150), Transfer(z, x, 999)]), a_desc, b_swap)
    return (x.balance, y.balance, z.balance)

OPTIONS = {
    "ア": (True, True, (550, 300, 250)),
    "イ": (True, True, (400, 450, 250)),
    "ウ": (True, True, (500, 100, 500)),
    "エ": (False, True, (250, 600, 250)),
    "オ": (True, False, (200, 100, 800)),
}
correct, notes = [], {}
for mark, (a_desc, b_swap, c) in OPTIONS.items():
    out, rs = main(a_desc, b_swap)
    oc = order_case(a_desc, b_swap)
    ok_restore = oc == (100, 50, 0)
    ok = (out == c) and ok_restore
    notes[mark] = f"main の出力 {out}（batch の戻り値 {rs}），記述cは {c}。取り消しの境界例の結果 {oc}（元は (100,50,0)）"
    if ok: correct.append(mark)
report(correct, notes)
