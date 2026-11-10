"""
alg-0046：三つの数の中央値の検証

■ 問題の要約
  median3(a, b, c) は大きさが真ん中の値を返す。
  if の1つ目の条件「((a ≧ b) and (b ≧ c)) or (空欄)」が真なら b を返す。
  空欄には「b が真ん中になるもう一つの並び」が入るはず。

■ 確かめ方
  空欄に各選択肢の条件を入れた median3 を、-2〜2 の整数のすべての組（同じ値を含む 125 通り）で実行し、
  sorted([a, b, c])[1]（本当の中央値）と一致するかを調べる。
"""
from itertools import product
from pseudo import report


def median3(a, b, c, blank):
    if ((a >= b) and (b >= c)) or blank(a, b, c):           # if (((a ≧ b) and (b ≧ c)) or (空欄))
        return b                                            #   return b
    elif ((b >= a) and (a >= c)) or ((c >= a) and (a >= b)):  # elseif (...)
        return a                                            #   return a
    else:                                                   # else
        return c                                            #   return c


OPTIONS = {
    "ア": lambda a, b, c: (c >= a) and (a >= b),
    "イ": lambda a, b, c: (c >= b) and (b >= a),
    "ウ": lambda a, b, c: (a >= c) and (c >= b),
    "エ": lambda a, b, c: (b >= c) and (c >= a),
}

cases = list(product(range(-2, 3), repeat=3))
correct, notes = [], {}
for mark, blank in OPTIONS.items():
    fails = [(t, median3(*t, blank), sorted(t)[1]) for t in cases if median3(*t, blank) != sorted(t)[1]]
    if fails:
        notes[mark] = f"{len(fails)}/{len(cases)} 通りで誤り。例：(a,b,c)={fails[0][0]} → {fails[0][1]}（正しくは {fails[0][2]}）"
    else:
        notes[mark] = f"全 {len(cases)} 通りで中央値を返す"
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
