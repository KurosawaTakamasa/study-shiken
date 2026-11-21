# alg-0213：lis の空欄 a に各選択肢を入れて実行。全ての入力で正しい長さを返し、b（len の内容）と c（戻り値）が
# 問題文の呼出しの結果と一致するものを選ぶ。
import itertools
from pseudo import Array, report


def lis(seq, a):
    n = seq.length
    ln = Array([1] * n)
    best = 0
    for i in range(1, n + 1):
        for j in range(1, i):
            if a(seq, ln, i, j):
                ln[i] = ln[j] + 1
        if ln[i] > best:
            best = ln[i]
    return best, ln.to_list()


def brute(s):
    best = 0
    for r in range(len(s) + 1):
        for comb in itertools.combinations(s, r):
            if all(comb[k] < comb[k + 1] for k in range(len(comb) - 1)):
                best = max(best, r)
    return best


A1 = lambda s, l, i, j: s[j] < s[i] and l[j] + 1 > l[i]
A2 = lambda s, l, i, j: s[j] <= s[i] and l[j] + 1 > l[i]
A3 = lambda s, l, i, j: s[j] < s[i]
OPTIONS = {
    "ア": (A1, [1, 2, 1, 3, 3, 4, 1], 4),
    "イ": (A2, [1, 2, 2, 3, 4, 5, 1], 5),
    "ウ": (A3, [1, 2, 1, 2, 2, 3, 1], 3),
    "エ": (A1, [1, 2, 1, 2, 1, 2, 1], 2),
    "オ": (A1, [1, 2, 1, 3, 3, 4, 1], 1),
}
EX = [3, 6, 3, 7, 7, 9, 2]
assert lis(Array([5, 1, 4, 2, 3]), A1)[0] == 3  # 問題文の例
CASES = [[]] + [list(t) for n in range(1, 6) for t in itertools.product(range(1, 5), repeat=n)]

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        best, ln = lis(Array(EX), a)
        bad = next((cs for cs in CASES if lis(Array(cs), a)[0] != brute(cs)), None)
        ok = bad is None and ln == b and best == c
        notes[mark] = (f"例：len {ln}・戻り値 {best}／選択肢 b {b}・c {c}、"
                       + ("全入力で正しい" if bad is None else f"反例 {bad}: {lis(Array(bad), a)[0]} ≠ {brute(bad)}"))
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
