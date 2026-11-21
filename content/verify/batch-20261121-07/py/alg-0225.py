# alg-0225：ポイントカードの統合（absorb）。参照の共有（s ← r）に注意して main を実行する。
from pseudo import Array, report


class Card:
    def __init__(self, b):
        self.balance = b

    def absorb(self, other):           # プログラム1 そのまま
        self.balance = self.balance + other.balance
        other.balance = 0


def main():
    p = Card(300)
    q = Card(500)
    r = Card(200)
    s = r                               # s と r は同じインスタンスを指す
    p.absorb(q)
    r.absorb(s)                         # 自分自身を吸収：400 になった直後に other.balance ← 0 で 0 になる
    s.absorb(p)
    return Array([p.balance, q.balance, r.balance, s.balance])


out = main().to_list()
OPTIONS = {
    "ア": [0, 0, 800, 800],
    "イ": [0, 0, 1000, 1000],
    "ウ": [0, 0, 1200, 1200],
    "エ": [0, 0, 400, 800],
    "オ": [800, 500, 1200, 1200],
}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = out == exp
    notes[mark] = f"選択肢 {exp}／実行結果 {out}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
