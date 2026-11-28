"""
alg-0243（時刻から求める長針と短針のなす角）のトレース表を作るプログラム。
空欄 a，b に正解（30 × (h mod 12) + m ÷ 2 の商，d > 180）を入れて，解説で使う三つの時刻について
handAngle を動かし，h・m・longHand・shortHand・差の絶対値 d・戻り値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，h が 0〜23，m が 0〜58 の偶数の全ての時刻で
「小さい方の角（0以上180以下）」を返すことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "30 × (h mod 12) + m ÷ 2 の商": lambda h, m: 30 * mod(h, 12) + div(m, 2),
    "30 × (h mod 12)": lambda h, m: 30 * mod(h, 12),
    "30 × h + m ÷ 2 の商": lambda h, m: 30 * h + div(m, 2),
}
B = {
    "d > 180": lambda d: d > 180,
    "d > 360": lambda d: d > 360,
    "d < 180": lambda d: d < 180,
}


def hand_angle(h, m, a, b, trace=False):
    long_hand = 6 * m
    short_hand = A[a](h, m)
    d = long_hand - short_hand
    if d < 0:
        d = -d
    diff = d
    if B[b](d):
        d = 360 - d
    if trace:
        emit([h, m, long_hand, short_hand, diff, d])
    return d


def expected(h, m):
    """時計の針を実際に考えて求めた小さい方の角（分の単位の半分＝0.5度刻みを2倍して整数で計算）"""
    long2 = 12 * m                      # 長針の角度の2倍
    short2 = 60 * (h % 12) + m          # 短針の角度の2倍
    d2 = abs(long2 - short2) % 720
    d2 = min(d2, 720 - d2)
    assert d2 % 2 == 0                  # m が偶数なら角度は整数
    return d2 // 2


CA, CB = "30 × (h mod 12) + m ÷ 2 の商", "d > 180"
EXAMPLES = [(13, 20), (9, 10), (14, 10)]
for h, m in EXAMPLES:
    assert hand_angle(h, m, CA, CB, trace=True) == expected(h, m)
assert [hand_angle(h, m, CA, CB) for h, m in EXAMPLES] == [80, 145, 5]

CHOICES = {
    "ア": ("30 × (h mod 12)", "d > 180"),
    "イ": ("30 × (h mod 12) + m ÷ 2 の商", "d > 360"),
    "ウ": ("30 × (h mod 12) + m ÷ 2 の商", "d > 180"),
    "エ": ("30 × h + m ÷ 2 の商", "d > 180"),
    "オ": ("30 × (h mod 12) + m ÷ 2 の商", "d < 180"),
}
ALL = [(h, m) for h in range(24) for m in range(0, 60, 2)]


def ok(a, b):
    return all(hand_angle(h, m, a, b) == expected(h, m) for h, m in ALL)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ウ"]
# 誤りの選択肢が，解説の例でどうなるか（choiceNotes の根拠）
assert hand_angle(13, 20, *CHOICES["ア"]) == 90
assert hand_angle(9, 10, *CHOICES["イ"]) == 215
assert hand_angle(14, 10, *CHOICES["エ"]) == -5
assert hand_angle(13, 20, *CHOICES["オ"]) == 280
