"""
alg-0139（新しいインスタンスを返すメソッドと，自分を書き換えるメソッド）のトレース表を作るプログラム。
main の文を1つずつ実行し，そのたびに変数 p，q，r が指すインスタンスとその x，y を出力する。
インスタンスには，生成した順に P1，P2，P3 と名前を付けて区別する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Point:
    made = 0

    def __init__(self, x, y):
        Point.made += 1
        self.name = f"P{Point.made}"
        self.x = x
        self.y = y

    def shift(self, dx, dy):
        """このインスタンスの x，y を書き換える"""
        self.x += dx
        self.y += dy

    def shifted(self, dx, dy):
        """新しいインスタンスを生成して返す（このインスタンスは変えない）"""
        return Point(self.x + dx, self.y + dy)


def show(v):
    return "−" if v is None else f"{v.name}({v.x}, {v.y})"


def main(trace):
    Point.made = 0
    p = q = r = None

    def step(text):
        if trace:
            out([text, show(p), show(q), show(r)])

    p = Point(1, 2)
    step("p ← Point(1, 2)")
    q = p
    step("q ← p")
    r = p.shifted(3, 0)
    step("r ← p.shifted(3, 0)")
    q.shift(0, 4)
    step("q.shift(0, 4)")
    r.shift(1, 1)
    step("r.shift(1, 1)")
    q = r.shifted(0, -2)
    step("q ← r.shifted(0, −2)")
    p.shift(q.x, 0)
    step("p.shift(q.x, 0)")
    return (p.x, p.y, q.x, q.y)


result = main(True)
choices = {"ア": (6, 2, 5, 1), "イ": (6, 6, 5, 1), "ウ": (6, 6, 5, 3), "エ": (10, 5, 10, 5), "オ": (1, 6, 5, 1)}
ok = [k for k, v in choices.items() if v == result]
assert ok == ["イ"], ok
