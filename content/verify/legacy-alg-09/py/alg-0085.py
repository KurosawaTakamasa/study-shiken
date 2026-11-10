"""
alg-0085：昇順の配列の中央値 median（空欄 a・b）
  奇数個なら真ん中、偶数個なら真ん中の二つの平均。
確かめ方：
  各選択肢で median を書き直し、問題文の例（{1,3,8}→3、{1,3,8,10}→5.5）と
  要素数1・2・5・6、同じ値の並びで、Python で求めた中央値と比べる。
  範囲の外の要素番号（0 など）は PseudoIndexError になり、誤りの根拠になる。
"""
from pseudo import Array, div, mod, report


def median(data, a, b):
    n = data.length                                    # 整数型: n ← dataの要素数
    if mod(n, 2) == 1:                                 # if (n mod 2 が 1 と等しい)
        return data[a(n)]                              #   return data[a]
    else:                                              # else
        return (data[b(n)] + data[div(n, 2) + 1]) / 2  #   return (data[b] + data[n÷2の商+1]) ÷ 2（実数）
    # endif


OPTIONS = {
    "ア": (lambda n: div(n, 2), lambda n: div(n, 2)),
    "イ": (lambda n: div(n, 2), lambda n: div(n, 2) - 1),
    "ウ": (lambda n: div(n, 2) + 1, lambda n: div(n, 2)),
    "エ": (lambda n: div(n, 2) + 1, lambda n: div(n, 2) - 1),
}


def true_median(x):
    s = sorted(x)
    n = len(s)
    return s[n // 2] if n % 2 == 1 else (s[n // 2 - 1] + s[n // 2]) / 2


INPUTS = [[1, 3, 8], [1, 3, 8, 10], [7], [2, 4], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [5, 5, 5, 5]]
CASES = [(x, true_median(x)) for x in INPUTS]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got, ok = [], True
    for x, want in CASES:
        try:
            r = median(Array(x), a, b)
        except Exception as e:
            r = f"エラー({e})"
        got.append(r)
        if r != want:
            ok = False
    notes[mark] = f"結果 {got}（期待 {[w for _, w in CASES]}）"
    if ok:
        correct.append(mark)
report(correct, notes)
