"""
alg-0312（100倍した整数で小数を表す金額の掛け算と，小数第3位の四捨五入）のトレース表を作るプログラム。
空欄 a，b に正解（x × y + 50，100）を入れた関数 mul を，price(1235, 250) の中の2回の呼出しについて動かし，
引数・x × y・x × y + 50・戻り値を，トレース表の1行として出力します。
あわせて，いろいろな値で，正解の組合せだけが「掛けた結果の小数第3位を四捨五入した値（の100倍）」を返すことを
assert で確かめます（print はしません）。
"""
import json
from fractions import Fraction
from math import floor


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def mul(x, y, add=50, div=100, trace=False):
    r = (x * y + add) // div
    if trace:
        emit([f"mul({x}, {y})", x * y, x * y + add, r])
    return r


def price(unit, qty, add=50, div=100, trace=False):
    sub = mul(unit, qty, add, div, trace)
    return mul(sub, 110, add, div, trace)


def spec_mul(x, y):
    """x ÷ 100 と y ÷ 100 を掛けた値の小数第3位を四捨五入し，100倍した整数（分数で正確に求める）"""
    exact = Fraction(x, 100) * Fraction(y, 100)
    return floor(exact * 100 + Fraction(1, 2))


assert price(1235, 250, trace=True) == 3397
assert mul(1235, 250) == 3088          # 12.35 × 2.5 ＝ 30.875 → 30.88
assert mul(3088, 110) == 3397          # 30.88 × 1.10 ＝ 33.968 → 33.97

CHOICES = {
    "ア": (50, 100),
    "イ": (50, 10000),
    "ウ": (5000, 100),
    "エ": (5000, 10000),
}
CASES = [(x, y) for x in range(0, 3000, 7) for y in range(0, 400, 3)]
ok = [k for k, (add, div) in CHOICES.items() if all(mul(x, y, add, div) == spec_mul(x, y) for x, y in CASES)]
assert ok == ["ア"], ok

# 誤りの選択肢の mul(1235, 250) の値（解説に書く値）。正しくは 3088
assert mul(1235, 250, 50, 10000) == 30       # 小数点以下を切り捨てた 30 円（100倍になっていない）
assert mul(1235, 250, 5000, 100) == 3137     # 0.50 円を加えてしまい，31.37 円になる
assert mul(1235, 250, 5000, 10000) == 31     # 円未満を四捨五入した 31 円（100倍になっていない）
