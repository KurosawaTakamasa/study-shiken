"""
alg-0027：累積和による区間の和（空欄 a・b の組合せ）
  p[k] = data の先頭から k−1 番目までの要素の和（p[1]=0、要素数は data の要素数 + 1）。
  rangeSum(l, r) は data[l]〜data[r] の和を返す（1 ≦ l ≦ r ≦ dataの要素数）。
  例：data={3,1,4,1,5} → p={0,3,4,8,9,14}、rangeSum(2,4)=6。
確かめ方：
  大域変数 p・makePrefix・rangeSum を擬似言語どおりに書き直し、a・b に各選択肢を入れる。
  p が定義どおりになるか、すべての (l, r) で和が正しいかを、例と境界の入力で確かめる。
"""
from pseudo import Array, report

p = None   # 大域: 整数型の配列: p


def make_prefix(data, a):
    # ○makePrefix(整数型の配列: data)
    global p
    p = Array.of_length(data.length + 1, 0)       # p ← {(dataの要素数 + 1)個の 0}
    for i in range(1, data.length + 1):          # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        p[i + 1] = a(data, i)                     #   p[i + 1] ← a


def range_sum(l, r, b):
    # ○整数型: rangeSum(整数型: l, 整数型: r)
    return b(l, r)                                # return b


OPTIONS = {
    "ア": (lambda d, i: p[i] + d[i + 1], lambda l, r: p[r + 1] - p[l]),
    "イ": (lambda d, i: p[i] + d[i],     lambda l, r: p[r] - p[l]),
    "ウ": (lambda d, i: p[i] + d[i],     lambda l, r: p[r + 1] - p[l - 1]),
    "エ": (lambda d, i: p[i] + d[i],     lambda l, r: p[r + 1] - p[l]),
}

CASES = [
    [3, 1, 4, 1, 5],         # 問題文の例
    [7],                     # 要素数1
    [2, 2, 2, 2],            # 同じ値の並び
    [-3, 5, 0, -1, 8, 2],    # 負の数・0 を含む
]


def check(a, b):
    """すべての入力で p とすべての区間の和を確かめる。(ok, 最初の食い違いのメモ) を返す"""
    for x in CASES:
        data = Array(x)
        try:
            make_prefix(data, a)
        except Exception as e:
            return False, f"{x}: makePrefix で実行時エラー {type(e).__name__}: {e}"
        exp_p = [sum(x[:k]) for k in range(len(x) + 1)]
        if p.to_list() != exp_p:
            return False, f"{x}: p={p}（正しくは {exp_p}）"
        for l in range(1, len(x) + 1):
            for r in range(l, len(x) + 1):
                try:
                    got = range_sum(l, r, b)
                except Exception as e:
                    return False, f"{x}: rangeSum({l},{r}) で実行時エラー {type(e).__name__}: {e}"
                if got != sum(x[l - 1:r]):
                    return False, f"{x}: rangeSum({l},{r})={got}（正しくは {sum(x[l - 1:r])}）"
    return True, ""


correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok, msg = check(a, b)
    if ok:
        correct.append(mark)
        make_prefix(Array([3, 1, 4, 1, 5]), a)
        notes[mark] = f"p={p}、rangeSum(2,4)={range_sum(2, 4, b)}。すべての入力・すべての (l,r) で正しい"
    else:
        notes[mark] = msg
    print(mark, ok, notes[mark])

report(correct, notes)
