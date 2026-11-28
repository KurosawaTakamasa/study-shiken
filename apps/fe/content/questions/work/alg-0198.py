"""
alg-0198（1行の幅に収まるように単語の単位で折り返したときの行数）のトレース表を作るプログラム。
空欄 a に正解（used + 1 + len[i] ≦ w）を入れて countLines({3, 2, 6, 5, 3, 3}, 12) を動かし，
for の1回ごとに，i・len[i]・その単語を置いた場所（行の先頭／続けて置く／次の行の先頭）・
置いた後の used と lines を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，別の方法で数えた行数と一致することを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


CONDS = {
    "used + 1 + len[i] ≦ w": lambda used, x, w: used + 1 + x <= w,
    "used + len[i] ≦ w": lambda used, x, w: used + x <= w,
    "used + 1 + len[i] < w": lambda used, x, w: used + 1 + x < w,
}


def count_lines(vals, w, a, trace=False):
    ln = Array(vals)
    lines = 1
    used = 0
    for i in range(1, ln.length + 1):
        if used == 0:
            used = ln[i]
            where = "行の先頭に置く"
        elif CONDS[a](used, ln[i], w):
            used = used + 1 + ln[i]
            where = "続けて置く"
        else:
            lines = lines + 1
            used = ln[i]
            where = "次の行の先頭に置く"
        if trace:
            emit([i, ln[i], where, used, lines])
    return lines


def expected(vals, w):
    """確かめ用の別の方法：1行に入るだけの単語を，空白を挟んだ文字列として実際に作って数える"""
    rows = []
    cur = ""
    for x in vals:
        word = "x" * x
        if cur == "":
            cur = word
        elif len(cur + " " + word) <= w:
            cur = cur + " " + word
        else:
            rows.append(cur)
            cur = word
    rows.append(cur)
    assert all(len(r) <= w for r in rows)
    return len(rows)


def works(a):
    """単語の長さが全て w 以下の入力をたくさん作り，行数が合うか"""
    rnd = random.Random(198)
    for _ in range(3000):
        w = rnd.randint(4, 16)
        vals = [rnd.randint(1, w) for _ in range(rnd.randint(1, 9))]
        if count_lines(vals, w, a) != expected(vals, w):
            return False
    return True


if __name__ == "__main__":
    LEN, W = [3, 2, 6, 5, 3, 3], 12
    B = count_lines(LEN, W, "used + 1 + len[i] ≦ w", trace=True)
    assert B == 3 == expected(LEN, W)

    CHOICES = {
        "ア": ("used + len[i] ≦ w", 2),
        "イ": ("used + 1 + len[i] ≦ w", 3),
        "ウ": ("used + 1 + len[i] ≦ w", 4),
        "エ": ("used + 1 + len[i] < w", 3),
        "オ": ("used + 1 + len[i] < w", 4),
    }
    assert [k for k, (a, b) in CHOICES.items() if works(a) and b == B] == ["イ"]
    # 誤りの選択肢の値が，その条件で動かしたときの戻り値であること
    assert count_lines(LEN, W, "used + len[i] ≦ w") == 2  # 空白の1文字を数えない
    assert count_lines(LEN, W, "used + 1 + len[i] < w") == 4  # ちょうど幅に収まる場合も折り返す
    assert not works("used + len[i] ≦ w") and not works("used + 1 + len[i] < w")
