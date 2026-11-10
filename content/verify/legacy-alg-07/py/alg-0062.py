"""
alg-0062 の検証：平方根の整数部分（isqrt）
問題の要約：
  関数 isqrt(n) は 0 以上の整数 n について，r × r ≦ n を満たす最大の整数 r を返す。
  while の条件の空欄に入る式を選ぶ。例：isqrt(10)=3，isqrt(16)=4。
確かめ方：
  空欄に各選択肢の式を入れた isqrt を作り，n = 0〜200 のすべてで
  「正しい整数平方根」（r×r ≦ n < (r+1)×(r+1) を満たす r）と一致するかを調べる。
  0，1，平方数（4，9，16…），平方数の直前（3，8，15…）が境界の入力になる。
"""
from pseudo import report


def isqrt(n, cond):
    # ○整数型: isqrt(整数型: n)
    r = 0                     # 整数型: r ← 0
    while cond(r, n):         # while (空欄)
        r = r + 1             #   r ← r + 1
    return r                  # return r


def expected(n):
    # 定義どおりの答え：r×r ≦ n を満たす最大の r（小さい順に探す）
    r = 0
    while (r + 1) * (r + 1) <= n:
        r += 1
    assert r * r <= n < (r + 1) * (r + 1)
    return r


OPTIONS = {
    "ア": lambda r, n: r * r <= n,
    "イ": lambda r, n: (r + 1) * (r + 1) <= n,
    "ウ": lambda r, n: (r + 1) * (r + 1) < n,
    "エ": lambda r, n: r * r < n,
}

# 問題文の例
EXAMPLES = {10: 3, 16: 4}
INPUTS = list(range(0, 201))

correct, notes = [], {}
for mark, cond in OPTIONS.items():
    ex = {n: isqrt(n, cond) for n in EXAMPLES}
    wrong = [(n, isqrt(n, cond), expected(n)) for n in INPUTS if isqrt(n, cond) != expected(n)]
    ok = ex == EXAMPLES and not wrong
    notes[mark] = f"例 {ex}／n=0〜200 で誤り {len(wrong)} 件" + (f"（最初の数件 (n, 結果, 正解)：{wrong[:4]}）" if wrong else "")
    if ok:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
