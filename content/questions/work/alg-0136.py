"""
alg-0136（各桁の和を1桁になるまで求める再帰関数）のトレース表を作るプログラム。
関数 root の空欄 a に正解（root(n ÷ 10 の商 + n mod 10)）を入れて root(4795) を動かし、
呼出しの1回ごと（呼ばれた順）に、呼出しの番号・引数 n・n ÷ 10 の商・n mod 10・次に呼び出す引数（または戻り値）を、
トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（ウ）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod

calls = 0


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def root(n, variant, trace=False):
    """
    variant が空欄 a の式：
      "ok"   … root(n ÷ 10 の商 + n mod 10)
      "sum"  … root(n ÷ 10 の商) + n mod 10
      "two"  … root(n ÷ 10 の商 mod 10 + n mod 10)
    """
    global calls
    calls += 1
    if n < 10:
        if trace:
            emit([calls, n, "－", "－", f"{n} を返す"])
        return n
    q, r = div(n, 10), mod(n, 10)
    if variant == "ok":
        if trace:
            emit([calls, n, q, r, f"root({q + r}) を呼ぶ"])
        return root(q + r, variant, trace)
    if variant == "sum":
        return root(q, variant, trace) + r
    return root(mod(q, 10) + r, variant, trace)


def run(n, variant):
    global calls
    calls = 0
    v = root(n, variant)
    return v, calls


calls = 0
assert root(4795, "ok", trace=True) == 7
assert calls == 4


def expected(n):
    """問題文の説明どおり：各桁の和を求める操作を、1桁になるまで繰り返す"""
    while n >= 10:
        n = sum(int(c) for c in str(n))
    return n


OPTIONS = {
    "ア": ("sum", 4),
    "イ": ("ok", 3),
    "ウ": ("ok", 4),
    "エ": ("ok", 5),
    "オ": ("two", 3),
}
ok = []
for k, (v, b) in OPTIONS.items():
    good_a = all(run(n, v)[0] == expected(n) for n in range(0, 20000))
    if good_a and run(4795, v)[1] == b:
        ok.append(k)
assert ok == ["ウ"], ok
# 誤りの a での root(4795) の値（解説で使う）
assert run(4795, "sum") == (25, 4)
assert run(4795, "two") == (5, 3)
