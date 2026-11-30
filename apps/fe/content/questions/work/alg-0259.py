"""
alg-0259（割り勘で，幹事以外の人の額を100円未満切捨てにし，残りを幹事が払う）のトレース表を作るプログラム。
空欄に正解（total − p × (n − 1)）を入れて，解説で使う二つの例について関数 splitBill を動かし，
total・n・total ÷ n の商・p・戻り値を，トレース表の1行として出力します。
あわせて，解答群のうち正解（オ）だけが，n が 2〜10，total が n × 100 〜 30000 の全ての組で
「幹事以外の n − 1 人分と幹事の額の合計が total に等しい」ことを満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


CHOICES = {
    "ア": ("p × (n − 1)", lambda total, n, p: p * (n - 1)),
    "イ": ("total − p", lambda total, n, p: total - p),
    "ウ": ("total − p × n", lambda total, n, p: total - p * n),
    "エ": ("p + total mod n", lambda total, n, p: p + mod(total, n)),
    "オ": ("total − p × (n − 1)", lambda total, n, p: total - p * (n - 1)),
}


def split_bill(total, n, blank, trace=False):
    p = div(div(total, n), 100) * 100
    ret = CHOICES[blank][1](total, n, p)
    if trace:
        emit([total, n, div(total, n), p, ret])
    return p, ret


EXAMPLES = [(10000, 3), (7450, 4)]
assert [split_bill(t, n, "オ", trace=True)[1] for t, n in EXAMPLES] == [3400, 2050]


def ok(blank):
    for n in range(2, 11):
        for total in range(n * 100, 30001):
            p, x = split_bill(total, n, blank)
            if p * (n - 1) + x != total:
                return False
    return True


assert [k for k in CHOICES if ok(k)] == ["オ"]
# 誤りの選択肢が，問題文の例（10000円を3人）でどうなるか（choiceNotes の根拠）
assert [split_bill(10000, 3, k)[1] for k in "アイウエ"] == [6600, 6700, 100, 3301]
