# alg-0108：LCS（動的計画法）。L は行・列とも 0 から始まる配列（問題文の明記）なので，
# (m+1) 行 (n+1) 列（0〜m 行・0〜n 列），初期値 0。範囲外を必ずエラーにする pseudo.py の Array2D(base=0) を使う（2026-11-10 修正後の本文で再実行）。
from itertools import combinations
from pseudo import Array2D, report

def lcs(x, y, a):
    m, n = len(x), len(y)
    L = Array2D.of_size(m + 1, n + 1, fill=0, base=0)   # 行・列とも 0 から始まる（問題文の明記）
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if x[i - 1] == y[j - 1]:          # x の i 文字目（文字は1文字目から数える）
                L[i, j] = a(L, i, j)
            else:
                L[i, j] = max(L[i - 1, j], L[i, j - 1])
    return L[m, n]

def brute(x, y):  # 総当たりの最長共通部分列の長さ
    def subs(s):
        return {"".join(c) for r in range(len(s) + 1) for c in combinations(s, r)}
    common = subs(x) & subs(y)
    return max(len(s) for s in common)

A = {
    "d": lambda L, i, j: L[i - 1, j - 1] + 1,
    "u": lambda L, i, j: L[i - 1, j] + 1,
    "m": lambda L, i, j: max(L[i - 1, j], L[i, j - 1]) + 1,
}
OPTIONS = {"ア": ("d", 2), "イ": ("d", 3), "ウ": ("u", 4), "エ": ("m", 3)}
TESTS = [("ABCBD", "BDCAB"), ("A", "A"), ("A", "B"), ("AAA", "A"), ("AB", "BA"), ("ABCBDAB", "BDCABA"), ("AAAA", "AA")]
correct, notes = [], {}
for m, (ak, b) in OPTIONS.items():
    got = lcs("ABCBD", "BDCAB", A[ak])
    res = {f"{x}/{y}": (lcs(x, y, A[ak]), brute(x, y)) for x, y in TESTS}
    allok = all(g == e for g, e in res.values())
    ok = allok and got == b
    notes[m] = f"lcs(\"ABCBD\",\"BDCAB\")={got}（b は {b}）。境界の入力で総当たりと一致：{allok} {res if not allok else ''}"
    if ok:
        correct.append(m)
report(correct, notes)
