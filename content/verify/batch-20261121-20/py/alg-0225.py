# alg-0225：Card.absorb（参照の共有に注意）。main を実行して出力を求め、各選択肢と比べる
from pseudo import Array, report


class Card:
    def __init__(self, b):
        self.balance = b

    def absorb(self, other):
        # balance ← balance + other.balance ／ other.balance ← 0
        # 自分自身（同じインスタンス）を渡すと、加えた後に 0 になる点がポイント
        self.balance = self.balance + other.balance
        other.balance = 0


def main():
    p = Card(300)
    q = Card(500)
    r = Card(200)
    s = r                      # s と r は同じインスタンス
    p.absorb(q)
    r.absorb(s)
    s.absorb(p)
    return Array([p.balance, q.balance, r.balance, s.balance])


# 比較のため、s が r の「コピー（別インスタンス）」だと誤解した場合も実行する
def main_copy():
    p = Card(300); q = Card(500); r = Card(200); s = Card(200)
    p.absorb(q); r.absorb(s); s.absorb(p)
    return Array([p.balance, q.balance, r.balance, s.balance])


OPTIONS = {
    "ア": [0, 0, 800, 800],
    "イ": [0, 0, 1000, 1000],
    "ウ": [0, 0, 1200, 1200],
    "エ": [0, 0, 400, 800],
    "オ": [800, 500, 1200, 1200],
}
got = main().to_list()
print("出力", got, "／ s を別インスタンスと誤解した場合", main_copy().to_list())
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"選択肢 {exp}：実行結果 {got} と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
