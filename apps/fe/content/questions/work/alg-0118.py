"""
alg-0118（日付をまたぐ勤務時間の計算）のトレース表を作るプログラム。
printWorkTime(21, 50, 6, 20) を動かし，代入の1回ごとに，変数名とその値を出力する。
あわせて，解答群のすべての組合せを試し，正解の組合せだけが仕様どおりで，空欄 b の値とも一致することを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


EXPRS = {
    "(e − s + 1440) mod 1440": lambda s, e: mod(e - s + 1440, 1440),
    "e − s + 1440": lambda s, e: e - s + 1440,
    "(s − e + 1440) mod 1440": lambda s, e: mod(s - e + 1440, 1440),
    "(e + 1440) mod 1440 − s": lambda s, e: mod(e + 1440, 1440) - s,
}


def work_time(sh, sm, eh, em, expr, trace=False):
    s = sh * 60 + sm
    if trace:
        out(["s ← sh × 60 + sm", s])
    e = eh * 60 + em
    if trace:
        out(["e ← eh × 60 + em", e])
    t = EXPRS[expr](s, e)
    if trace:
        out(["t ← " + expr, t])
    return t


t = work_time(21, 50, 6, 20, "(e − s + 1440) mod 1440", trace=True)
h, m = div(t, 60), mod(t, 60)
out(["h ← t ÷ 60 の商", h])
out(["m ← t mod 60", m])
assert (h, m) == (8, 30)


def expected(sh, sm, eh, em):
    s, e = sh * 60 + sm, eh * 60 + em
    return e - s if e > s else e + 1440 - s


choices = {
    "イ": ("(e − s + 1440) mod 1440", "8時間30分"),
    "エ": ("(e − s + 1440) mod 1440", "9時間30分"),
    "ウ": ("e − s + 1440", "8時間30分"),
    "オ": ("(s − e + 1440) mod 1440", "15時間30分"),
    "ア": ("(e + 1440) mod 1440 − s", "8時間30分"),
}
cases = [(21, 50, 6, 20), (9, 0, 17, 45), (23, 59, 0, 0), (0, 0, 23, 59), (12, 30, 12, 29)]
ok = []
for sym, (expr, b) in choices.items():
    if not all(work_time(*c, expr) == expected(*c) for c in cases):
        continue
    r = work_time(21, 50, 6, 20, expr)
    if b == str(div(r, 60)) + "時間" + str(mod(r, 60)) + "分":
        ok.append(sym)
assert ok == ["イ"], ok
