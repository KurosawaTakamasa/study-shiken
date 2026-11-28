# alg-0044（インスタンスの参照の共有）のトレース表を作る確かめのプログラム。
# main() の文を1つずつ実行し、そのたびに a・b・c がどのインスタンス（①＝1番目、②＝2番目に生成）を指すかと、
# 各インスタンスの value を1行の JSON の配列で print する。Python の変数も参照を持つので、そのまま再現できる。
import json


class Counter:
    count = 0

    def __init__(self) -> None:
        Counter.count += 1
        self.no = "①②"[Counter.count - 1]  # 生成した順の印
        self.value = 0

    def add(self, n: int) -> None:
        self.value += n


made: list[Counter] = []
a = b = c = None


def row(stmt: str) -> None:
    def who(x):
        return x.no if x is not None else "－"

    vals = [str(made[k].value) if k < len(made) else "－" for k in range(2)]
    print(json.dumps([stmt, who(a), who(b), who(c)] + vals, ensure_ascii=False))


a = Counter()
made.append(a)
row("a ← Counter()")
b = a
row("b ← a")
c = Counter()
made.append(c)
row("c ← Counter()")
a.add(3)
row("a.add(3)")
b.add(5)
row("b.add(5)")
c.add(a.value)
row("c.add(a.value)")
b = c
row("b ← c")
b.add(1)
row("b.add(1)")
assert (a.value, c.value) == (8, 9)  # 正解オ
