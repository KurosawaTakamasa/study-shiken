"""
alg-0298（三つの辺の長さから三角形の種類を判定する：調べる順序）のトレース表を作るプログラム。
問題のプログラム（調べる順序に誤りがある関数 kind）を，解答群の五つの呼出しで動かし，
引数・関数 kind の戻り値・説明どおりの正しい種類・一致するかを，トレース表の1行として出力します。
あわせて，説明と異なる値を返す呼出しが正解（ウ）だけであることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def kind(a, b, c):
    """問題のプログラムどおり（正三角形 → 二等辺三角形 → 成り立たない，の順に調べている）"""
    if a == b and b == c:
        return "正三角形"
    elif a == b or b == c or c == a:
        return "二等辺三角形"
    elif a + b <= c or b + c <= a or c + a <= b:
        return "成り立たない"
    else:
        return "その他"


def expected(a, b, c):
    """問題文の説明どおり（成り立つかどうかを最初に調べる）"""
    x, y, z = sorted([a, b, c])
    if x + y <= z:
        return "成り立たない"
    if x == z:
        return "正三角形"
    if x == y or y == z:
        return "二等辺三角形"
    return "その他"


CHOICES = {"ア": (2, 3, 6), "イ": (3, 3, 3), "ウ": (4, 9, 4), "エ": (5, 5, 8), "オ": (6, 7, 6)}
wrong = []
for key, t in CHOICES.items():
    got, want = kind(*t), expected(*t)
    emit([f"kind({t[0]}, {t[1]}, {t[2]})", got, want, "○" if got == want else "×"])
    if got != want:
        wrong.append(key)
assert wrong == ["ウ"]
# 誤るのは「等しい辺があるのに成り立たない」ときだけであることを，小さい数の全ての組で確かめる
for a in range(1, 10):
    for b in range(1, 10):
        for c in range(1, 10):
            if kind(a, b, c) != expected(a, b, c):
                assert expected(a, b, c) == "成り立たない" and kind(a, b, c) == "二等辺三角形"
