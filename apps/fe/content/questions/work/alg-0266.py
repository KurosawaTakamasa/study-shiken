"""
alg-0266（出勤時刻は15分単位に切り上げ，退勤時刻は切り捨てて求める勤務時間）のトレース表を作るプログラム。
空欄 a，b に正解（((s + 14) ÷ 15 の商) × 15，(e ÷ 15 の商) × 15）を入れて，解説で使う三つの例について
workMinutes を動かし，出勤・退勤の時刻，s，e，s2，e2，戻り値 を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，1日の全ての時刻の組（出勤 ≦ 退勤）で
「出勤は切上げ，退勤は切捨て」の素直な計算と一致することを assert で確かめます（print はしません）。
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "(s ÷ 15 の商) × 15": lambda s: div(s, 15) * 15,
    "((s + 14) ÷ 15 の商) × 15": lambda s: div(s + 14, 15) * 15,
    "(s ÷ 15 の商 + 1) × 15": lambda s: (div(s, 15) + 1) * 15,
}
B = {
    "(e ÷ 15 の商) × 15": lambda e: div(e, 15) * 15,
    "((e + 14) ÷ 15 の商) × 15": lambda e: div(e + 14, 15) * 15,
}


def hm(h, m):
    return f"{h}時{m:02d}分"


def work_minutes(sh, sm, eh, em, a, b, trace=False):
    s = sh * 60 + sm
    e = eh * 60 + em
    s2 = A[a](s)
    e2 = B[b](e)
    d = e2 - s2
    if d < 0:
        d = 0
    if trace:
        emit([hm(sh, sm), hm(eh, em), s, e, s2, e2, d])
    return d


def expected(s, e):
    """出勤は15分単位に切り上げ，退勤は切り捨て，負なら0（確かめ用。math を使って独立に計算）"""
    return max(0, math.floor(e / 15) * 15 - math.ceil(s / 15) * 15)


CA, CB = "((s + 14) ÷ 15 の商) × 15", "(e ÷ 15 の商) × 15"
EXAMPLES = [(8, 52, 17, 8), (9, 0, 12, 30), (13, 1, 13, 14)]
results = [work_minutes(*x, CA, CB, trace=True) for x in EXAMPLES]
assert results == [480, 210, 0], results

CHOICES = {
    "ア": ("(s ÷ 15 の商) × 15", "(e ÷ 15 の商) × 15"),
    "イ": ("((s + 14) ÷ 15 の商) × 15", "(e ÷ 15 の商) × 15"),
    "ウ": ("((s + 14) ÷ 15 の商) × 15", "((e + 14) ÷ 15 の商) × 15"),
    "エ": ("(s ÷ 15 の商 + 1) × 15", "(e ÷ 15 の商) × 15"),
}
ALL = [(s, e) for s in range(0, 1440) for e in range(s, 1440, 7)]


def ok(a, b):
    return all(
        work_minutes(s // 60, s % 60, e // 60, e % 60, a, b) == expected(s, e) for s, e in ALL
    )


assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]
# 誤りの選択肢が，解説の例でどうなるか（choiceNotes の根拠）
assert work_minutes(8, 52, 17, 8, *CHOICES["ア"]) == 495
assert work_minutes(8, 52, 17, 8, *CHOICES["ウ"]) == 495
assert work_minutes(8, 52, 17, 8, *CHOICES["エ"]) == 480  # 問題文の例では正しく見える
assert work_minutes(9, 0, 12, 30, *CHOICES["エ"]) == 195  # 9時00分ちょうどが 9時15分になる
