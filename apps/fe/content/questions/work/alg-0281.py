"""
alg-0281（周期的に色が変わる信号機で，ある秒に点いている色：余りと区間の判定）のトレース表を作るプログラム。
関数 countBoth(80, 200) を動かし，二つの信号機の色の組合せが変わらない区間ごとに，
t の範囲・信号機 A の色・信号機 B の色・その区間の秒数・区間の終わりでの cnt を，トレース表の1行として出力します。
あわせて，誤りの選択肢の値がよくある間違いから来ることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def color(t, start):
    r = mod(t + 60 - start, 60)
    if r < 25:
        return "青"
    elif r < 30:
        return "黄"
    return "赤"


def count_both(frm, to, trace=False, b_start=15):
    cnt = 0
    seg = None  # いまの区間：[始まりの t, A の色, B の色]
    for t in range(frm, to + 1):
        ca, cb = color(t, 0), color(t, b_start)
        if trace and (seg is None or (ca, cb) != (seg[1], seg[2])):
            if seg is not None:
                emit([f"{seg[0]}〜{t - 1}", seg[1], seg[2], t - seg[0], cnt])
            seg = [t, ca, cb]
        if ca == "青" and cb == "青":
            cnt = cnt + 1
    if trace:
        emit([f"{seg[0]}〜{to}", seg[1], seg[2], to + 1 - seg[0], cnt])
    return cnt


assert count_both(80, 200, trace=True) == 21

CHOICES = {"ア": 15, "イ": 16, "ウ": 20, "エ": 21, "オ": 30}
assert [k for k, v in CHOICES.items() if v == count_both(80, 200)] == ["エ"]
# ア：最後の半端な区間（195〜200）を数えなかった場合
assert count_both(80, 194) == 15
# イ：最初の半端な区間（80〜84）を数えなかった場合
assert count_both(85, 200) == 16
# ウ：to（200）を含めずに数えた場合。信号機 B の始まりを逆向き（15秒早い）にずらした場合も 20
assert count_both(80, 199) == 20 and count_both(80, 200, b_start=45) == 20
# オ：1周期に10秒ずつ，3周期分を全部数えた場合
assert 10 * 3 == 30
