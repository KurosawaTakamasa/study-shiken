"""
alg-0084：分散の計算
  関数 variance(data) は「各要素の2乗の平均値」−「平均値の2乗」で分散を返す。
  空欄 a は return 式の引く側、空欄 b は variance({2, 4, 4, 4, 5, 5, 7, 9}) の戻り値。

確かめ方：
  空欄 a に各選択肢の式を入れた variance を Array（要素番号1から）で書き直して実行し、
  (1) 定義どおり（各要素と平均の差の2乗の平均）に計算した分散と、いくつかの入力で一致するか
  (2) 例の入力での戻り値が、その選択肢の b と等しいか
  の両方を満たす選択肢を選ぶ。
"""
from pseudo import Array, report


def variance(data_list, a_expr):
    data = Array(data_list)
    n = data.length                           # 整数型: n ← dataの要素数
    s = 0                                     # 整数型: s ← 0
    sq = 0                                    # 整数型: sq ← 0
    for i in range(1, n + 1):                 # for (i を 1 から n まで 1 ずつ増やす)
        s = s + data[i]                       #   s ← s + data[i]
        sq = sq + data[i] * data[i]           #   sq ← sq + data[i] × data[i]
    mean = s / n                              # mean ← s ÷ n（実数として計算）
    return sq / n - a_expr(mean)              # return sq ÷ n − (空欄a)（実数として計算）


def variance_by_definition(xs):
    """比べるための正しい分散（定義どおり：各要素と平均値との差の2乗の平均値）"""
    m = sum(xs) / len(xs)
    return sum((v - m) ** 2 for v in xs) / len(xs)


OPTIONS = {   # (空欄 a の式, 空欄 b の値)
    "ア": (lambda mean: mean, 24),
    "イ": (lambda mean: mean * 2, 23),
    "ウ": (lambda mean: mean * mean, 2),
    "エ": (lambda mean: mean * mean, 4),
}

EXAMPLE = [2, 4, 4, 4, 5, 5, 7, 9]
OTHERS = [[7], [3, 3, 3], [1, 2], [1, 2, 3, 4, 5], [-3, 0, 10]]   # 要素数1・同じ値・偶数個・奇数個・負の数

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        ex = variance(EXAMPLE, a)
        a_ok = all(abs(variance(xs, a) - variance_by_definition(xs)) < 1e-9 for xs in [EXAMPLE] + OTHERS)
        b_ok = abs(ex - b) < 1e-9
        ok = a_ok and b_ok
        notes[mark] = (f"例の戻り値 {ex}（b={b} と{'一致' if b_ok else '不一致'}）、"
                       f"a の式は定義どおりの分散と{'全ケース一致' if a_ok else '一致しない入力あり'}")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
