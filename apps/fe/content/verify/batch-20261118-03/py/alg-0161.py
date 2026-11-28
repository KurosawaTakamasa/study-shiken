# alg-0161 の検証：Member クラス（表1・表2）を書き直し，familyPay を実行して戻り値を求める。
# b ← a は参照の代入なので，a と b は同じインスタンスを指す（共有する）点が要。
from pseudo import div, report

DISCOUNT = {1: 0, 2: 5, 3: 10}   # 表2：rank → 割引率（%）

class Member:
    def __init__(self):
        self.total = 0
        self.rank = 1
    def buy(self, price):
        # 呼び出した時点の rank の割引率で割り引き，1円未満は切り捨て（正の数なので ÷ の商でよい）
        pay = div(price * (100 - DISCOUNT[self.rank]), 100)
        self.total += pay
        if self.total >= 10000:
            self.rank = 3
        elif self.total >= 5000:
            self.rank = 2
        return pay

def family_pay(share=True):
    a = Member()
    b = a if share else Member()    # share=False は「b が別インスタンス」と誤解した場合（誤答の確認用）
    c = Member()
    s = 0
    s += a.buy(4000)
    s += b.buy(3000)
    s += c.buy(3000)
    s += b.buy(4000)
    s += c.buy(4000)
    return s

got = family_pay()
wrong = family_pay(share=False)
OPTIONS = {"ア": 17250, "イ": 17600, "ウ": 17800, "エ": 18000}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = (v == got)
    notes[mark] = f"{v}：実行結果 {got} と{'一致' if ok else '不一致'}（b を別インスタンスと誤解すると {wrong}）"
    if ok:
        correct.append(mark)
print("戻り値", got, "／参照を共有しない誤解のとき", wrong)
report(correct, notes)
