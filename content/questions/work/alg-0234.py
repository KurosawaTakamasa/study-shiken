"""
alg-0234（命令に従って向きを変えながら進むロボットの最後の位置）のトレース表を作るプログラム。
空欄 a，b に正解（(dir + 3) mod 4，dir + 1）を入れて手続 run を動かし，命令を一つ実行するたびに，
i・命令・dir・x・y を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが正しい出力になること，誤りの選択肢がどの誤解から来るかを
assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError, mod


def emit(row):
    print(json.dumps([str(v).replace("-", "−") for v in row], ensure_ascii=False))


LEFT = {
    "(dir + 3) mod 4": lambda d: mod(d + 3, 4),
    "(dir + 1) mod 4": lambda d: mod(d + 1, 4),
    "(dir − 1) mod 4": lambda d: mod(d - 1, 4),
}
INDEX = {
    "dir + 1": lambda d: d + 1,
    "dir": lambda d: d,
}
CMD = ["F", "F", "R", "F", "L", "L", "F", "F", "L", "F"]


def run(a, b, cmd_list=CMD, swap_xy=False, trace=False):
    """swap_xy=True は，増分の配列 dx と dy の向きの対応を取り違えた（北を x の正の向きと考えた）ときの動き"""
    cmd = Array(cmd_list)
    dx = Array([0, 1, 0, -1])
    dy = Array([1, 0, -1, 0])
    if swap_xy:
        dx, dy = dy, dx
    x, y, d = 0, 0, 0
    for i in range(1, cmd.length + 1):
        if cmd[i] == "R":
            d = mod(d + 1, 4)
        elif cmd[i] == "L":
            d = LEFT[a](d)
        else:
            x = x + dx[INDEX[b](d)]
            y = y + dy[INDEX[b](d)]
        if trace:
            emit([i, cmd[i], d, x, y])
    return f"{x}，{y}，{d}".replace("-", "−")


CORRECT = run("(dir + 3) mod 4", "dir + 1", trace=True)
assert CORRECT == "−1，1，2"

CHOICES = {
    "ア": ("(dir + 1) mod 4", "dir + 1", "−1，3，0"),
    "イ": ("(dir + 3) mod 4", "dir + 1", "−1，1，2"),
    "ウ": ("(dir + 3) mod 4", "dir + 1", "1，−1，2"),
    "エ": ("(dir + 3) mod 4", "dir", "−1，1，2"),
    "オ": ("(dir − 1) mod 4", "dir + 1", "−1，1，2"),
}
# ア：左に曲がる式を右と同じにした（取り違えた）ときの出力
assert run("(dir + 1) mod 4", "dir + 1") == CHOICES["ア"][2]
# ウ：dx と dy の向きの対応を取り違えたときの出力
assert run("(dir + 3) mod 4", "dir + 1", swap_xy=True) == CHOICES["ウ"][2]


def raises(a, b):
    try:
        run(a, b)
    except PseudoIndexError:
        return True
    return False


# エ：添字を dir にすると，北（dir＝0）に進むときに dx[0] となり範囲の外
assert raises("(dir + 3) mod 4", "dir")
# オ：dir が 0 のときに左に曲がると (0 − 1) mod 4 ＝ −1 となり，その向きで進むと dx[0] となり範囲の外
assert raises("(dir − 1) mod 4", "dir + 1")
# 問題文どおりに（範囲の外にならずに）動き，記述の出力も正しい組合せは「イ」だけ
ok = [k for k, (a, b, c) in CHOICES.items() if not raises(a, b) and run(a, b) == CORRECT and c == CORRECT]
assert ok == ["イ"], ok
