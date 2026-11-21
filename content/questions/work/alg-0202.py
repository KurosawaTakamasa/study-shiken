"""
alg-0202（生年月日と基準の日から満年齢を求める）のトレース表を作るプログラム。
空欄 a に正解（(m < bm) or ((m が bm と等しい) and (d < bd))）を入れて関数 age を動かし，
呼出しごとに，基準の日・年の差・条件の真偽・戻り値をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，1日ずつ数える別の方法と同じ結果になることを
assert で確かめます（print はしません）。
"""
import datetime
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


COND = {
    "(m < bm) or ((m が bm と等しい) and (d < bd))": lambda bm, bd, m, d: (m < bm) or (m == bm and d < bd),
    "(m < bm) and (d < bd)": lambda bm, bd, m, d: (m < bm) and (d < bd),
    "(m < bm) or ((m が bm と等しい) and (d ≦ bd))": lambda bm, bd, m, d: (m < bm) or (m == bm and d <= bd),
    "d < bd": lambda bm, bd, m, d: d < bd,
}
RIGHT = "(m < bm) or ((m が bm と等しい) and (d < bd))"


def age(by, bm, bd, y, m, d, cond):
    a = y - by
    before = COND[cond](bm, bd, m, d)
    if before:
        a = a - 1
    return a, before


def reference(by, bm, bd, y, m, d):
    """確かめ用の別の方法：誕生日を迎えた回数を，1年ずつ数える（2月29日生まれは扱わない）"""
    n = 0
    while datetime.date(by + n + 1, bm, bd) <= datetime.date(y, m, d):
        n += 1
    return n


CALLS = [(2026, 6, 14), (2026, 6, 15), (2026, 7, 3)]


def outputs(cond):
    return "，".join(str(age(2008, 6, 15, y, m, d, cond)[0]) for y, m, d in CALLS)


for no, (y, m, d) in enumerate(CALLS, 1):
    a, before = age(2008, 6, 15, y, m, d, RIGHT)
    emit([f"({no})", f"{y}年{m}月{d}日", y - 2008, str(before).lower(), a])

CORRECT = outputs(RIGHT)
assert CORRECT == "17，18，18"

CHOICES = {
    "ア": ("(m < bm) and (d < bd)", "18，18，18"),
    "イ": (RIGHT, "17，18，18"),
    "ウ": (RIGHT, "17，17，18"),
    "エ": ("(m < bm) or ((m が bm と等しい) and (d ≦ bd))", "17，17，18"),
    "オ": ("d < bd", "17，18，17"),
}
# 誤りの条件を入れたときの出力が，選択肢の b と同じ（その誤解から出てくる値）であること
for k in ("ア", "エ", "オ"):
    assert outputs(CHOICES[k][0]) == CHOICES[k][1]

# いろいろな日付で，条件が正しいかを確かめる（生年月日は2月29日を除く）
CASES = []
for bm, bd in [(1, 1), (3, 31), (6, 15), (12, 31), (2, 28)]:
    for y in (2009, 2026):
        day = datetime.date(y, 1, 1)
        while day.year == y:
            CASES.append((2008, bm, bd, day.year, day.month, day.day))
            day += datetime.timedelta(days=1)


def ok(cond, b):
    return all(age(*c, cond)[0] == reference(*c) for c in CASES) and b == CORRECT


assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]
