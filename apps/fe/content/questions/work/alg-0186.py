"""
alg-0186（日付に日数を加えた結果の月と日：月ごとの日数の配列を使う繰上げ）のトレース表を作るプログラム。
空欄 a・b に正解を入れて addDays(11, 20, 72) を動かし，繰返しの条件を調べるたびに，
そのときの m・d・days[m]・条件の真偽・実行後の m と d を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，全ての日付と日数で正しく動くことと，
誤りの選択肢が，よくある取り違えの結果であることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError, mod

DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


COND = {
    "d > days[m]": lambda d, limit: d > limit,
    "d ≧ days[m]": lambda d, limit: d >= limit,
}
NEXT = {
    "m ← m mod 12 + 1": lambda m: mod(m, 12) + 1,
    "m ← (m + 1) mod 12": lambda m: mod(m + 1, 12),
    "m ← m + 1": lambda m: m + 1,
}


def add_days(m, d, n, a="d > days[m]", b="m ← m mod 12 + 1", advance_first=False, trace=False):
    """
    advance_first=True は「月を進めてから，進めた後の月の日数を引く」と取り違えたときの動き。
    範囲の外の要素番号を使ったときは PseudoIndexError になる。
    """
    days = Array(DAYS)
    d = d + n
    count = 0
    while True:
        count += 1
        ok = COND[a](d, days[m])
        if not ok:
            if trace:
                emit([count, m, d, days[m], "偽", "−", "−"])
            break
        before = (m, d, days[m])
        if advance_first:
            m = NEXT[b](m)
            d = d - days[m]
        else:
            d = d - days[m]
            m = NEXT[b](m)
        if trace:
            emit([count, before[0], before[1], before[2], "真", m, d])
    return f"{m}，{d}"


def reference(m, d, n):
    """確かめ用：1日ずつ進めて求める（プログラムとは別の方法）"""
    for _ in range(n):
        d += 1
        if d > DAYS[m - 1]:
            d = 1
            m = 1 if m == 12 else m + 1
    return f"{m}，{d}"


def works(a, b):
    """全ての貸出日と，1〜400 日の貸出日数で，正しい月と日になるか"""
    try:
        for m in range(1, 13):
            for d in range(1, DAYS[m - 1] + 1):
                for n in (1, 7, 14, 30, 31, 45, 72, 100, 365, 400):
                    if add_days(m, d, n, a, b) != reference(m, d, n):
                        return False
    except PseudoIndexError:
        return False
    return True


CORRECT = add_days(11, 20, 72, trace=True)
assert CORRECT == "1，31" == reference(11, 20, 72)
# 問題文の例
assert add_days(4, 24, 14) == "5，8"

CHOICES = {
    "ア": ("d > days[m]", "m ← m mod 12 + 1", "1，30"),
    "イ": ("d > days[m]", "m ← m mod 12 + 1", "1，31"),
    "ウ": ("d > days[m]", "m ← (m + 1) mod 12", "1，31"),
    "エ": ("d > days[m]", "m ← m + 1", "1，31"),
    "オ": ("d ≧ days[m]", "m ← m mod 12 + 1", "1，31"),
    "カ": ("d ≧ days[m]", "m ← m mod 12 + 1", "2，0"),
}
# 空欄 a・b の組で，正しく動くのは正解の組だけ
for a in COND:
    for b in NEXT:
        assert works(a, b) == ((a, b) == ("d > days[m]", "m ← m mod 12 + 1")), (a, b)
# 誤りの選択肢がどの取り違えから来るか
assert add_days(11, 20, 72, advance_first=True) == CHOICES["ア"][2]  # 進めた後の月の日数で引く
assert add_days(11, 20, 72, a="d ≧ days[m]") == CHOICES["カ"][2]  # 月末の日が翌月の0日になる
for b in ("m ← (m + 1) mod 12", "m ← m + 1"):  # 11月の次が0月，12月の次が13月になり，days の範囲の外を使う
    try:
        add_days(11, 20, 72, b=b)
        raise AssertionError(b)
    except PseudoIndexError:
        pass
ok = [k for k, (a, b, c) in CHOICES.items() if works(a, b) and c == add_days(11, 20, 72, a, b)]
assert ok == ["イ"]
