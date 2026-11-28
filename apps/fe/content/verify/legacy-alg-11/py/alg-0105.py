"""
alg-0105 の検証：べき乗の高速な計算（再帰の関数 pw）
------------------------------------------------------------
問題の要約：
  pw(x, n) は x の n 乗を，n を半分にしながら再帰で求める。
  空欄 a は pw(2, 13) の戻り値，空欄 b は最初の呼出しを含めた pw の呼出し回数。
確かめ方：
  プログラムをそのまま書き直し，呼び出されるたびに回数を数える。
  実行で得た (戻り値, 回数) と一致する選択肢を選ぶ。境界（n=0, 1, 2）と x**n との一致も確かめる。
"""
from pseudo import div, mod, report

calls = 0


def pw(x, n):
    global calls
    calls += 1                               # 呼び出された回数を数える（検証用）
    if n == 0:                               # if (n が 0 と等しい)
        return 1                             #   return 1
    h = pw(x, div(n, 2))                     # h ← pw(x, n ÷ 2 の商)
    if mod(n, 2) == 0:                       # if (n mod 2 が 0 と等しい)
        return h * h                         #   return h × h
    return h * h * x                         # return h × h × x


def run(x, n):
    global calls
    calls = 0
    v = pw(x, n)
    return v, calls


# プログラム自体が x の n 乗を正しく返すか（境界を含む）
for x, n in [(2, 0), (2, 1), (2, 2), (3, 5), (5, 0), (-2, 7), (2, 13)]:
    assert run(x, n)[0] == x ** n, (x, n)

value, count = run(2, 13)   # 呼出しの n：13 → 6 → 3 → 1 → 0
OPTIONS = {"ア": (4096, 5), "イ": (8192, 4), "ウ": (8192, 5), "エ": (8192, 14)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a, b) == (value, count)
    notes[mark] = f"a={a}, b={b}／実行の結果は 戻り値={value}, 呼出し回数={count} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
