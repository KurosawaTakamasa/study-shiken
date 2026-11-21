# alg-0228：優先度ごとのキューと優先度の引上げ。a・b の組を入れて main を実行し，出力の順を比べる。
from pseudo import Array, report


class Ticket:
    def __init__(self, s):
        self.name = s
        self.wait = 0


class Queue:
    def __init__(self):
        self.items = Array([])

    def enqueue(self, t):
        self.items.append(t)

    def dequeue(self):
        return self.items.remove_first()

    def peek(self):
        return self.items[1]

    def size(self):
        return self.items.length


A = {
    "q[j].peek().wait > limit": lambda q, j, limit: q[j].peek().wait > limit,
    "q[j].peek().wait ≧ limit": lambda q, j, limit: q[j].peek().wait >= limit,
}
B = {
    "q[j − 1]": lambda q, j: q[j - 1],
    "q[1]": lambda q, j: q[1],
}


def run(a, b):
    q = Array([Queue(), Queue(), Queue()])
    limit = 2
    out = []

    def step():
        i = 1
        while q[i].size() == 0:
            i = i + 1
        t = q[i].dequeue()
        out.append(t.name)
        for j in range(i + 1, 3 + 1):
            if q[j].size() > 0:
                q[j].peek().wait = q[j].peek().wait + 1
                if a(q, j, limit):
                    t = q[j].dequeue()
                    t.wait = 0
                    b(q, j).enqueue(t)

    q[1].enqueue(Ticket("A1"))
    q[2].enqueue(Ticket("B1"))
    q[3].enqueue(Ticket("C1"))
    step()
    q[1].enqueue(Ticket("A2"))
    q[1].enqueue(Ticket("A3"))
    step()
    q[1].enqueue(Ticket("A4"))
    step()
    q[1].enqueue(Ticket("A5"))
    while q[1].size() + q[2].size() + q[3].size() > 0:
        step()
    return out


# 規則(2) をそのまま書いた参照の実装（「達したら」＝ ≧，「一つ上」＝ j − 1）
reference = run(A["q[j].peek().wait ≧ limit"], B["q[j − 1]"])

OPTIONS = {
    "ア": ("q[j].peek().wait > limit", "q[j − 1]", "A1，A2，A3，A4，B1，A5，C1"),
    "イ": ("q[j].peek().wait ≧ limit", "q[1]", "A1，A2，A3，B1，C1，A4，A5"),
    "ウ": ("q[j].peek().wait ≧ limit", "q[j − 1]", "A1，A2，A3，A4，A5，B1，C1"),
    "エ": ("q[j].peek().wait ≧ limit", "q[j − 1]", "A1，A2，A3，B1，A4，A5，C1"),
    "オ": ("q[j].peek().wait ≧ limit", "q[j − 1]", "A1，A2，B1，A3，C1，A4，A5"),
    "カ": ("q[j].peek().wait ≧ limit", "q[j − 1]", "A1，A2，A3，B1，A4，C1，A5"),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    got = run(A[a], B[b])
    exp = c.split("，")
    ok = got == exp and got == reference
    notes[mark] = f"a={a}，b={b}：出力 {'，'.join(got)}／選択肢 c {c}／規則どおりの出力 {'，'.join(reference)}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
