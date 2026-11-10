# alg-0044：インスタンスの参照。Python の変数もオブジェクトの参照なので、そのまま再現できる
from pseudo import report

class Counter:
    def __init__(self):
        self.value = 0
    def add(self, n):
        self.value += n

a = Counter()
b = a
c = Counter()
a.add(3)
b.add(5)
c.add(a.value)
b = c
b.add(1)
res = f"{a.value}，{c.value}"
OPTIONS = ["3，4", "9，9", "8，8", "3，9", "8，9"]
marks = ["ア", "イ", "ウ", "エ", "オ"]
correct, notes = [], {}
for m, o in zip(marks, OPTIONS):
    notes[m] = f"{o}（実行結果 {res}）"
    if o == res:
        correct.append(m)
report(correct, notes)
