"""
alg-0050：複合条件の判定（割引の対象かどうか）

規則（問題文の box）を Python の関数 rule に書き写し，各選択肢の条件式と
member（true/false）× amount × age のすべての組合せで一致するかを調べる。
amount・age は境界（4999, 5000 / 64, 65）を含む値を使う。
"""
import itertools
from pseudo import report


def rule(member, amount, age):
    # ・会員で，購入金額が5,000円以上の場合は，割引の対象とする。
    if member and amount >= 5000:
        return True
    # ・年齢が65歳以上の場合は，会員かどうか及び購入金額にかかわらず，割引の対象とする。
    if age >= 65:
        return True
    # ・上記以外の場合は，割引の対象としない。
    return False


def isDiscount(member, amount, age, cond):
    if cond(member, amount, age):   # if (空欄)
        return True                 #   return true
    return False                    # return false


OPTIONS = {
    "ア": lambda m, a, g: (m and (a >= 5000)) or (g >= 65),
    "イ": lambda m, a, g: m and ((a >= 5000) or (g >= 65)),
    "ウ": lambda m, a, g: (m or (g >= 65)) and (a >= 5000),
    "エ": lambda m, a, g: m or (a >= 5000) or (g >= 65),
}
CASES = list(itertools.product([True, False], [0, 4999, 5000, 10000], [20, 64, 65, 80]))

correct, notes = [], {}
for mark, cond in OPTIONS.items():
    bad = [(m, a, g) for m, a, g in CASES if isDiscount(m, a, g, cond) != rule(m, a, g)]
    if not bad:
        correct.append(mark)
        notes[mark] = f"全 {len(CASES)} 通りで規則と一致"
    else:
        m, a, g = bad[0]
        notes[mark] = (f"{len(bad)} 通りで不一致。例 member={m}, amount={a}, age={g} で "
                       f"式={isDiscount(m, a, g, cond)}，規則={rule(m, a, g)}")
report(correct, notes)
