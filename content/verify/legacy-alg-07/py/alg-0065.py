"""
alg-0065 の検証：べき乗の計算（power）
問題の要約：
  関数 power(x, n) は x の n 乗を返す（x の 0 乗は 1）。
  変数 r の初期値 a と，for の終了値 b の組合せを選ぶ。
  注記：for 文で終了値が開始値より小さいときは，繰返しを実行しない。
確かめ方：
  各選択肢の (a, b) を入れた power を，x = -3〜5，n = 0〜6 のすべてで実行し，
  x ** n（0 の 0 乗も 1）と一致するかを調べる。n = 0，x = 0，x = 1，負の x が境界の入力。
"""
from pseudo import report


def power(x, n, a, b):
    # ○整数型: power(整数型: x, 整数型: n)
    r = a(x, n)                          # 整数型: r ← a
    # for (i を 1 から b まで 1 ずつ増やす)。終了値 < 開始値 なら 1 回も実行しない
    for i in range(1, b(x, n) + 1):
        r = r * x                        #   r ← r × x
    return r                             # return r


def expected(x, n):
    v = 1
    for _ in range(n):
        v *= x
    return v                             # x の 0 乗は 1（0 の 0 乗も 1 とする）


OPTIONS = {
    "ア": (lambda x, n: 0, lambda x, n: n),
    "イ": (lambda x, n: 1, lambda x, n: n),
    "ウ": (lambda x, n: 1, lambda x, n: n - 1),
    "エ": (lambda x, n: x, lambda x, n: n),
}
INPUTS = [(x, n) for x in range(-3, 6) for n in range(0, 7)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    sample = {f"power({x},{n})": power(x, n, a, b) for x, n in [(2, 0), (2, 1), (2, 3), (3, 4), (-2, 3)]}
    wrong = [(x, n, power(x, n, a, b), expected(x, n)) for x, n in INPUTS if power(x, n, a, b) != expected(x, n)]
    ok = not wrong
    notes[mark] = f"例 {sample}／誤り {len(wrong)} 件" + (f"（最初の数件 (x, n, 結果, 正解)：{wrong[:3]}）" if wrong else "")
    if ok:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
