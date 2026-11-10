"""
alg-0022：ユークリッドの互除法（gcd）の検証

問題の要約：
  関数 gcd(a, b) は二つの正の整数の最大公約数を返す。gcd(126, 48) と呼び出したときの
  戻り値（空欄 a）と、while の繰返しの回数（空欄 b）の組合せを選ぶ。

確かめ方：
  擬似言語のプログラムを一行ずつ Python に書き直し、while の本体を実行した回数を数える。
  すべての選択肢（ア〜オ）の (戻り値, 回数) を、実行結果と比べる。
  境界の入力（a = b、b が a の約数、a < b、互いに素）でも、関数が正しく動くことを確かめる。
"""
import math
from pseudo import mod, report


def gcd(a, b):
    """擬似言語の gcd。戻り値と、while の本体を実行した回数の組を返す（回数は検証のために数える）"""
    count = 0
    # 整数型: r
    r = None
    # while (b が 0 と等しくない)
    while b != 0:
        count += 1
        # r ← a mod b
        r = mod(a, b)
        # a ← b
        a = b
        # b ← r
        b = r
    # endwhile
    # return a
    return a, count


# 問題文の呼出し
value, loops = gcd(126, 48)
print(f"gcd(126, 48) → 戻り値 {value}、while の繰返し {loops} 回")
# 途中経過：(126,48)→(48,30)→(30,18)→(18,12)→(12,6)→(6,0) で 5 回

# 境界の入力で、書き直した関数そのものが最大公約数を返すことを確かめる
for x, y in [(7, 7), (12, 4), (4, 12), (17, 5), (1, 1), (1000000, 1)]:
    g, c = gcd(x, y)
    assert g == math.gcd(x, y), (x, y, g)
    print(f"gcd({x}, {y}) → {g}（{c} 回）")

OPTIONS = {"ア": (6, 4), "イ": (6, 5), "ウ": (12, 5), "エ": (6, 6), "オ": (3, 5)}
correct, notes = [], {}
for mark, (a_val, b_val) in OPTIONS.items():
    ok = (a_val, b_val) == (value, loops)
    notes[mark] = (f"(戻り値 {a_val}, {b_val} 回) は実行結果 (戻り値 {value}, {loops} 回) と"
                   + ("一致" if ok else "一致しない"))
    if ok:
        correct.append(mark)
report(correct, notes)
