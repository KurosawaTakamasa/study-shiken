"""
alg-0249（条件に合う値だけを返す取出し口が，元の取出し口を共有するときに消費される要素）のトレース表を作るプログラム。
空欄 a に正解（v mod m ≠ 0）を入れて手続 main を動かし，f2.next() と f3.next() を呼び出すたびに，
呼び出した取出し口・その呼出しの中で Source から読んだ値・戻り値・呼出し後の s.pos を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，問題文のとおりの動き（同じ Source を共有する）と一致することを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


DATA = [3, 4, 9, 6, 5, 12, 8, 15, 7]
ORDER = ["f2", "f3", "f2", "f3", "f2", "f3", "f2"]  # main で next() を呼び出す順


class Source:
    def __init__(self, d):
        self.data = Array(d)
        self.pos = 1
        self.log = []  # 確かめ用：読んだ値の記録

    def next(self):
        if self.pos > self.data.length:
            self.log.append(-1)
            return -1
        v = self.data[self.pos]
        self.pos += 1
        self.log.append(v)
        return v


A = {
    "v mod m ≠ 0": lambda v, m: mod(v, m) != 0,  # 正解：条件に合わない間は読み続ける
    "v mod m = 0": lambda v, m: mod(v, m) == 0,  # 誤り：条件に合う値を読み飛ばしてしまう
}


class Filter:
    def __init__(self, s, m, a):
        self.src = s
        self.m = m
        self.cond = A[a]

    def next(self):
        v = self.src.next()
        while v != -1 and self.cond(v, self.m):
            v = self.src.next()
        return v


def run_shared(a, trace=False):
    """問題文のとおり：二つの Filter が同じ Source を参照する"""
    s = Source(DATA)
    fs = {"f2": Filter(s, 2, a), "f3": Filter(s, 3, a)}
    out = []
    for name in ORDER:
        s.log = []
        r = fs[name].next()
        out.append(r)
        if trace:
            emit([f"{name}.next()", "，".join("−1" if x == -1 else str(x) for x in s.log), "−1" if r == -1 else r, s.pos])
    return out


def run_separate(a):
    """誤解：Filter ごとに別々に配列をたどる（Source が複製される）と考えた場合"""
    fs = {"f2": Filter(Source(DATA), 2, a), "f3": Filter(Source(DATA), 3, a)}
    return [fs[name].next() for name in ORDER]


def run_leftover():
    """誤解：一方が条件に合わずに読み飛ばした値は，相手側に残り，相手が次に先に調べると考えた場合"""
    s = Source(DATA)
    m = {"f2": 2, "f3": 3}
    pend = {"f2": [], "f3": []}
    other = {"f2": "f3", "f3": "f2"}
    out = []
    for name in ORDER:
        r = None
        while pend[name]:
            v = pend[name].pop(0)
            if v % m[name] == 0:
                r = v
                break
        if r is None:
            v = s.next()
            while v != -1 and v % m[name] != 0:
                pend[other[name]].append(v)
                v = s.next()
            r = v
        out.append(r)
    return out


def fmt(seq):
    return "，".join("−1" if v == -1 else str(v) for v in seq)


CORRECT = fmt(run_shared("v mod m ≠ 0", trace=True))
assert CORRECT == "4，9，6，12，8，15，−1", CORRECT

CHOICES = {
    "ア": ("v mod m ≠ 0", "4，9，6，12，8，15，−1"),
    "イ": ("v mod m ≠ 0", "4，3，6，9，12，6，8"),
    "ウ": ("v mod m ≠ 0", "4，3，6，9，12，15，8"),
    "エ": ("v mod m = 0", "3，4，9，5，15，7，−1"),
    "オ": ("v mod m = 0", "3，4，9，5，5，8，15"),
}
# 誤りの選択肢が，どの誤解から来るかを確かめる
assert fmt(run_separate("v mod m ≠ 0")) == CHOICES["イ"][1], fmt(run_separate("v mod m ≠ 0"))
assert fmt(run_leftover()) == CHOICES["ウ"][1], fmt(run_leftover())
assert fmt(run_shared("v mod m = 0")) == CHOICES["エ"][1], fmt(run_shared("v mod m = 0"))
assert fmt(run_separate("v mod m = 0")) == CHOICES["オ"][1], fmt(run_separate("v mod m = 0"))
# 正しい動き（空欄 a の正解＋同じ Source の共有）と一致するのはアだけ
hit = [k for k, (a, b) in CHOICES.items() if fmt(run_shared(a)) == b and a == "v mod m ≠ 0"]
assert hit == ["ア"], hit
# 空欄 a の誤りの選択肢では，「条件に合う値」を返さない
assert all(mod(v, 2) != 0 for v in run_shared("v mod m = 0")[0::2] if v != -1)
