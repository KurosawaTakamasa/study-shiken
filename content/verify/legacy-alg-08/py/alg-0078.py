"""
alg-0078 の検証：3又は5の倍数の和

■ 問題の要約
  関数 sum35(n) は，1以上 n 以下の整数のうち，3の倍数又は5の倍数であるものの和を返す。
  空欄 a（if の条件をつなぐ and / or）と，空欄 b（sum35(20) の戻り値）の組合せを選ぶ。

■ 確かめ方
  1. 擬似言語を一行ずつ書き直し，a に and / or を入れて実行する。
  2. 正しい和は，プログラムとは別に Python の内包表記で求める（expected）。
  3. n = 1〜50（境界の 1・3・5・15 を含む）で正しい和になり，かつ sum35(20) が b と一致するものを「条件を満たす」とする。
"""
from pseudo import mod, report


def sum35(n, a):
    """空欄 a に、条件をつなぐ関数 a(x, y) を入れた sum35"""
    s = 0                                               # 整数型: s ← 0
    for i in range(1, n + 1):                           # for (i を 1 から n まで 1 ずつ増やす)
        if a(mod(i, 3) == 0, mod(i, 5) == 0):          #   if ((i mod 3 が 0 と等しい) [a] (i mod 5 が 0 と等しい))
            s = s + i                                   #     s ← s + i
    return s                                            # return s


AND = lambda x, y: x and y
OR = lambda x, y: x or y
OPTIONS = {
    "ア": (AND, 15),
    "イ": (AND, 98),
    "ウ": (OR, 98),
    "エ": (OR, 113),
}


def expected(n):
    return sum(i for i in range(1, n + 1) if i % 3 == 0 or i % 5 == 0)


NS = list(range(1, 51))
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = {n: sum35(n, a) for n in NS}
    wrong = [n for n in NS if got[n] != expected(n)]
    ok = (not wrong) and got[20] == b
    notes[mark] = f"sum35(20)={got[20]}（記述の b={b}、正しい和={expected(20)}）、和が違う n の例={wrong[:5]}"
    if ok:
        correct.append(mark)
for k, v in notes.items():
    print(k, v)
report(correct, notes)
