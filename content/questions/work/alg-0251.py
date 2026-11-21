"""
alg-0251（直前の決まった秒数の間に受け付けた件数の上限：古い時刻をキューから捨てる）のトレース表を作るプログラム。
空欄 a に正解（q[1] ≦ now − T）を入れて関数 countRejected を問題文の例で動かし，
要求ごとに 時刻・捨てた時刻・受付か拒否か・処理後のキューの中身 をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，「直前の T 秒間（now − T より後，now 以前）に受け付けた件数」を
数え直す素直な方法と一致することを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


TIMES = [6, 11, 18, 19, 20, 22, 23, 27, 28]
T, L = 10, 3

A = {
    "q[1] ≦ now − T": lambda head, now: head <= now - T,
    "q[1] < now − T": lambda head, now: head < now - T,  # 境界（ちょうど T 秒前）の時刻を捨てない
}


def count_rejected(times, a, push_rejected=False, trace=False):
    """問題文のプログラム。push_rejected は「拒否した要求の時刻もキューに入れる」誤り"""
    times = Array(times)
    q = Array([])
    rejected = 0
    for i in range(1, times.length + 1):
        now = times[i]
        dropped = []
        while q.length > 0 and A[a](q[1], now):
            dropped.append(q.remove_first())
        if q.length < L:
            q.append(now)
            res = "受付"
        else:
            rejected += 1
            res = "拒否"
            if push_rejected:
                q.append(now)
        if trace:
            emit([now, "，".join(map(str, dropped)) or "なし", res, "{" + ", ".join(map(str, q)) + "}"])
    return rejected


def reference(times):
    """受け付けた時刻を全て覚えておき，(now − T, now] に入る件数を毎回数え直す（確かめ用）"""
    accepted, rej = [], 0
    for now in times:
        if sum(1 for x in accepted if now - T < x <= now) < L:
            accepted.append(now)
        else:
            rej += 1
    return rej


def fixed_window(times):
    """誤解：0〜T−1，T〜2T−1，… の固定の区切りごとに L 件まで受け付ける"""
    cnt, rej = {}, 0
    for now in times:
        w = now // T
        if cnt.get(w, 0) < L:
            cnt[w] = cnt.get(w, 0) + 1
        else:
            rej += 1
    return rej


CORRECT = count_rejected(TIMES, "q[1] ≦ now − T", trace=True)
assert CORRECT == reference(TIMES) == 3, CORRECT

CHOICES = {
    "ア": ("q[1] < now − T", 4),
    "イ": ("q[1] < now − T", 3),
    "ウ": ("q[1] ≦ now − T", 3),
    "エ": ("q[1] ≦ now − T", 5),
    "オ": ("q[1] ≦ now − T", 2),
}
# 誤りの選択肢が，どの誤解から来るかを確かめる
assert count_rejected(TIMES, "q[1] < now − T") == CHOICES["ア"][1]
assert count_rejected(TIMES, "q[1] ≦ now − T", push_rejected=True) == CHOICES["エ"][1]
assert fixed_window(TIMES) == CHOICES["オ"][1]
# 空欄 a は，いろいろな時刻の並びで素直な方法と一致するものでなければならない
import itertools

cases = [list(c) for c in itertools.combinations(range(0, 26, 1), 7)][:3000] + [TIMES]
ok_a = [a for a in A if all(count_rejected(c, a) == reference(c) for c in cases)]
assert ok_a == ["q[1] ≦ now − T"], ok_a
hit = [k for k, (a, n) in CHOICES.items() if a in ok_a and n == reference(TIMES)]
assert hit == ["ウ"], hit
