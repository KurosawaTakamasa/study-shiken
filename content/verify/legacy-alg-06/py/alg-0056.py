"""
alg-0056：連続する部分の和の最大値（カダネのアルゴリズム）
  cur ← max(data[i], 空欄a) の a と，maxSub({2, −5, 3, −1, 4, −2}) の戻り値 b の組合せを選ぶ。
確かめ方：
  空欄 a に各選択肢の式を入れて実行し，すべての連続部分の和を総当たりで求めた
  「本当の最大値」と比べる（問題文の例と境界の入力の両方）。さらに b の値とも比べる。
"""
from pseudo import Array, report


def max_(x, y):            # 関数 max：二つの引数のうち大きい方
    return x if x > y else y


def max_sub(data, a):
    """空欄 a を関数 a(best, cur, data, i) として受け取る maxSub"""
    best = data[1]                              # 整数型: best ← data[1]
    cur = data[1]                               # 整数型: cur ← data[1]
    for i in range(2, data.length + 1):         # for (i を 2 から dataの要素数 まで 1 ずつ増やす)
        cur = max_(data[i], a(best, cur, data, i))   # cur ← max(data[i], a)
        best = max_(best, cur)                  # best ← max(best, cur)
    return best                                 # return best


def brute(xs):
    """総当たり：連続する1個以上の要素の和の最大値（Python の list で計算する答え合わせ用）"""
    return max(sum(xs[s:e]) for s in range(len(xs)) for e in range(s + 1, len(xs) + 1))


OPTIONS = {
    "ア": (lambda best, cur, d, i: best + d[i], 6),
    "イ": (lambda best, cur, d, i: cur + d[i], 6),
    "ウ": (lambda best, cur, d, i: cur + d[i], 7),
    "エ": (lambda best, cur, d, i: d[i - 1] + d[i], 4),
}
EXAMPLE = [2, -5, 3, -1, 4, -2]
CASES = [EXAMPLE, [5], [-3], [-2, -1, -3], [1, 2, 3], [3, -1, -1, 3], [1, -10, 2, 2],
         [5, -10, 1], [2, -1, 2, -1, 2], [0, 0, 0], [-1, 4, -1, 4, -1]]
print("例の本当の最大値：", brute(EXAMPLE))

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [max_sub(Array(c), a) for c in CASES]
        want = [brute(c) for c in CASES]
        prog_ok = got == want
        ex = got[0]
        ok = prog_ok and ex == b
        bad = [(c, g, w) for c, g, w in zip(CASES, got, want) if g != w]
        notes[mark] = (f"例の戻り値 {ex}（b={b}）；全ケース一致={prog_ok}"
                       + (f"；不一致の例 {bad[:2]}" if bad else ""))
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
