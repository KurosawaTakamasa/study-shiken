# alg-0161：会員ランクで割引率が変わるクラス Member。b ← a は参照の共有（同じインスタンス）。
# 表1の buy の説明どおりに Member を書き、familyPay を実行して戻り値を求める。
# 誤りの選択肢が出てくる「よくある読み違い」（b を別インスタンスとみなす、購入後のランクで割り引く）も実行して比べる。
from pseudo import div, report

RATE = {1: 0, 2: 5, 3: 10}   # 表2：rank → 割引率（%）

class Member:
    def __init__(self, discount_after=False):
        self.total = 0
        self.rank = 1
        self.discount_after = discount_after   # 読み違いの再現用（本来は False）

    def _update_rank(self):
        if self.total >= 10000:
            self.rank = 3
        elif self.total >= 5000:
            self.rank = 2

    def buy(self, price):
        if self.discount_after:              # 読み違い：先にランクを上げてから割り引く
            self._update_rank()
        pay = div(price * (100 - RATE[self.rank]), 100)   # 1円未満は切り捨て
        self.total += pay
        self._update_rank()
        return pay

def family_pay(share=True, discount_after=False):
    a = Member(discount_after)
    b = a if share else Member(discount_after)   # Member: b ← a（参照のコピー）
    c = Member(discount_after)
    s = 0
    s += a.buy(4000)
    s += b.buy(3000)
    s += c.buy(3000)
    s += b.buy(4000)
    s += c.buy(4000)
    return s

answer = family_pay()
alt_separate = family_pay(share=False)
alt_after = family_pay(discount_after=True)
print("正しい読み方:", answer, "/ b を別インスタンス:", alt_separate, "/ 購入後のランクで割引:", alt_after)

# 境界の確認：ちょうど 5000 でランク2になり、次の買物から割引される
m = Member(); m.buy(5000); assert m.rank == 2 and m.buy(100) == 95
m = Member(); m.buy(10000); assert m.rank == 3 and m.buy(100) == 90

OPTIONS = {"ア": 17250, "イ": 17600, "ウ": 17800, "エ": 18000}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = (v == answer)
    if ok:
        correct.append(mark)
    why = []
    if v == alt_separate: why.append("b を a と別のインスタンスとみなしたときの値")
    if v == alt_after: why.append("購入後のランクで割り引いたときの値")
    notes[mark] = f"{v}：{'familyPay の戻り値と一致' if ok else '戻り値 ' + str(answer) + ' と違う'}" + (f"（{'、'.join(why)}）" if why else "")
report(correct, notes)
