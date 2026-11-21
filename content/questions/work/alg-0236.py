"""
alg-0236（満点の回に，続く2回分の得点を加える的当ての合計）のトレース表を作るプログラム。
空欄 a に正解（j ≦ n）を入れて関数 score を動かし，2回目の呼出し score({2, 10, 5, 3, 10, 10}) について，
外側の繰返しの1回が終わるたびに，i・s[i]・その回に加えた値・sum を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが正しい動きと一致すること，誤りの選択肢の値がどの誤解から来るかを
assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


COND = {
    "j ≦ n": lambda j, i, n: j <= n,
    "j < n": lambda j, i, n: j < n,
    "j ≦ i + 2": lambda j, i, n: j <= i + 2,  # 常に真＝範囲の検査がないのと同じ
}

C_DATA = [10, 10, 10, 5, 2]
D_DATA = [2, 10, 5, 3, 10, 10]


def score(values, a, mode="normal", trace=False):
    """
    a：空欄 a の条件
    mode："normal"，"one"＝続く1回分しか加えない，"skip"＝加えた回の得点を後で数えない（その回を飛ばす）
    """
    s = Array(values)
    n = s.length
    total = 0
    i = 1
    while i <= n:  # for (i を 1 から n まで 1 ずつ増やす)
        added = s[i]
        total = total + s[i]
        if s[i] == 10:
            last = i + 1 if mode == "one" else i + 2
            for j in range(i + 1, last + 1):
                if COND[a](j, i, n):
                    total = total + s[j]
                    added += s[j]
        if trace:
            emit([i, s[i], added, total])
        if mode == "skip" and s[i] == 10:
            i += 2
        i += 1
    return total


assert score(C_DATA, "j ≦ n") == 79
CORRECT_D = score(D_DATA, "j ≦ n", trace=True)
assert CORRECT_D == 58
CORRECT = (79, 58)

CHOICES = {
    "ア": ("j < n", 77, 48),
    "イ": ("j ≦ i + 2", 79, 58),
    "ウ": ("j ≦ n", 62, 55),
    "エ": ("j ≦ n", 79, 58),
    "オ": ("j ≦ n", 37, 40),
}


def run(a, mode="normal"):
    """2回の呼出しの結果を返す。範囲の外を参照したら None"""
    try:
        return score(C_DATA, a, mode), score(D_DATA, a, mode)
    except PseudoIndexError:
        return None


# ア：j < n にすると，最後の回の得点を加えない
assert run("j < n") == CHOICES["ア"][1:]
# イ：j ≦ i + 2 は常に真なので，1回目は正しく 79 になるが，2回目は最後の回（満点）で s[7] を参照して範囲の外になる
assert score(C_DATA, "j ≦ i + 2") == 79
assert run("j ≦ i + 2") is None
# ウ：続く1回分しか加えないと考えた場合の値
assert run("j ≦ n", "one") == CHOICES["ウ"][1:]
# オ：加えた回の得点を後で数えない（その回を飛ばす）と考えた場合の値
assert run("j ≦ n", "skip") == CHOICES["オ"][1:]
# 空欄が正しく，範囲の外にならずに，c，d も正しい選択肢は「エ」だけ
ok = [k for k, (a, c, d) in CHOICES.items() if run(a) == CORRECT and (c, d) == CORRECT]
assert ok == ["エ"], ok
