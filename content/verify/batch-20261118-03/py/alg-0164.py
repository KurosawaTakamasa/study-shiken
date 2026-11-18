# alg-0164 の検証：空欄 a・b に各選択肢を入れた maxArea を，問題文の例と
# 全探索（すべての区間の 最小の高さ×幅 の最大）で求めた値と比べる。乱数の入力も多数試す。
import random
from pseudo import Array, report

def max_area(hl, a_expr, b_expr):
    h = Array(hl)
    n = h.length
    st = Array([])
    best = 0
    for i in range(1, n + 2):
        cur = h[i] if i <= n else 0
        while st.length > 0 and h[st[st.length]] >= cur:
            top = st[st.length]
            st.remove_last()
            if st.length == 0:
                width = a_expr(i, n)
            else:
                width = b_expr(i, st, top)
            best = max(best, h[top] * width)
        st.append(i)
    return best

def brute(hl):
    n = len(hl)
    return max(min(hl[l:r + 1]) * (r - l + 1) for l in range(n) for r in range(l, n))

A = {"i": lambda i, n: i, "i−1": lambda i, n: i - 1, "n": lambda i, n: n}
B = {
    "i−st[top]": lambda i, st, top: i - st[st.length],
    "i−top": lambda i, st, top: i - top,
    "i−st[top]−1": lambda i, st, top: i - st[st.length] - 1,
}
OPTIONS = {
    "ア": ("i", "i−st[top]"),
    "イ": ("i", "i−top"),
    "ウ": ("i−1", "i−st[top]"),
    "エ": ("i−1", "i−st[top]−1"),
    "オ": ("i−1", "i−top"),
    "カ": ("n", "i−st[top]−1"),
}
random.seed(1)
cases = [[2, 4, 3, 5, 1], [1], [5, 5, 5], [1, 2, 3, 4], [4, 3, 2, 1], [2, 1, 2], [3, 1, 3, 1, 3]]
cases += [[random.randint(1, 6) for _ in range(random.randint(1, 8))] for _ in range(500)]
assert brute([2, 4, 3, 5, 1]) == 9
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    fail = None
    for c in cases:
        try:
            got = max_area(c, A[a], B[b])
        except Exception as e:
            fail = f"h={c} で実行時エラー：{e}"; break
        if got != brute(c):
            fail = f"h={c} で {got}（正しくは {brute(c)}）"; break
    ex = max_area([2, 4, 3, 5, 1], A[a], B[b])
    notes[mark] = f"例 {{2,4,3,5,1}} → {ex}／" + ("全ケースで全探索と一致" if fail is None else "不一致の例：" + fail)
    if fail is None:
        correct.append(mark)
report(correct, notes)
