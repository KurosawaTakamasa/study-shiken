"""
alg-0261（開始時刻の順に並んだ利用時間帯のうち，重なる・接するものを一つにまとめる）のトレース表を作るプログラム。
空欄 a に正解（me[k]）を入れて，関数 mergeSlots を
s = {9, 10, 12, 15, 17, 18}，e = {14, 11, 15, 16, 19, 20} として動かし，
for の繰返しの1回ごとに，i・s[i]・e[i]・まとめたか（○）／新しい時間帯にしたか（新）・k・ms[k]・me[k] を，
トレース表の1行として出力します（最初の行は，for に入る前の状態です）。
あわせて，全ての時刻を調べる方法と結果が一致すること，誤りの選択肢の値がよくある間違いから来ることを
assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def merge_slots(sv, ev, a="me[k]", strict=False, plus_one=False, trace=False):
    """
    a="e[i − 1]" は空欄 a を e[i − 1] にしたとき，strict=True は条件の ≦ を < にしたとき，
    plus_one=True は条件を s[i] ≦ me[k] + 1 にした（間の1時間も続いているとみなした）ときの動き。
    戻り値は（関数の戻り値 k, まとめた時間帯の長さの合計, [(ms[j], me[j]), ...]）。
    """
    s = Array(sv)
    e = Array(ev)
    n = s.length
    ms = Array.of_length(n)
    me = Array.of_length(n)
    k = 1
    ms[1] = s[1]
    me[1] = e[1]
    if trace:
        emit(["開始", s[1], e[1], "", k, ms[k], me[k]])
    for i in range(2, n + 1):
        ref = me[k] if a == "me[k]" else e[i - 1]
        if plus_one:
            ref = ref + 1
        joined = s[i] < ref if strict else s[i] <= ref
        if joined:
            if e[i] > me[k]:
                me[k] = e[i]
        else:
            k = k + 1
            ms[k] = s[i]
            me[k] = e[i]
        if trace:
            emit([i, s[i], e[i], "○" if joined else "新", k, ms[k], me[k]])
    slots = [(ms[j], me[j]) for j in range(1, k + 1)]
    return k, sum(y - x for x, y in slots), slots


def brute(sv, ev):
    """時刻を細かく（半時間ごとに）塗って，つながった部分を数える（確かめ用）。接する時間帯は一つにつながる"""
    covered = set()
    for x, y in zip(sv, ev):
        for t in range(2 * x, 2 * y + 1):
            covered.add(t)
    ts = sorted(covered)
    groups = []
    for t in ts:
        if groups and groups[-1][1] == t - 1:
            groups[-1][1] = t
        else:
            groups.append([t, t])
    return len(groups), sum((y - x) // 2 for x, y in groups)


S = [9, 10, 12, 15, 17, 18]
E = [14, 11, 15, 16, 19, 20]
CORRECT = merge_slots(S, E, trace=True)
assert CORRECT[:2] == (2, 10) == brute(S, E)
assert CORRECT[2] == [(9, 16), (17, 20)]

# いろいろな時間帯の並び（開始時刻の昇順）で，確かめ用の方法と一致することを確かめる
random.seed(261)
for _ in range(500):
    n = random.randint(1, 7)
    pairs = []
    for _ in range(n):
        x = random.randint(0, 20)
        pairs.append((x, x + random.randint(1, 6)))
    pairs.sort(key=lambda p: p[0])
    sv = [p[0] for p in pairs]
    ev = [p[1] for p in pairs]
    assert merge_slots(sv, ev)[:2] == brute(sv, ev), pairs


def fmt(r):
    return f"{r[0]}，{r[1]}"


CHOICES = {
    "ア": ("e[i − 1]", "2，10"),
    "イ": ("e[i − 1]", "3，12"),
    "ウ": ("me[k]", "1，11"),
    "エ": ("me[k]", "2，10"),
    "オ": ("me[k]", "3，10"),
}
# イ：直前の時間帯の終了時刻と比べると，長い時間帯に含まれる短い時間帯の後で区切ってしまう
assert fmt(merge_slots(S, E, a="e[i − 1]")) == CHOICES["イ"][1]
assert merge_slots(S, E, a="e[i − 1]")[2] == [(9, 14), (12, 16), (17, 20)]
# ア：c は正しいが，a を e[i − 1] にしたプログラムは c の値にならない（例でも 3，12）
assert CHOICES["ア"][1] == fmt(CORRECT) and fmt(merge_slots(S, E, a="e[i − 1]")) != CHOICES["ア"][1]
# ウ：16時と17時の間の空きも続いているとみなして，全てを一つにまとめた値
assert fmt(merge_slots(S, E, plus_one=True)) == CHOICES["ウ"][1]
# オ：接する時間帯（15時〜16時）をまとめなかった値
assert fmt(merge_slots(S, E, strict=True)) == CHOICES["オ"][1]
assert [k for k, (a, c) in CHOICES.items() if fmt(merge_slots(S, E, a=a)) == c and merge_slots(S, E, a=a) == CORRECT] == ["エ"]
