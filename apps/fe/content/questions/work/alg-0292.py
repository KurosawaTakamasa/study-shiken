"""
alg-0292（最小値をすぐに返せるスタック：最小値を覚える補助のスタック）のトレース表を作るプログラム。
空欄 a に正解（x ≦ mn[mp]）を入れて手続 main を動かし，操作を1つ行うたびに，
配列 st と mn の中身（底から順）と出力した値を，トレース表の1行として出力します。
あわせて，a の候補のうち ≦ だけが「入っている値の最小値を返す」決まりを守ること，
誤りの選択肢の b がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class MinStack:
    """a：空欄 a の式。pop_always：pop のたびに必ず mn からも取り出すと取り違えたとき"""

    def __init__(self, a="x ≦ mn[mp]", pop_always=False):
        self.st = Array.of_length(10)
        self.mn = Array.of_length(10)
        self.sp = 0
        self.mp = 0
        self.a = a
        self.pop_always = pop_always

    def push(self, x):
        self.sp = self.sp + 1
        self.st[self.sp] = x
        if self.mp == 0 or (x <= self.mn[self.mp] if self.a == "x ≦ mn[mp]" else x < self.mn[self.mp]):
            self.mp = self.mp + 1
            self.mn[self.mp] = x

    def pop(self):
        x = self.st[self.sp]
        self.sp = self.sp - 1
        if x == self.mn[self.mp] or self.pop_always:
            self.mp = self.mp - 1
        return x

    def get_min(self):
        return self.mn[self.mp]

    def show(self, arr, top):
        return "{" + ", ".join(str(arr[i]) for i in range(1, top + 1)) + "}"


OPS = [("push", 8), ("push", 6), ("push", 4), ("push", 9), ("push", 4), ("pop",), ("getMin",),
       ("pop",), ("pop",), ("getMin",), ("push", 5), ("push", 7), ("pop",), ("getMin",)]


def main(trace=False, **kw):
    s = MinStack(**kw)
    out = []
    for op in OPS:
        mark = ""
        if op[0] == "push":
            s.push(op[1])
            name = f"push({op[1]})"
        elif op[0] == "pop":
            s.pop()
            name = "pop()"
        else:
            mark = s.get_min()
            out.append(mark)
            name = "getMin() の出力"
        if trace:
            emit([name, s.show(s.st, s.sp), s.show(s.mn, s.mp), mark])
    return "，".join(str(v) for v in out)


CORRECT = main(trace=True)
assert CORRECT == "4，6，5"


def spec_ok(a):
    """でたらめな操作の並びで，getMin がいつも「入っている値の最小値」を返すかを調べる"""
    rnd = random.Random(292)
    for _ in range(2000):
        s = MinStack(a=a)
        model = []
        for _ in range(9):
            if model and rnd.random() < 0.4:
                s.pop()
                model.pop()
            else:
                x = rnd.randint(1, 5)
                s.push(x)
                model.append(x)
            if model:
                try:
                    if s.get_min() != min(model):
                        return False
                except Exception:
                    return False
    return True


assert spec_ok("x ≦ mn[mp]") and not spec_ok("x < mn[mp]")
CHOICES = {
    "ア": ("x < mn[mp]", "6，6，5"),
    "イ": ("x ≦ mn[mp]", "4，6，5"),
    "ウ": ("x ≦ mn[mp]", "4，8，8"),
    "エ": ("x ≦ mn[mp]", "6，6，5"),
}
assert [k for k, (a, b) in CHOICES.items() if spec_ok(a) and b == CORRECT] == ["イ"]
assert main(a="x < mn[mp]") == CHOICES["ア"][1] == CHOICES["エ"][1]
assert main(pop_always=True) == CHOICES["ウ"][1]
assert len(set(CHOICES.values())) == 4
