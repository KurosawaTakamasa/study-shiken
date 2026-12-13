# alg-0304：入ってくる辺の数（入次数）が 0 の節を求める sources。
import random
from pseudo import Array, report

A1 = "indeg[next[i]] += 1"
A2 = "indeg[i] += 1"
B1 = "indeg[i] = 0"
B2 = "next[i] = 0"


def sources(nl, a, b):
    nxt = Array(nl)
    n = nxt.length
    indeg = Array([0] * n)
    result = Array([])
    for i in range(1, n + 1):
        if nxt[i] != 0:
            if a == A1:
                indeg[nxt[i]] = indeg[nxt[i]] + 1
            else:
                indeg[i] = indeg[i] + 1
    for i in range(1, n + 1):
        if (indeg[i] == 0) if b == B1 else (nxt[i] == 0):
            result.append(i)
    return result.to_list()


def ref(nl):
    pointed = set(x for x in nl if x != 0)
    return [i for i in range(1, len(nl) + 1) if i not in pointed]


OPTIONS = {
    "ア": (A1, B1, [1, 2, 7, 8]),
    "イ": (A1, B1, [1, 2, 7]),
    "ウ": (A1, B2, [5, 8]),
    "エ": (A2, B1, [1, 2, 7, 8]),
    "オ": (A2, B2, [5, 8]),
}
EX = [4, 6, 4, 6, 0, 5, 3, 0]
print("正しい答え", ref(EX))
random.seed(4)
cases = []
for _ in range(200):
    n = random.randint(1, 8)
    cases.append([random.choice([0] + [v for v in range(1, n + 1) if v != i]) for i in range(1, n + 1)])
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    got = sources(EX, a, b)
    bad = sum(1 for t in cases if sources(t, a, b) != ref(t))
    ok = got == c and bad == 0
    notes[mark] = f"例の戻り値 {got}（選択肢 c={c}）。乱数200例で説明と違う {bad} 件"
    if ok:
        correct.append(mark)
report(correct, notes)
