# alg-0305：回数券クラス Coupon のトレース。プログラム2をそのまま実行し，出力を各選択肢と比べる。
from pseudo import report

class Coupon:
    def __init__(self, r, e):
        self.remain, self.expire, self.count = r, e, 0
    def use(self, day, n):
        if day <= self.expire and n <= self.remain:
            self.remain -= n
            self.count += 1
    def add(self, day, n):
        if day > self.expire:
            self.remain = 0
        self.remain += n
        self.expire = day + 30

c = Coupon(10, 20)
c.use(5, 3)    # 使える：remain 7, count 1
c.use(12, 8)   # 8 > 7 なので使えない
c.add(20, 4)   # 20 は期限の日（20 > 20 は偽）なので残りは有効：remain 11, expire 50
c.use(50, 6)   # 期限の日なので使える：remain 5, count 2
c.use(51, 2)   # 期限の翌日なので使えない
out = (c.count, c.remain)
print("出力", out)

OPTIONS = {"ア": (1, 4), "イ": (1, 11), "ウ": (2, 3), "エ": (2, 5), "オ": (3, 3)}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == out
    notes[m] = f"{v}：実行結果 {out} と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
