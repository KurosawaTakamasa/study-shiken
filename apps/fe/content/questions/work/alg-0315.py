"""
alg-0315（満杯のときは最も古い記録を捨てて書き込む，輪になった配列の記録）のトレース表を作るプログラム。
空欄 a・b に正解（(head + cnt − 1) mod N + 1，head mod N + 1）を入れて，問題文の順に put と take を呼び出し，
1回の呼出しごとの buf，head，cnt をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，ランダムな操作の列で「新しい方から N 個だけを残す待ち行列」と
同じ動きをし，かつ最後の buf の内容（c）とも合うことを assert で確かめます。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError

N = 3
A_OK = "(head + cnt − 1) mod N + 1"   # 正解の a（書き込む位置）
A_NEXT = "(head + cnt) mod N + 1"     # 1つ先にずれる
B_OK = "head mod N + 1"               # 正解の b（head の進め方）
B_MOD = "(head + 1) mod N"            # 0 になることがある
B_PLUS = "head + 1"                   # N + 1 になることがある


class Ring:
    """擬似言語の buf，head，cnt と，手続 put・関数 take を書き直したもの"""

    def __init__(self, a, b):
        self.buf = Array.of_length(N, 0)
        self.head = 1
        self.cnt = 0
        self.a = a
        self.b = b

    def put(self, x):
        if self.cnt < N:
            if self.a == A_OK:
                pos = (self.head + self.cnt - 1) % N + 1
            else:
                pos = (self.head + self.cnt) % N + 1
            self.cnt += 1
        else:
            pos = self.head
            if self.b == B_OK:
                self.head = self.head % N + 1
            elif self.b == B_MOD:
                self.head = (self.head + 1) % N
            else:
                self.head = self.head + 1
        self.buf[pos] = x

    def take(self):
        x = self.buf[self.head]
        self.head = self.head + 1
        if self.head > N:
            self.head = 1
        self.cnt -= 1
        return x


# 問題文の操作の列（"take" は取出し，数は put する値）
OPS = [10, 20, 30, 40, 50, 60, "take", 70, 80]


def run(a, b, trace=False):
    r = Ring(a, b)
    for op in OPS:
        if op == "take":
            name = "take() → " + str(r.take())
        else:
            r.put(op)
            name = "put(" + str(op) + ")"
        if trace:
            row = [name] + [str(v) for v in r.buf] + [str(r.head), str(r.cnt)]
            print(json.dumps(row, ensure_ascii=False))
    return "{" + ", ".join(str(v) for v in r.buf) + "}"


assert run(A_OK, B_OK, trace=True) == "{70, 80, 60}"


def always_correct(a, b):
    """ランダムな操作の列で，Python のリストで作った見本（古い順に並べ，N 個を超えたら先頭を捨てる）と比べる"""
    rnd = random.Random(20261213)
    for _ in range(300):
        r = Ring(a, b)
        model = []
        try:
            for _step in range(20):
                if model and rnd.random() < 0.3:
                    if r.take() != model.pop(0):
                        return False
                else:
                    x = rnd.randint(1, 99)
                    r.put(x)
                    model.append(x)
                    if len(model) > N:
                        model.pop(0)
            while model:
                if r.take() != model.pop(0):
                    return False
        except PseudoIndexError:
            return False
    return True


CHOICES = {
    "ア": (A_NEXT, B_OK, "{40, 80, 60}"),
    "イ": (A_OK, B_MOD, "{70, 80, 60}"),
    "ウ": (A_OK, B_PLUS, "{70, 80, 60}"),
    "エ": (A_OK, B_OK, "{70, 80, 60}"),
    "オ": (A_OK, B_OK, "{60, 70, 80}"),
}


def ok(a, b, c):
    if not always_correct(a, b):
        return False
    return run(a, b) == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
# 誤りの選択肢の確かめ
for wrong_b in (B_MOD, B_PLUS):  # イ・ウ：head が 0 や N + 1 になり，要素番号が範囲の外になる
    try:
        run(A_OK, wrong_b)
        raise AssertionError("範囲の外にならなかった")
    except PseudoIndexError:
        pass
assert run(A_NEXT, B_OK) == "{40, 80, 60}"  # ア：その a で動かしたときの buf
