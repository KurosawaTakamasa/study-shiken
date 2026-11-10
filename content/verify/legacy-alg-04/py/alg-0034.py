"""
alg-0034：関数呼出しのトレース

■ 問題の要約
  main で x ← 2 とし，x ← f(x)，x ← g(x)，x ← f(x) の順に呼んで x を出力する。
  f(a) = a × 2 + 1，g(a) = f(a) − 3。出力される値を選ぶ。

■ 確かめ方
  プログラムをそのまま Python に書き直して実行し，出力された値と各選択肢を比べる。
  この問題は入力がないので，境界の入力の代わりに途中の値も表示して追えるようにする。
"""
from pseudo import report

trace = []


def f(a):              # ○整数型: f(整数型: a)
    return a * 2 + 1   #   return a × 2 + 1


def g(a):              # ○整数型: g(整数型: a)
    return f(a) - 3    #   return f(a) − 3


def main():            # ○main()
    x = 2              #   整数型: x ← 2
    x = f(x); trace.append(x)  # x ← f(x)
    x = g(x); trace.append(x)  # x ← g(x)
    x = f(x); trace.append(x)  # x ← f(x)
    return x           #   x の値を出力する（ここでは戻り値として受け取る）


out = main()
print("途中の値", trace, "出力", out)

OPTIONS = {"ア": 5, "イ": 8, "ウ": 11, "エ": 17, "オ": 35}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = (v == out)
    notes[mark] = f"{v}：{'出力と一致' if ok else f'出力 {out} と違う'}（途中の値 {trace}）"
    if ok:
        correct.append(mark)
report(correct, notes)
