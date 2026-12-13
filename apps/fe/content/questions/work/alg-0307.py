"""
alg-0307（素点に加点して上限で止め，整数の演算だけで四捨五入して換算する得点）のトレース表を作るプログラム。
空欄 a，b に正解（100，(s × 3 + 2) ÷ 4 の商）を入れた関数 convert を，いくつかの引数で呼び出し，
raw・bonus・上限で止めた後の s・s × 3 + 2・戻り値を，トレース表の1行として出力します。
あわせて，全ての素点（0〜100）と加点（0〜20）について，正解の組合せだけが
「加点して 100 で止め，4分の3 にして小数第1位を四捨五入した値」と一致することを assert で確かめます（print はしません）。
"""
import json
from fractions import Fraction
from math import floor


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_100 = "100"
A_RAW = "raw"
B_ROUND = "(s × 3 + 2) ÷ 4 の商"
B_CEIL = "(s × 3 + 3) ÷ 4 の商"
B_PLUS1 = "s × 3 ÷ 4 の商 + 1"


def convert(raw, bonus, a=A_100, b=B_ROUND):
    s = raw + bonus
    if s > 100:
        s = 100 if a == A_100 else raw
    if b == B_ROUND:
        return (s * 3 + 2) // 4
    if b == B_CEIL:
        return (s * 3 + 3) // 4
    return s * 3 // 4 + 1


def spec(raw, bonus):
    """問題文の決まりをそのまま計算する（分数で正確に求め，0.5 を足して切り捨てる）"""
    s = min(raw + bonus, 100)
    return floor(Fraction(s * 3, 4) + Fraction(1, 2))


for raw, bonus in [(65, 5), (80, 3), (93, 12), (100, 0)]:
    s = min(raw + bonus, 100)
    emit([raw, bonus, s, s * 3 + 2, convert(raw, bonus)])

CHOICES = {
    "ア": (A_100, B_ROUND),
    "イ": (A_100, B_CEIL),
    "ウ": (A_100, B_PLUS1),
    "エ": (A_RAW, B_ROUND),
    "オ": (A_RAW, B_CEIL),
    "カ": (A_RAW, B_PLUS1),
}
ok = [k for k, (a, b) in CHOICES.items()
      if all(convert(r, p, a, b) == spec(r, p) for r in range(0, 101) for p in range(0, 21))]
assert ok == ["ア"], ok

# 問題文の例（素点 65，加点 5 → 70 → 52.5 → 53）は，b のどの式でも 53 になる（例だけでは決まらない）
assert convert(65, 5) == 53 and convert(65, 5, b=B_CEIL) == 53 and convert(65, 5, b=B_PLUS1) == 53
# イ：小数部分が 0.25 のときも切り上げてしまう（83 → 62.25 → 正しくは 62）
assert convert(80, 3) == 62 and convert(80, 3, b=B_CEIL) == 63
# ウ：割り切れるときも 1 を足してしまう（100 → 75 → 正しくは 75）
assert convert(100, 0) == 75 and convert(100, 0, b=B_PLUS1) == 76
# エ〜カ：100 を超えたときに，加点する前の素点に戻してしまう（93 + 12 → 正しくは 100 → 75）
assert convert(93, 12) == 75 and convert(93, 12, a=A_RAW) == 70
