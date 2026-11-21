"""
alg-0250（使った量に応じた料金と，定額に超過分を加える料金のうち安い方の選択）のトレース表を作るプログラム。
空欄 a，b に正解（max(t − 90, 0) × 5，≦）を入れて関数 cheaper を幾つかの t で動かし，
呼出しごとに t・f1・f2・戻り値をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，料金の規則を素直に書いた別の計算と全ての t（1〜300分）で一致することを
assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "max(t − 90, 0) × 5": lambda t: max(t - 90, 0) * 5,
    "(t − 90) × 5": lambda t: (t - 90) * 5,  # 90分以下で負の超過分を引いてしまう
    "t × 5": lambda t: t * 5,  # 超えた分ではなく，使った時間の全体に掛けてしまう
}
B = {
    "≦": lambda x, y: x <= y,
    "<": lambda x, y: x < y,
}


def cheaper(t, a, b):
    f1 = t * 20
    f2 = 1000 + A[a](t)
    if B[b](f1, f2):
        return Array([f1, 1])
    return Array([f2, 2])


def reference(t):
    """料金の規則をそのまま書いた別の計算（確かめ用）"""
    use = 20 * t
    flat = 1000 if t <= 90 else 1000 + 5 * (t - 90)
    return [use, 1] if use <= flat else [flat, 2]


for t in [30, 50, 80, 150]:
    r = cheaper(t, "max(t − 90, 0) × 5", "≦")
    emit([t, t * 20, 1000 + max(t - 90, 0) * 5, "{" + f"{r[1]}, {r[2]}" + "}"])

CHOICES = {
    "ア": ("(t − 90) × 5", "<"),
    "イ": ("(t − 90) × 5", "≦"),
    "ウ": ("max(t − 90, 0) × 5", "<"),
    "エ": ("max(t − 90, 0) × 5", "≦"),
    "オ": ("t × 5", "≦"),
}


def ok(a, b):
    return all(cheaper(t, a, b).to_list() == reference(t) for t in range(1, 301))


assert [c for c, v in CHOICES.items() if ok(*v)] == ["エ"]
# 問題文の例（t が 150 のとき {1300, 2}）
assert cheaper(150, "max(t − 90, 0) × 5", "≦").to_list() == [1300, 2]
# 同じ金額になるのは t が 50 のときだけ（ウはそこだけで誤る）
assert [t for t in range(1, 301) if reference(t)[0] == 20 * t and 20 * t == (1000 if t <= 90 else 1000 + 5 * (t - 90))] == [50]
assert cheaper(50, "max(t − 90, 0) × 5", "<").to_list() == [1000, 2]
# ア・イは t が 50 のとき，負の超過分を引いた 800 円を定額の料金としてしまう
assert cheaper(50, "(t − 90) × 5", "≦").to_list() == [800, 2]
