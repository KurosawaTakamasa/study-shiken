# alg-0164：スタックを使った棒グラフの中の最大の長方形。
# 空欄 a・b に各選択肢を入れて maxArea を実行し、総当たりで求めた正しい最大面積と比べる。
import itertools, random
from pseudo import Array, report

def brute(h):
    n = len(h); best = 0
    for l in range(n):
        for r in range(l, n):
            best = max(best, min(h[l:r + 1]) * (r - l + 1))
    return best

def max_area(hl, a, b):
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
                width = a(i, n, st, top)
            else:
                width = b(i, n, st, top)
            best = max(best, h[top] * width)
        st.append(i)
    return best

A = {
    "i−1": lambda i, n, st, top: i - 1,
    "i": lambda i, n, st, top: i,
    "n": lambda i, n, st, top: n,
}
B = {
    "i−st[末尾]−1": lambda i, n, st, top: i - st[st.length] - 1,
    "i−st[末尾]": lambda i, n, st, top: i - st[st.length],
    "i−top": lambda i, n, st, top: i - top,
}
OPTIONS = {
    "ア": ("i−1", "i−st[末尾]−1"), "イ": ("i", "i−st[末尾]"), "ウ": ("i−1", "i−top"),
    "エ": ("n", "i−st[末尾]−1"), "オ": ("i−1", "i−st[末尾]"), "カ": ("i", "i−top"),
}

CASES = [[2, 4, 3, 5, 1], [7], [3, 3, 3], [1, 2, 3, 4], [4, 3, 2, 1], [2, 1, 2], [6, 2, 5, 4, 5, 1, 6], [1, 5, 1]]
random.seed(1)
CASES += [[random.randint(1, 6) for _ in range(random.randint(1, 8))] for _ in range(300)]
assert brute([2, 4, 3, 5, 1]) == 9   # 問題文の例

correct, notes = [], {}
for mark, (ak, bk) in OPTIONS.items():
    try:
        bad = None
        for c in CASES:
            got, exp = max_area(c, A[ak], B[bk]), brute(c)
            if got != exp:
                bad = (c, got, exp); break
        ex = max_area([2, 4, 3, 5, 1], A[ak], B[bk])
        ok = bad is None
        notes[mark] = f"a={ak}, b={bk}：例の結果 {ex}。" + ("全ケースで総当たりと一致" if ok else f"h={bad[0]} で {bad[1]}（正しくは {bad[2]}）")
    except Exception as e:
        ok, notes[mark] = False, f"a={ak}, b={bk}：実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
