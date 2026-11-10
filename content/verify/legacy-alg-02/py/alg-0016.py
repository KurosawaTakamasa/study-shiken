"""
alg-0016：再帰関数の呼出し回数（フィボナッチ数）
----------------------------------------------------------------
問題の要約：
  fib(n) は n ≦ 2 なら 1，そうでなければ fib(n−1) + fib(n−2) を返す再帰関数。
  fib(6) の戻り値 a と，最初の呼出しを含めた fib の呼出し回数 b の組合せを選ぶ。
確かめ方：
  擬似言語どおりの fib を Python で書き，呼ばれるたびにカウンタを 1 増やして実行する。
  境界として fib(1)，fib(2)，fib(3) の戻り値と回数も確かめる（1回，1回，3回になるはず）。
"""
from pseudo import report

calls = 0  # fib が呼ばれた回数（最初の呼出しを含む）


def fib(n):
    # ○整数型: fib(整数型: n)
    global calls
    calls += 1
    if n <= 2:          # if (n ≦ 2)
        return 1        #   return 1
    return fib(n - 1) + fib(n - 2)   # return fib(n − 1) + fib(n − 2)


def run(n):
    global calls
    calls = 0
    v = fib(n)
    return v, calls


# 境界の確認
for n in (1, 2, 3, 4):
    print(f"fib({n}) → 戻り値・呼出し回数 {run(n)}")

value, count = run(6)
print(f"fib(6) → 戻り値 {value}，呼出し回数 {count}")

OPTIONS = {
    "ア": (8, 9),
    "イ": (8, 15),
    "ウ": (13, 15),
    "エ": (8, 25),
    "オ": (13, 25),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a == value) and (b == count)
    notes[mark] = (f"a={a}, b={b}：実行結果（戻り値 {value}，回数 {count}）と"
                   + ("一致" if ok else "不一致"))
    if ok:
        correct.append(mark)
report(correct, notes)
