"""
alg-0031：条件を満たす要素の合計（sumEvenAtOdd）

■ 問題の要約
  関数 sumEvenAtOdd は，配列 data のうち「要素番号が奇数」かつ「値が偶数」の要素の合計を返す。
  例：sumEvenAtOdd({4, 7, 6, 2, 3, 8}) → 10（番号1,3,5 の 4,6,3 のうち偶数の 4 と 6）。
  if の条件の空欄に入る式を選ぶ。

■ 確かめ方
  空欄に各選択肢の条件式を入れたプログラムを Python で動かし，
  問題文の例と，自分で考えた境界の入力で「正しい合計」（定義どおりに別に計算した値）と比べる。
"""
from pseudo import Array, mod, report


def sum_even_at_odd(data, cond):
    """空欄に cond(data, i) を入れた sumEvenAtOdd"""
    s = 0                                      # 整数型: s ← 0
    for i in range(1, data.length + 1):        # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        if cond(data, i):                      #   if ({{}})
            s = s + data[i]                    #     s ← s + data[i]
    return s                                   # return s


def expected(values):
    """問題文の定義どおりの答え（番号は1から数える）"""
    return sum(v for idx, v in enumerate(values, start=1) if idx % 2 == 1 and v % 2 == 0)


OPTIONS = {
    "ア": lambda d, i: (mod(i, 2) == 1) and (mod(d[i], 2) == 0),
    "イ": lambda d, i: (mod(i, 2) == 0) and (mod(d[i], 2) == 1),
    "ウ": lambda d, i: (mod(i, 2) == 1) or (mod(d[i], 2) == 0),
    "エ": lambda d, i: (mod(i, 2) == 1) and (mod(d[i], 2) == 1),
}

CASES = [
    [4, 7, 6, 2, 3, 8],   # 問題文の例（答え 10）
    [2],                  # 要素数1・偶数
    [3],                  # 要素数1・奇数
    [],                   # 空
    [2, 2, 2, 2, 2],      # 同じ値の並び（奇数個）
    [1, 4, 3, 6],         # 偶数番号にだけ偶数
    [5, 5, 5, 5],         # 全部奇数
]
assert expected(CASES[0]) == 10  # 例の答えと定義の計算が合うことを確認

correct, notes = [], {}
for mark, cond in OPTIONS.items():
    try:
        got = [sum_even_at_odd(Array(c), cond) for c in CASES]
        want = [expected(c) for c in CASES]
        ok = got == want
        notes[mark] = f"結果 {got}（期待 {want}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    print(mark, ok, notes[mark])
    if ok:
        correct.append(mark)
report(correct, notes)
