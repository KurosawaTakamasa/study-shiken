# alg-0181：0/1 ナップサックの一次元 DP。空欄 a（ループの向き）と b（式）を入れて実行し、
# 全探索の正解と比べる。dp は要素番号 0 から（base=0）、wt・val は 1 から。
from itertools import product
from pseudo import Array, report

def maxValue(wt, val, limit, down, bexpr):
    dp = Array.of_length(limit + 1, 0, base=0)
    for i in range(1, wt.length + 1):
        rng = range(limit, wt[i] - 1, -1) if down else range(wt[i], limit + 1)
        for w in rng:
            v = bexpr(dp, w, wt, val, i)
            if v > dp[w]:
                dp[w] = v
    return dp[limit]

def brute(wt, val, limit):
    best = 0
    for pick in product([0, 1], repeat=len(wt)):
        if sum(p * x for p, x in zip(pick, wt)) <= limit:
            best = max(best, sum(p * x for p, x in zip(pick, val)))
    return best

B1 = lambda dp, w, wt, val, i: dp[w - wt[i]] + val[i]
B2 = lambda dp, w, wt, val, i: dp[w - 1] + val[i]
OPTIONS = {"ア": (True, B1, 11), "イ": (True, B1, 13), "ウ": (True, B2, 14), "エ": (False, B1, 11), "オ": (False, B1, 13)}
CASES = [([3, 2, 4], [5, 3, 6], 8), ([5], [10], 5), ([2, 3], [3, 4], 4), ([1, 1, 1], [1, 2, 3], 2), ([4, 5], [6, 7], 9)]
correct, notes = [], {}
for mark, (down, bx, c) in OPTIONS.items():
    try:
        got = [maxValue(Array(w), Array(v), L, down, bx) for w, v, L in CASES]
        exp = [brute(w, v, L) for w, v, L in CASES]
        ok = got == exp and got[0] == c
        notes[mark] = f"結果 {got}／全探索 {exp}／例の戻り値 {got[0]}、選択肢の c={c} → {'一致' if ok else '不一致'}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
