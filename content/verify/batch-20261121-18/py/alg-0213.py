# alg-0213：lis の空欄 a に各選択肢を入れて実行し、全探索の参照解と比べる。b・c は例の len と戻り値と比べる
import itertools, random
from pseudo import Array, report

def lis(seq, cond):
    n = seq.length
    ln = Array([1] * n)
    best = 0
    for i in range(1, n + 1):
        for j in range(1, i):
            if cond(seq, ln, i, j):
                ln[i] = ln[j] + 1
        if ln[i] > best:
            best = ln[i]
    return best, ln.to_list()

def brute(s):
    best = 0
    for r in range(1, len(s) + 1):
        for comb in itertools.combinations(s, r):
            if all(comb[k] < comb[k + 1] for k in range(r - 1)):
                best = max(best, r)
    return best

A = {
    "le_and": lambda s, l, i, j: s[j] <= s[i] and l[j] + 1 > l[i],
    "lt": lambda s, l, i, j: s[j] < s[i],
    "lt_and": lambda s, l, i, j: s[j] < s[i] and l[j] + 1 > l[i],
}
EX = [3, 6, 3, 7, 7, 9, 2]
random.seed(1)
TESTS = [EX, [5, 1, 4, 2, 3], [1], [2, 2, 2], [3, 2, 1], [1, 2, 3, 4]]
TESTS += [[random.randint(0, 5) for _ in range(random.randint(1, 8))] for _ in range(300)]
OPTIONS = {
    "ア": ("le_and", [1, 2, 2, 3, 4, 5, 1], 5),
    "イ": ("lt", [1, 2, 1, 2, 2, 3, 1], 3),
    "ウ": ("lt_and", [1, 2, 1, 2, 1, 2, 1], 2),
    "エ": ("lt_and", [1, 2, 1, 3, 3, 4, 1], 1),
    "オ": ("lt_and", [1, 2, 1, 3, 3, 4, 1], 4),
}
print("参照解（例）", brute(EX), "例 {5,1,4,2,3} →", lis(Array([5, 1, 4, 2, 3]), A["lt_and"]))
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    bad = [t for t in TESTS if lis(Array(t), A[a])[0] != brute(t)]
    r, ln = lis(Array(EX), A[a])
    ok = not bad and ln == b and r == c
    notes[mark] = f"a：参照解と不一致 {len(bad)} 件（例 {bad[:1]}）、例の len={ln}・戻り値={r}、選択肢の b={b}・c={c}"
    if ok:
        correct.append(mark)
report(correct, notes)
