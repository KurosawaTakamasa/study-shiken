"""
alg-0067：二分探索による挿入位置（lowerBound）
  昇順の data と x を受け取り，data[i] ≧ x を満たす最小の i を返す（なければ 要素数 + 1）。
  例：data={2,4,4,7} で x=4→2，x=5→4，x=9→5。空欄 a・b の組合せを選ぶ。

確かめ方：
  各選択肢で lowerBound を実行し，問題文の例と，境界の入力（要素数1，同じ値の並び，
  x が最小より小さい・最大より大きい，偶数個・奇数個）で，定義どおりの値（線形探索で
  求めた値）と一致するかを調べる。終わらない（無限ループ）場合は回数の上限で止めて誤りとする。
  data[mid] の番号が範囲外なら Array が PseudoIndexError を出す。
"""
from pseudo import Array, div, report


class Loop(Exception):
    pass


def lower_bound(data, x, a, b):
    lo = 1                                 # 整数型: lo ← 1
    hi = data.length + 1                   # 整数型: hi ← dataの要素数 + 1
    steps = 0
    while lo < hi:                         # while (lo < hi)
        steps += 1
        if steps > 1000:
            raise Loop("無限ループ（lo, hi が変わらない）")
        mid = div(lo + hi, 2)              #   mid ← (lo + hi) ÷ 2 の商
        if data[mid] < x:                  #   if (data[mid] < x)
            lo = a(mid)                    #     lo ← {{a}}
        else:
            hi = b(mid)                    #     hi ← {{b}}
    return lo                              # return lo


def truth(data, x):
    for i in range(1, data.length + 1):
        if data[i] >= x:
            return i
    return data.length + 1


OPTIONS = {
    "ア": (lambda m: m, lambda m: m),
    "イ": (lambda m: m, lambda m: m - 1),
    "ウ": (lambda m: m + 1, lambda m: m),
    "エ": (lambda m: m + 1, lambda m: m - 1),
}

EXAMPLES = [([2, 4, 4, 7], 4, 2), ([2, 4, 4, 7], 5, 4), ([2, 4, 4, 7], 9, 5)]
BOUNDARY = []
for d in ([5], [3, 3, 3], [1, 3, 5, 7, 9], [2, 4, 4, 7], [1, 2]):
    for x in range(min(d) - 1, max(d) + 2):
        BOUNDARY.append((d, x, truth(Array(d), x)))

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    errs = []
    ex = []
    for n_case, (d, x, exp) in enumerate(EXAMPLES + BOUNDARY):
        try:
            got = lower_bound(Array(d), x, a, b)
        except Exception as e:
            got = f"エラー({type(e).__name__}: {e})"
        if n_case < len(EXAMPLES):   # 問題文の例（最初の3件）の結果だけ控えておく
            ex.append(got)
        if got != exp:
            errs.append((d, x, got, exp))
    ok = not errs
    notes[mark] = f"例 x=4,5,9 の結果 {ex}（正しくは [2, 4, 5]）。" + (
        f"{len(EXAMPLES + BOUNDARY)} 通りすべて一致" if ok else
        f"{len(errs)} 通りで不一致。最初の例 data={errs[0][0]}, x={errs[0][1]} → {errs[0][2]}（正しくは {errs[0][3]}）")
    if ok:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
