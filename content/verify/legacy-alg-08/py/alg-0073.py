"""
alg-0073：素因数分解（手続 factor）の検証
------------------------------------------------
問題の要約：
  手続 factor(n) は，p を 2 から順に試し，n が p で割り切れれば p を出力して n を p で割り，
  割り切れなければ p を 1 増やす。factor(360) の出力の並び（空欄 a）と，
  「p ← p + 1」が実行される回数（空欄 b）の組合せを選ぶ。
確かめ方：
  擬似言語を1行ずつ Python に書き直し，出力の並びと p ← p + 1 の回数を数える。
  解答群の4つの組（a, b）すべてを，実行結果と突き合わせる。
  あわせて境界の入力（n=2 の素数，n=8 の同じ素因数の並び，n=97 の大きい素数）でも動きを確かめる。
"""
from pseudo import div, mod, report


def factor(n):
    """factor を実行し，(出力の並び, p ← p + 1 の実行回数) を返す"""
    out = []
    inc = 0
    p = 2                              # 整数型: p ← 2
    while n > 1:                       # while (n > 1)
        if mod(n, p) == 0:             #   if (n mod p が 0 と等しい)
            out.append(p)              #     p を出力する
            n = div(n, p)              #     n ← n ÷ p の商
        else:                          #   else
            p = p + 1                  #     p ← p + 1
            inc += 1                   #     （回数を数える：検証のために追加）
        # endif
    # endwhile
    return out, inc


# 問題文の例
out, inc = factor(360)
print("factor(360):", out, "p←p+1 の回数:", inc)

# 境界の入力（動きの確認）
for n in [2, 8, 97, 12]:
    print(f"factor({n}):", factor(n))

# 解答群（ア〜エ）：(a の出力の並び, b の回数)
OPTIONS = {
    "ア": ([2, 2, 2, 3, 3, 5], 3),
    "イ": ([2, 2, 2, 3, 3, 5], 4),
    "ウ": ([2, 3, 5], 3),
    "エ": ([2, 3, 5], 4),
}

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok_a = a == out
    ok_b = b == inc
    notes[mark] = f"a={'一致' if ok_a else '不一致'}（実行結果 {out}），b={'一致' if ok_b else '不一致'}（実行結果 {inc} 回）"
    if ok_a and ok_b:
        correct.append(mark)
report(correct, notes)
