"""
alg-0003：再帰関数のトレース
  関数 g(n) は「n mod 2 + g(n ÷ 2 の商)」を n が 0 になるまで繰り返す再帰関数。
  g(13) の戻り値（空欄 a）と、最初の呼出しを含めた呼出し回数（空欄 b）の組合せを選ぶ。
確かめ方：
  擬似言語の g をそのまま Python に書き直し、呼び出すたびに回数を数える。
  5つの選択肢（a, b の組）すべてと実行結果を比べる。
  境界として g(0)（呼出し1回）、g(1)、g(8)（2進で1000）も実行して、数え方が正しいことを確かめる。
"""
from pseudo import div, mod, report

calls = 0  # g が呼び出された回数（最初の呼出しを含む）

def g(n):                          # ○整数型: g(整数型: n)
    global calls
    calls += 1
    if n == 0:                     #   if (n が 0 と等しい)
        return 0                   #     return 0
                                   #   endif
    return mod(n, 2) + g(div(n, 2))  #   return (n mod 2) + g(n ÷ 2 の商)

def run(n):
    global calls
    calls = 0
    r = g(n)
    return r, calls

# 境界の確認：g(0) は if で即 return するので呼出しは1回、g(8)=1000(2進) は1の個数 1、呼出し 5 回
print("g(0) ->", run(0))
print("g(1) ->", run(1))
print("g(8) ->", run(8))

value, count = run(13)   # 13 = 1101(2進)
print("g(13) ->", value, count)

OPTIONS = {"ア": (3, 4), "イ": (3, 5), "ウ": (4, 4), "エ": (4, 5), "オ": (13, 5)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a == value and b == count)
    notes[mark] = f"a={a}, b={b} / 実行結果 a={value}, b={count} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
