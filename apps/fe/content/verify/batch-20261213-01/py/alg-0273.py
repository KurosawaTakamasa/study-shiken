# alg-0273 自動販売機のクラス：空欄 a の条件を入れて main を実行し、b の出力と組み合わせて判定する
from pseudo import report

class VendingMachine:
    def __init__(self, p, s, cond):
        self.price, self.stock, self.inserted, self.sales = p, s, 0, 0
        self.cond = cond
    def insert(self, c):
        self.inserted += c
    def buy(self):
        if self.cond(self):
            return -1
        change = self.inserted - self.price
        self.inserted = 0
        self.stock -= 1
        self.sales += self.price
        return change
    def cancel(self):
        back = self.inserted
        self.inserted = 0
        return back

def main(cond):
    m = VendingMachine(150, 1, cond)
    m.insert(100); r1 = m.buy()
    m.insert(50); r2 = m.buy()
    m.insert(100); m.insert(100); r3 = m.buy()
    r4 = m.cancel()
    return [r1, r2, r3, r4]

def spec_ok(cond):
    """動きの説明（在庫1以上かつ投入額≧価格なら買える。買えないときは状態を変えない）に合うかを、境界の入力で確かめる"""
    for p, s, ins in [(150, 1, 150), (150, 1, 149), (150, 0, 200), (150, 0, 100), (150, 2, 300), (100, 1, 0)]:
        m = VendingMachine(p, s, cond)
        m.insert(ins)
        before = (m.stock, m.inserted, m.sales)
        r = m.buy()
        can = s >= 1 and ins >= p
        if can and r != ins - p:
            return False
        if not can and (r != -1 or (m.stock, m.inserted, m.sales) != before):
            return False
    return True

A1 = lambda m: (m.stock == 0) or (m.inserted < m.price)
A2 = lambda m: (m.stock == 0) or (m.inserted <= m.price)
A3 = lambda m: (m.stock == 0) and (m.inserted < m.price)
OPTIONS = {
    "ア": (A1, [-1, 0, -1, 0]),
    "イ": (A1, [-1, 0, -1, 200]),
    "ウ": (A2, [-1, -1, 200, 0]),
    "エ": (A3, [-1, 0, -1, 200]),
}
correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    try:
        got = main(cond)
        ok_spec = spec_ok(cond)
        ok = ok_spec and got == b
        notes[mark] = f"a が仕様どおり={ok_spec}、main の出力 {got}、b の候補 {b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
