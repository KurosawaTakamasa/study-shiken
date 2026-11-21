# alg-0181：0/1 ナップサック（一次元 dp）。空欄 a・b に各選択肢を入れて実行し、全探索の結果と比べる。
from itertools import combinations
from pseudo import Array, report

def max_value(wt, val, limit, order, b):
    dp = Array([0] * (limit + 1), base=0)          # dp[0]〜dp[limit]（要素番号は0から）
    for i in range(1, wt.length + 1):
        ws = range(limit, wt[i] - 1, -1) if order == "down" else range(wt[i], limit + 1)
        for w in ws:
            v = b(dp, w, wt, val, i)
            if v > dp[w]:
                dp[w] = v
    return dp[limit]

def brute(wt, val, limit):
    n = len(wt); best = 0
    for k in range(n + 1):
        for comb in combinations(range(n), k):
            if sum(wt[j] for j in comb) <= limit:
                best = max(best, sum(val[j] for j in comb))
    return best

B1 = lambda dp, w, wt, val, i: dp[w - wt[i]] + val[i]
B2 = lambda dp, w, wt, val, i: dp[w - 1] + val[i]
OPTIONS = {"ア": ("down", B1, 11), "イ": ("down", B1, 13), "ウ": ("down", B2, 14),
           "エ": ("up", B1, 11), "オ": ("up", B1, 13)}
CASES = [([3, 2, 4], [5, 3, 6], 8), ([5], [10], 5), ([1, 1, 1], [1, 2, 3], 2), ([2, 3, 4, 5], [3, 4, 5, 6], 5), ([4, 4], [5, 5], 8)]
correct, notes = [], {}
for m, (order, b, c) in OPTIONS.items():
    try:
        got = [max_value(Array(w), Array(v), L, order, b) for w, v, L in CASES]
        exp = [brute(w, v, L) for w, v, L in CASES]
        val = got[0]
        ok = got == exp and val == c
        notes[m] = f"結果 {got}／全探索 {exp}、maxValue({{3,2,4}},{{5,3,6}},8) = {val}、c の選択肢 {c}"
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(m)
report(correct, notes)
