"""
alg-0079：符号を交互に変えた和（関数 alt）の検証
------------------------------------------------
問題の要約：
  alt(data) は，先頭から +，−，+，… と符号を交互に変えながら要素を足していく。
  alt({5, 3, 8, 2, 6}) の戻り値を解答群から選ぶ。
確かめ方：
  擬似言語を1行ずつ Python に書き直し（配列は pseudo.py の Array で1から数える），
  問題文の入力で実行して戻り値を求め，解答群の4つの値すべてと比べる。
  境界の入力（要素数1，偶数個，同じ値の並び）でも動きを確かめる。
"""
from pseudo import Array, report


def alt(data):
    s = 0                                  # 整数型: s ← 0
    sign = 1                               # 整数型: sign ← 1
    for i in range(1, data.length + 1):    # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        s = s + sign * data[i]             #   s ← s + sign × data[i]
        sign = -sign                       #   sign ← −sign
    # endfor
    return s                               # return s


got = alt(Array([5, 3, 8, 2, 6]))
print("alt({5,3,8,2,6}) =", got)
for x in [[7], [4, 4], [1, 1, 1, 1], [1, 2, 3, 4]]:
    print(f"alt({x}) =", alt(Array(x)))

OPTIONS = {"ア": -14, "イ": 2, "ウ": 14, "エ": 24}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = v == got
    notes[mark] = f"選択肢 {v}，実行結果 {got} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
