# alg-0315：輪のように使う配列（リングバッファ）での put / take
# 空欄 a・b に各選択肢の式を入れて実行し、
#  (1) 「新しい方から N 件を残し、take は最も古いものを返す」という説明どおりに動くか
#      （collections.deque を使った参照モデルと、ランダムな操作列で比べる）
#  (2) 問題文の操作列のあとの buf の内容が、選択肢の c と一致するか
# の両方を満たすものを正解とする。
import random
from collections import deque
from pseudo import Array, mod, report


class Ring:
    def __init__(self, N, a, b):
        self.N = N
        self.buf = Array([0] * N)
        self.head = 1
        self.cnt = 0
        self.a, self.b = a, b

    def put(self, x):
        if self.cnt < self.N:
            pos = self.a(self.head, self.cnt, self.N)
            self.cnt += 1
        else:
            pos = self.head
            self.head = self.b(self.head, self.N)
        self.buf[pos] = x

    def take(self):
        x = self.buf[self.head]
        self.head += 1
        if self.head > self.N:
            self.head = 1
        self.cnt -= 1
        return x


A1 = lambda h, c, N: mod(h + c, N) + 1
A2 = lambda h, c, N: mod(h + c - 1, N) + 1
B1 = lambda h, N: mod(h, N) + 1
B2 = lambda h, N: mod(h + 1, N)
B3 = lambda h, N: h + 1

OPTIONS = {
    "ア": (A1, B1, [40, 80, 60]),
    "イ": (A2, B2, [70, 80, 60]),
    "ウ": (A2, B3, [70, 80, 60]),
    "エ": (A2, B1, [70, 80, 60]),
    "オ": (A2, B1, [60, 70, 80]),
}


def random_check(a, b):
    """ランダムな操作列で参照モデルと比べる。ずれたら理由を返す。"""
    rnd = random.Random(1)
    for N in (1, 2, 3, 4, 5):
        for _ in range(200):
            r = Ring(N, a, b)
            ref = deque()
            for step in range(30):
                if ref and rnd.random() < 0.4:
                    got, exp = r.take(), ref.popleft()
                    if got != exp:
                        return f"N={N} take が {got}（正しくは {exp}）"
                else:
                    v = rnd.randint(1, 999)
                    r.put(v)
                    ref.append(v)
                    if len(ref) > N:
                        ref.popleft()
    return None


def scenario(a, b):
    r = Ring(3, a, b)
    for v in (10, 20, 30, 40, 50, 60):
        r.put(v)
    r.take()
    r.put(70)
    r.put(80)
    return r.buf.to_list()


correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        bad = random_check(a, b)
        got = scenario(a, b)
        ok = bad is None and got == c
        notes[mark] = f"ランダム検査：{'一致' if bad is None else bad}／問題文の操作後の buf={got}，選択肢の c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
