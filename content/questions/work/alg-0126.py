"""
alg-0126（交換による順列の生成）のトレース表を作るプログラム。
大域の配列 p ← {"A", "B", "C", "D"} に対して perm(1) を動かし，
出力が行われるたびに，出力の順番・出力された文字列・その時点の calls（perm の呼出し回数の累計）を，
トレース表の1行として出力する。
最後に，正解の選択肢（ウ）だけが「a：13 番目の出力，b：perm の呼出し回数（最初の呼出しを含む）」を満たすことを確かめる（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array  # noqa: E402


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


p = Array(["A", "B", "C", "D"])
calls = 0
outputs = []


def perm(k):
    global calls
    calls += 1
    if k == p.length:
        s = "".join(p[m] for m in range(1, p.length + 1))
        outputs.append(s)
        emit([len(outputs), s, calls])
        return
    for i in range(k, p.length + 1):
        p[k], p[i] = p[i], p[k]
        perm(k + 1)
        p[k], p[i] = p[i], p[k]  # 元に戻す


perm(1)
assert len(outputs) == 24 and len(set(outputs)) == 24
a, b = outputs[12], calls
assert a == "CBAD" and b == 41

choices = {
    "ア": ("CABD", 41),
    "イ": ("CABD", 24),
    "ウ": ("CBAD", 41),
    "エ": ("CBAD", 24),
    "オ": ("CBAD", 85),
}
ok = [c for c, (x, y) in choices.items() if x == a and y == b]
assert ok == ["ウ"], ok
