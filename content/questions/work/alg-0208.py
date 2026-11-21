"""
alg-0208（先に履修する科目の指定が一巡していないかの検査：訪問中の印を使う深さ優先探索）のトレース表を作るプログラム。
空欄 a，b に正解（state[v] が 1 と等しい，state[u] ← 2）を入れて，問題文の二つ目の例
（pre ＝ {{2}, {3, 4}, {}, {5}, {2}, {1}}）で hasLoop を動かし，
配列 state を書き換えるたび，及び一巡を見つけたときに，何番目の出来事か・出来事の内容・そのときの state を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，別の方法（先に履修する科目がなくなった科目を順に取り除く方法）で
調べた結果と，全ての場合に一致することを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "state[v] が 0 と等しくない": lambda s: s != 0,
    "state[v] が 1 と等しい": lambda s: s == 1,
    "state[v] が 2 と等しい": lambda s: s == 2,
}
B = {
    "state[u] ← 1": 1,
    "state[u] ← 2": 2,
}


class Checker:
    """問題文の大域変数（pre，state）と関数 visit，hasLoop をまとめたもの"""

    def __init__(self, pre, a, b, trace=False):
        self.pre = Array([Array(p) for p in pre])
        self.state = Array.of_length(self.pre.length, 0)
        self.a = A[a]
        self.b = B[b]
        self.trace = trace
        self.no = 0

    def log(self, text):
        if self.trace:
            self.no += 1
            emit([self.no, text, "{" + ", ".join(str(s) for s in self.state) + "}"])

    def visit(self, u):
        self.state[u] = 1
        self.log(f"visit({u}) を始める（state[{u}] ← 1）")
        for i in range(1, self.pre[u].length + 1):
            v = self.pre[u][i]
            if self.a(self.state[v]):
                self.log(f"visit({u}) で，科目{v} が訪問中（true を返す）")
                return True
            if self.state[v] == 0:
                if self.visit(v) is True:
                    return True
        self.state[u] = self.b
        self.log(f"visit({u}) を終える（state[{u}] ← {self.b}）")
        return False

    def has_loop(self):
        for u in range(1, self.pre.length + 1):
            if self.state[u] == 0:
                if self.visit(u) is True:
                    return True
        return False


def brute(pre):
    """先に履修する科目が（残っている中に）ない科目を，取り除けなくなるまで取り除く。残れば一巡している"""
    rest = set(range(1, len(pre) + 1))
    changed = True
    while changed:
        changed = False
        for u in sorted(rest):
            if not any(v in rest for v in pre[u - 1]):
                rest.remove(u)
                changed = True
    return len(rest) > 0


EX1 = [[2, 3], [4], [4], []]
EX2 = [[2], [3, 4], [], [5], [2], [1]]

CORRECT = ("state[v] が 1 と等しい", "state[u] ← 2")
assert Checker(EX2, *CORRECT, trace=True).has_loop() is True
assert Checker(EX1, *CORRECT).has_loop() is False
assert brute(EX1) is False and brute(EX2) is True


def random_pre(rng):
    n = rng.randint(1, 6)
    return [sorted(v for v in range(1, n + 1) if rng.random() < 0.25) for _ in range(n)]


rng = random.Random(208)
CASES = [EX1, EX2] + [random_pre(rng) for _ in range(2000)]

CHOICES = {
    "ア": ("state[v] が 0 と等しくない", "state[u] ← 1"),
    "イ": ("state[v] が 0 と等しくない", "state[u] ← 2"),
    "ウ": ("state[v] が 1 と等しい", "state[u] ← 1"),
    "エ": ("state[v] が 1 と等しい", "state[u] ← 2"),
    "オ": ("state[v] が 2 と等しい", "state[u] ← 1"),
    "カ": ("state[v] が 2 と等しい", "state[u] ← 2"),
}


def ok(a, b):
    return all(Checker(c, a, b).has_loop() == brute(c) for c in CASES)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
# 誤りの選択肢が，問題文の二つの例で返す値（解説の choiceNotes の根拠）。正しくは EX1 が false，EX2 が true
results = {k: (Checker(EX1, *v).has_loop(), Checker(EX2, *v).has_loop()) for k, v in CHOICES.items()}
assert results == {
    "ア": (True, True),
    "イ": (True, True),
    "ウ": (True, True),
    "エ": (False, True),
    "オ": (False, False),
    "カ": (True, True),
}
