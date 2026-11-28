# alg-0228：優先度キューと待ち回数による引上げ。規則(2)（待ち回数が limit に「達したら」一つ上のキューへ）
# と a・b の組合せを、規則そのものを書いた参照版と比べ、main の出力順も比べる
from collections import deque
from pseudo import Array, report


class Ticket:
    def __init__(self, s):
        self.name = s
        self.wait = 0


class Queue:
    def __init__(self):
        self.d = deque()
    def enqueue(self, t): self.d.append(t)
    def dequeue(self): return self.d.popleft()
    def peek(self): return self.d[0]
    def size(self): return len(self.d)


def run(a, b, limit=2, script="main"):
    q = Array([Queue(), Queue(), Queue()])
    out = []

    def step():
        i = 1
        while q[i].size() == 0:
            i += 1
        t = q[i].dequeue()
        out.append(t.name)
        for j in range(i + 1, 4):
            if q[j].size() > 0:
                q[j].peek().wait = q[j].peek().wait + 1
                if a(q, j, limit):
                    t = q[j].dequeue()
                    t.wait = 0
                    b(q, j).enqueue(t)

    def total():
        return q[1].size() + q[2].size() + q[3].size()

    if script == "main":
        q[1].enqueue(Ticket("A1")); q[2].enqueue(Ticket("B1")); q[3].enqueue(Ticket("C1"))
        step()
        q[1].enqueue(Ticket("A2")); q[1].enqueue(Ticket("A3"))
        step()
        q[1].enqueue(Ticket("A4"))
        step()
        q[1].enqueue(Ticket("A5"))
        while total() > 0:
            step()
    else:  # 境界の入力：高に5件、中に1件、低に2件を最初から入れて全部処理
        for n in ["H1", "H2", "H3", "H4", "H5"]: q[1].enqueue(Ticket(n))
        q[2].enqueue(Ticket("M1")); q[3].enqueue(Ticket("L1")); q[3].enqueue(Ticket("L2"))
        while total() > 0:
            step()
    return out


A = {
    ">": lambda q, j, limit: q[j].peek().wait > limit,
    "≧": lambda q, j, limit: q[j].peek().wait >= limit,
}
B = {
    "q[j − 1]": lambda q, j: q[j - 1],
    "q[1]": lambda q, j: q[1],
}
# 規則(2)そのもの：達したら（≧）、一つ上（j−1）
REF_A, REF_B = "≧", "q[j − 1]"
ref_main = run(A[REF_A], B[REF_B])
ref_other = run(A[REF_A], B[REF_B], script="other")

OPTIONS = {
    "ア": (">", "q[j − 1]", "A1，A2，A3，A4，B1，A5，C1"),
    "イ": ("≧", "q[1]", "A1，A2，A3，B1，C1，A4，A5"),
    "ウ": ("≧", "q[j − 1]", "A1，A2，A3，A4，A5，B1，C1"),
    "エ": ("≧", "q[j − 1]", "A1，A2，B1，A3，C1，A4，A5"),
    "オ": ("≧", "q[j − 1]", "A1，A2，A3，B1，A4，C1，A5"),
    "カ": ("≧", "q[j − 1]", "A1，A2，A3，B1，A4，A5，C1"),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    got = run(A[a], B[b])
    other = run(A[a], B[b], script="other")
    rule_ok = got == ref_main and other == ref_other and (a, b) == (REF_A, REF_B)
    exp = c.split("，")
    ok = rule_ok and got == exp
    notes[mark] = f"a={a}, b={b}：出力 {'，'.join(got)}、規則(2)どおり={rule_ok}（選択肢 c={c}）"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
print("規則どおりの別入力の出力", ref_other)
report(correct, notes)
